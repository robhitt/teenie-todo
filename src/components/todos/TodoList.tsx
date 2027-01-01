import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import confetti from 'canvas-confetti'
import { toast } from 'sonner'
import { MoreHorizontal, Share2, Pencil, Trash2, ArrowUpDown, Plus } from 'lucide-react'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import {
  fetchTodos,
  addTodo,
  toggleTodo,
  deleteTodo,
  updateTodo,
  clearCompletedTodos,
  restoreTodos,
  reorderTodos,
  optimisticToggle,
  optimisticEdit,
  optimisticReorder,
  clearTodos,
} from '@/store/slices/todosSlice'
import { renameList, deleteList } from '@/store/slices/listsSlice'
import { useSearch } from '@/hooks/useSearch'
import { useRealtimeSubscription } from '@/hooks/useRealtimeSubscription'
import { cn } from '@/lib/utils'
import { ProgressClock, Starburst } from '@/components/ui/atomic'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ShareListDialog } from '@/components/lists/ShareListDialog'
import { AvatarStack } from '@/components/ui/avatar-stack'
import { useListMembers } from '@/hooks/useListMembers'
import { SearchBar } from './SearchBar'
import { TodoItem } from './TodoItem'
import { AddTodoInput, type AddTodoInputHandle } from './AddTodoInput'
import type { Todo } from '@/types/database'

type SortMode = 'manual' | 'alpha' | 'alpha-reverse'

const SORT_LABELS: Record<SortMode, string> = {
  manual: 'Manual',
  alpha: 'A–Z',
  'alpha-reverse': 'Z–A',
}

function getSortMode(listId: string | undefined): SortMode {
  if (!listId) return 'manual'
  const stored = localStorage.getItem(`sortMode:${listId}`)
  if (stored === 'alpha' || stored === 'alpha-reverse') return stored
  return 'manual'
}

function SortableTodoItem({
  todo,
  isNew,
  isBursting,
  onToggle,
  onDelete,
  onEdit,
}: {
  todo: Todo
  isNew: boolean
  isBursting: boolean
  onToggle: (id: string, isCompleted: boolean) => void
  onDelete: (id: string) => void
  onEdit: (id: string, text: string) => void
}) {
  const {
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: todo.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div ref={setNodeRef} style={style} {...listeners}>
      <TodoItem
        todo={todo}
        isNew={isNew}
        isBursting={isBursting}
        onToggle={onToggle}
        onDelete={onDelete}
        onEdit={onEdit}
      />
    </div>
  )
}

export function TodoList() {
  const { listId } = useParams<{ listId: string }>()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { items: todos, loading } = useAppSelector((state) => state.todos)
  const lists = useAppSelector((state) => state.lists.items)
  const currentUserId = useAppSelector((state) => state.auth.user?.id)

  const currentList = lists.find((l) => l.id === listId)

  const [showCelebration, setShowCelebration] = useState(false)
  const prevActiveCount = useRef<number | null>(null)
  const [showMenu, setShowMenu] = useState(false)
  const [isRenaming, setIsRenaming] = useState(false)
  const [renameName, setRenameName] = useState('')
  const [showShare, setShowShare] = useState(false)
  const [sortMode, setSortMode] = useState<SortMode>(() => getSortMode(listId))
  const [showSortMenu, setShowSortMenu] = useState(false)

  // Keeps a just-checked item in place long enough to see its starburst
  const [burstingId, setBurstingId] = useState<string | null>(null)
  const [newTodoId, setNewTodoId] = useState<string | null>(null)

  const addInputRef = useRef<AddTodoInputHandle>(null)
  const members = useListMembers(listId)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 5 },
    })
  )

  useRealtimeSubscription(listId)

  // Remember last opened list & restore sort mode
  useEffect(() => {
    if (listId) {
      localStorage.setItem('lastListId', listId)
      setSortMode(getSortMode(listId))
    }
  }, [listId])

  useEffect(() => {
    if (listId) {
      dispatch(fetchTodos(listId))
    }
    return () => {
      dispatch(clearTodos())
    }
  }, [dispatch, listId])

  useEffect(() => {
    if (!newTodoId) return
    const timer = setTimeout(() => setNewTodoId(null), 2500)
    return () => clearTimeout(timer)
  }, [newTodoId])

  useEffect(() => {
    if (!burstingId) return
    const timer = setTimeout(() => setBurstingId(null), 450)
    return () => clearTimeout(timer)
  }, [burstingId])

  const { query, setQuery, results } = useSearch(todos)

  const { active, completed } = useMemo(() => {
    const sorted = [...results].sort((a, b) => {
      if (sortMode === 'alpha') return a.text.localeCompare(b.text)
      if (sortMode === 'alpha-reverse') return b.text.localeCompare(a.text)
      return a.sort_order - b.sort_order
    })
    return {
      active: sorted.filter((t) => !t.is_completed || t.id === burstingId),
      completed: sorted.filter((t) => t.is_completed && t.id !== burstingId),
    }
  }, [results, sortMode, burstingId])

  // Celebrate when all items are completed (use full list, not filtered results)
  const allActiveCount = todos.filter((t) => !t.is_completed).length
  const allCompletedCount = todos.filter((t) => t.is_completed).length
  useEffect(() => {
    if (prevActiveCount.current !== null && prevActiveCount.current > 0 && allActiveCount === 0 && allCompletedCount > 0) {
      setShowCelebration(true)
      const duration = 1000
      const end = Date.now() + duration
      const frame = () => {
        confetti({
          particleCount: 3,
          shapes: ['star'],
          scalar: 1.4,
          colors: ['#35bdb2', '#dc4a2a', '#f0b429'],
          angle: 60,
          spread: 55,
          origin: { x: 0, y: 0.7 },
        })
        confetti({
          particleCount: 3,
          shapes: ['star'],
          scalar: 1.4,
          colors: ['#35bdb2', '#dc4a2a', '#f0b429'],
          angle: 120,
          spread: 55,
          origin: { x: 1, y: 0.7 },
        })
        if (Date.now() < end) requestAnimationFrame(frame)
      }
      frame()
      setTimeout(() => setShowCelebration(false), 3000)
    }
    prevActiveCount.current = allActiveCount
  }, [allActiveCount, allCompletedCount])

  const handleAdd = async (text: string) => {
    if (!listId) return
    const duplicate = todos.some(
      (t) => t.text.toLowerCase() === text.toLowerCase()
    )
    if (duplicate) {
      toast('This item is already on the list', {
        action: { label: 'Dismiss', onClick: () => {} },
      })
      return
    }
    try {
      const added = await dispatch(addTodo({ listId, text })).unwrap()
      setNewTodoId(added.id)
    } catch {
      toast.error(`Could not add "${text}". Please try again.`)
    }
  }

  const handleToggle = (id: string, isCompleted: boolean) => {
    setBurstingId(isCompleted ? id : null)
    dispatch(optimisticToggle(id))
    dispatch(toggleTodo({ id, isCompleted }))
    toast(isCompleted ? 'Checked off' : 'Back on the list', {
      id: 'toggle', // replace the last one rather than stacking while shopping
      action: {
        label: 'Undo',
        onClick: () => {
          dispatch(optimisticToggle(id))
          dispatch(toggleTodo({ id, isCompleted: !isCompleted }))
        },
      },
    })
  }

  const offerUndo = (message: string, removed: Todo[], removal: Promise<unknown>) => {
    toast(message, {
      action: {
        label: 'Undo',
        onClick: async () => {
          try {
            await removal // the rows must be gone before they can be put back
            await dispatch(restoreTodos(removed)).unwrap()
          } catch {
            toast.error('Could not undo. Please try again.')
          }
        },
      },
    })
  }

  const handleDelete = (id: string) => {
    const todo = todos.find((t) => t.id === id)
    if (!todo) return
    offerUndo(`Deleted “${todo.text}”`, [todo], dispatch(deleteTodo(id)))
  }

  const handleEdit = async (id: string, text: string) => {
    const previous = todos.find((t) => t.id === id)?.text
    dispatch(optimisticEdit({ id, text }))
    try {
      await dispatch(updateTodo({ id, text })).unwrap()
    } catch {
      if (previous !== undefined) dispatch(optimisticEdit({ id, text: previous }))
      toast.error('Could not save your edit. Please try again.')
    }
  }

  const handleSortChange = (mode: SortMode) => {
    setSortMode(mode)
    setShowSortMenu(false)
    if (listId) localStorage.setItem(`sortMode:${listId}`, mode)
  }

  const handleClearCompleted = () => {
    if (!listId) return
    const cleared = todos.filter((t) => t.is_completed)
    offerUndo(
      `Cleared ${cleared.length} finished ${cleared.length === 1 ? 'item' : 'items'}`,
      cleared,
      dispatch(clearCompletedTodos(listId)),
    )
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active: dragActive, over } = event
    if (!over || dragActive.id === over.id) return

    const oldIndex = active.findIndex((t) => t.id === dragActive.id)
    const newIndex = active.findIndex((t) => t.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const reordered = [...active]
    const [moved] = reordered.splice(oldIndex, 1)
    reordered.splice(newIndex, 0, moved)

    const newIds = reordered.map((t) => t.id)
    dispatch(optimisticReorder(newIds))

    const updates = newIds.map((id, index) => ({ id, sort_order: index }))
    dispatch(reorderTodos(updates))
  }

  const handleRename = async () => {
    const trimmed = renameName.trim()
    if (!trimmed || !listId) return
    await dispatch(renameList({ id: listId, name: trimmed }))
    setIsRenaming(false)
    toast('List renamed')
  }

  const handleDeleteList = async () => {
    if (!listId || !confirm('Delete this list and all its items?')) return
    await dispatch(deleteList(listId))
    toast('List deleted')
    navigate('/')
  }

  if (!listId) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-center text-muted-foreground">
        Select a list or create a new one
      </div>
    )
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl p-4">
        <div className="mb-4 h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="mb-4 h-9 animate-pulse rounded-tv bg-muted" />
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-tv bg-muted" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="relative mx-auto flex h-full max-w-2xl flex-col px-4 pt-4 md:pt-8">
      <div className="mb-1 flex items-center gap-2">
        {isRenaming ? (
          <form onSubmit={(e) => { e.preventDefault(); handleRename() }} className="flex flex-1 gap-2">
            <Input
              value={renameName}
              onChange={(e) => setRenameName(e.target.value)}
              autoFocus
              aria-label="List name"
              className="h-11 font-display text-2xl md:text-2xl"
            />
            <Button type="submit" size="sm">Save</Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setIsRenaming(false)}>Cancel</Button>
          </form>
        ) : (
          <>
            {todos.length > 0 && <ProgressClock done={allCompletedCount} total={todos.length} className="-ml-1 h-[72px] w-[72px] md:h-20 md:w-20" />}
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-4xl leading-none [overflow-wrap:anywhere] md:text-5xl">{currentList?.name ?? 'List'}</h1>
              {todos.length > 0 && (
                <p className="mt-1 text-base text-muted-foreground">
                  {allActiveCount === 0 ? 'All done' : `${allActiveCount} to go`}
                  {allActiveCount > 0 && allCompletedCount > 0 && `, ${allCompletedCount} done`}
                </p>
              )}
            </div>
            {members.length > 1 && <AvatarStack members={members} ownerId={currentList?.owner_id} currentUserId={currentUserId} />}
            <div className="relative">
              <Button variant="ghost" size="icon" className="h-11 w-11 md:h-9 md:w-9" aria-label="List options" aria-expanded={showMenu} onClick={() => { setShowMenu(!showMenu); setShowSortMenu(false) }}>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
              {showMenu && (
                <>
                <div className="fixed inset-0 z-[5]" onClick={() => setShowMenu(false)} />
                <div className="absolute right-0 z-10 mt-1 w-48 rounded-tv overflow-hidden border-2 border-foreground bg-popover py-1 ">
                  <button
                    className="flex w-full items-center gap-2 px-3 py-2.5 text-sm hover:bg-accent min-h-[44px]"
                    onClick={() => { setShowShare(true); setShowMenu(false) }}
                  >
                    <Share2 className="h-4 w-4" /> Share
                  </button>
                  <button
                    className="flex w-full items-center gap-2 px-3 py-2.5 text-sm hover:bg-accent min-h-[44px]"
                    onClick={() => { setRenameName(currentList?.name ?? ''); setIsRenaming(true); setShowMenu(false) }}
                  >
                    <Pencil className="h-4 w-4" /> Rename
                  </button>
                  <button
                    className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-destructive hover:bg-accent min-h-[44px]"
                    onClick={() => { handleDeleteList(); setShowMenu(false) }}
                  >
                    <Trash2 className="h-4 w-4" /> Delete list
                  </button>
                </div>
                </>
              )}
            </div>
          </>
        )}
      </div>

      {listId && <ShareListDialog listId={listId} isOpen={showShare} onClose={() => setShowShare(false)} />}

      <div className="-ml-2 flex items-center gap-2 pb-1 md:-ml-1">
        <SearchBar value={query} onChange={setQuery} />
        <div className="ml-auto flex shrink-0 items-center gap-2">
        <div className="relative">
          <Button
            variant="ghost"
            size="sm"
            className="h-11 gap-1.5 px-2 text-sm text-muted-foreground md:h-9"
            aria-label={`Sort: ${SORT_LABELS[sortMode]}`}
            aria-expanded={showSortMenu}
            onClick={() => { setShowSortMenu(!showSortMenu); setShowMenu(false) }}
          >
            <ArrowUpDown />
            {SORT_LABELS[sortMode]}
          </Button>
          {showSortMenu && (
            <>
            <div className="fixed inset-0 z-[5]" onClick={() => setShowSortMenu(false)} />
            <div className="absolute left-0 right-auto z-10 mt-1 w-36 rounded-tv overflow-hidden border-2 border-foreground bg-popover py-1  sm:left-auto sm:right-0">
              {(Object.keys(SORT_LABELS) as SortMode[]).map((mode) => (
                <button
                  key={mode}
                  className={cn(
                    'flex min-h-11 w-full items-center px-3 text-sm hover:bg-accent',
                    mode === sortMode && 'font-semibold text-primary'
                  )}
                  onClick={() => handleSortChange(mode)}
                >
                  {SORT_LABELS[mode]}
                </button>
              ))}
            </div>
            </>
          )}
        </div>
        {!query && (
          <Button
            variant="ghost"
            size="icon"
            className="h-11 w-11 text-muted-foreground md:h-9 md:w-9"
            aria-label="Add item"
            onClick={() => addInputRef.current?.expand()}
          >
            <Plus className="h-4 w-4" />
          </Button>
        )}
        </div>
      </div>

      <div
        className="flex-1 overflow-auto border-t-2 border-foreground pb-4 [-webkit-overflow-scrolling:auto]"
        // Dismiss the keyboard when the user drags the list. Not onScroll: phones
        // scroll by themselves when the keyboard opens, which would end an edit.
        onTouchMove={(e) => {
          const focused = document.activeElement
          if (focused instanceof HTMLElement && focused !== e.target) focused.blur()
        }}
      >
        {active.length > 0 && (
          <div>
            {sortMode === 'manual' ? (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={active.map((t) => t.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {active.map((todo) => (
                    <SortableTodoItem
                      key={todo.id}
                      todo={todo}
                      isNew={todo.id === newTodoId}
                      isBursting={todo.id === burstingId}
                      onToggle={handleToggle}
                      onDelete={handleDelete}
                      onEdit={handleEdit}
                    />
                  ))}
                </SortableContext>
              </DndContext>
            ) : (
              active.map((todo) => (
                <TodoItem
                  key={todo.id}
                  todo={todo}
                  isNew={todo.id === newTodoId}
                  isBursting={todo.id === burstingId}
                  onToggle={handleToggle}
                  onDelete={handleDelete}
                  onEdit={handleEdit}
                />
              ))
            )}
          </div>
        )}

        {completed.length > 0 && (
          <div>
            {active.length > 0 && (
              <div className="flex h-[45px] items-center gap-2 border-b pl-12">
                <span className="flex-1 text-sm font-semibold text-muted-foreground">
                  Done ({completed.length})
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-10 px-3 text-sm text-primary"
                  onClick={handleClearCompleted}
                >
                  Clear
                </Button>
              </div>
            )}
            {completed.map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                onToggle={handleToggle}
                onDelete={handleDelete}
                onEdit={handleEdit}
              />
            ))}
          </div>
        )}

        {showCelebration && active.length === 0 && completed.length > 0 && (
          <p role="status" className="flex items-center gap-3 py-4 pl-2 font-display text-3xl">
            <Starburst className="h-10 w-10 text-tomato" />
            That’s everything!
          </p>
        )}

        {active.length === 0 && completed.length === 0 && (
          <p className="flex min-h-[45px] items-center pl-12 pr-2 text-muted-foreground">
            {query ? `Nothing here matches “${query}”` : 'Nothing on this list yet'}
          </p>
        )}
      </div>

      {!query && (
        <div className="-mx-4 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <AddTodoInput ref={addInputRef} onAdd={handleAdd} />
        </div>
      )}
    </div>
  )
}
