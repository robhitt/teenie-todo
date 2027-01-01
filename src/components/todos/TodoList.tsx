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
  onToggle,
  onDelete,
  onEdit,
}: {
  todo: Todo
  isNew: boolean
  onToggle: (id: string, isCompleted: boolean) => void
  onDelete: (id: string) => void
  onEdit: (id: string, text: string) => void
}) {
  const {
    attributes,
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
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TodoItem
        todo={todo}
        isNew={isNew}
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

  const currentList = lists.find((l) => l.id === listId)

  const [showCelebration, setShowCelebration] = useState(false)
  const prevActiveCount = useRef<number | null>(null)
  const [showMenu, setShowMenu] = useState(false)
  const [isRenaming, setIsRenaming] = useState(false)
  const [renameName, setRenameName] = useState('')
  const [showShare, setShowShare] = useState(false)
  const [sortMode, setSortMode] = useState<SortMode>(() => getSortMode(listId))
  const [showSortMenu, setShowSortMenu] = useState(false)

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

  const { query, setQuery, results } = useSearch(todos)

  const { active, completed } = useMemo(() => {
    const sorted = [...results].sort((a, b) => {
      if (sortMode === 'alpha') return a.text.localeCompare(b.text)
      if (sortMode === 'alpha-reverse') return b.text.localeCompare(a.text)
      return a.sort_order - b.sort_order
    })
    return {
      active: sorted.filter((t) => !t.is_completed),
      completed: sorted.filter((t) => t.is_completed),
    }
  }, [results, sortMode])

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
          angle: 60,
          spread: 55,
          origin: { x: 0, y: 0.7 },
        })
        confetti({
          particleCount: 3,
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
    dispatch(optimisticToggle(id))
    dispatch(toggleTodo({ id, isCompleted }))
    toast(isCompleted ? 'Item completed' : 'Item uncompleted', {
      action: {
        label: 'Undo',
        onClick: () => {
          dispatch(optimisticToggle(id))
          dispatch(toggleTodo({ id, isCompleted: !isCompleted }))
        },
      },
    })
  }

  const handleDelete = (id: string) => {
    const todo = todos.find((t) => t.id === id)
    dispatch(deleteTodo(id))
    toast('Item deleted', {
      action: {
        label: 'Undo',
        onClick: () => {
          if (todo && listId) {
            dispatch(addTodo({ listId, text: todo.text }))
          }
        },
      },
    })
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
    if (listId) {
      dispatch(clearCompletedTodos(listId))
      toast('Completed items cleared')
    }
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
        <div className="mb-4 h-9 animate-pulse rounded-md bg-muted" />
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="relative mx-auto flex h-full max-w-2xl flex-col p-4">
      <div className="mb-4 flex items-center gap-2">
        {isRenaming ? (
          <form onSubmit={(e) => { e.preventDefault(); handleRename() }} className="flex flex-1 gap-2">
            <Input
              value={renameName}
              onChange={(e) => setRenameName(e.target.value)}
              autoFocus
              className="text-2xl font-bold"
            />
            <Button type="submit" size="sm">Save</Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setIsRenaming(false)}>Cancel</Button>
          </form>
        ) : (
          <>
            <h1 className="flex-1 text-2xl font-bold">{currentList?.name ?? 'List'}</h1>
            {members.length > 1 && <AvatarStack members={members} />}
            <div className="relative">
              <Button variant="ghost" size="icon" onClick={() => { setShowMenu(!showMenu); setShowSortMenu(false) }}>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
              {showMenu && (
                <>
                <div className="fixed inset-0 z-[5]" onClick={() => setShowMenu(false)} />
                <div className="absolute right-0 z-10 mt-1 w-48 rounded-md border bg-popover py-1 shadow-md">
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
                    <Trash2 className="h-4 w-4" /> Delete List
                  </button>
                </div>
                </>
              )}
            </div>
          </>
        )}
      </div>

      {listId && <ShareListDialog listId={listId} isOpen={showShare} onClose={() => setShowShare(false)} />}

      <div className="flex items-center gap-2">
        <SearchBar value={query} onChange={setQuery} />
        <div className="ml-auto flex shrink-0 items-center gap-2">
        <div className="relative">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1.5 px-2 text-xs text-muted-foreground"
            onClick={() => { setShowSortMenu(!showSortMenu); setShowMenu(false) }}
          >
            <ArrowUpDown className="h-3 w-3" />
            {SORT_LABELS[sortMode]}
          </Button>
          {showSortMenu && (
            <>
            <div className="fixed inset-0 z-[5]" onClick={() => setShowSortMenu(false)} />
            <div className="absolute left-0 right-auto z-10 mt-1 w-36 rounded-md border bg-popover py-1 shadow-md sm:left-auto sm:right-0">
              {(Object.keys(SORT_LABELS) as SortMode[]).map((mode) => (
                <button
                  key={mode}
                  className={cn(
                    'flex w-full items-center px-3 py-1.5 text-sm hover:bg-accent',
                    mode === sortMode && 'font-medium text-primary'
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
            className="h-8 w-8 text-muted-foreground"
            onClick={() => addInputRef.current?.expand()}
          >
            <Plus className="h-4 w-4" />
          </Button>
        )}
        </div>
      </div>

      <div
        className="mt-2 flex-1 overflow-auto [-webkit-overflow-scrolling:auto]"
        // Dismiss the keyboard when the user drags the list. Not onScroll: phones
        // scroll by themselves when the keyboard opens, which would end an edit.
        onTouchMove={(e) => {
          const focused = document.activeElement
          if (focused instanceof HTMLElement && focused !== e.target) focused.blur()
        }}
      >
        {active.length > 0 && (
          <div className="mb-4">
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
              <div className="mb-2 flex items-center gap-2 border-t pt-2">
                <span className="flex-1 text-xs font-medium text-muted-foreground">
                  Completed ({completed.length})
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs text-muted-foreground"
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
          <div className="mb-4 rounded-lg bg-green-50 p-4 text-center">
            <p className="text-lg font-semibold text-green-800">All done!</p>
            <p className="text-sm text-green-600">Every item on this list is complete</p>
          </div>
        )}

        {active.length === 0 && completed.length === 0 && (
          <div className="py-8 text-center text-muted-foreground">
            {query ? 'No items match your search' : 'No items yet. Add one below!'}
          </div>
        )}
      </div>

      {!query && (
        <div className="sticky bottom-0 -mx-4 border-t border-border/50 bg-background/60 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-lg">
          <AddTodoInput ref={addInputRef} onAdd={handleAdd} />
        </div>
      )}
    </div>
  )
}
