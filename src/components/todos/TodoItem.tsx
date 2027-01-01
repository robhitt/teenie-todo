import { useState, useRef, useEffect, useCallback } from 'react'
import { Trash2, Pencil } from 'lucide-react'
import { CheckBurst } from '@/components/ui/atomic'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Todo } from '@/types/database'

interface TodoItemProps {
  todo: Todo
  /** Just added by this user: scroll to it and highlight it briefly */
  isNew?: boolean
  /** Just checked off: play the starburst */
  isBursting?: boolean
  onToggle: (id: string, isCompleted: boolean) => void
  onDelete: (id: string) => void
  onEdit: (id: string, text: string) => void
}

const SWIPE_MAX = 144 // two 72px buttons: Edit + Delete
const SWIPE_THRESHOLD = 50

export function TodoItem({ todo, isNew = false, isBursting = false, onToggle, onDelete, onEdit }: TodoItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editText, setEditText] = useState(todo.text)
  const inputRef = useRef<HTMLInputElement>(null)
  const rowRef = useRef<HTMLDivElement>(null)

  // revealWidth: 0 (closed) to SWIPE_MAX (fully open)
  const [revealWidth, setRevealWidth] = useState(0)
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const swiping = useRef(false)
  const locked = useRef<'horizontal' | 'vertical' | null>(null)
  const startReveal = useRef(0)

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [isEditing])

  useEffect(() => {
    if (!isNew) return
    // Wait for the phone keyboard to finish closing before scrolling
    const timer = setTimeout(() => {
      window.scrollTo(0, 0) // iOS can leave the page shifted up by the keyboard
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      rowRef.current?.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' })
    }, 300)
    return () => clearTimeout(timer)
  }, [isNew])

  const handleToggle = () => {
    if (isEditing || swiping.current) return
    // With the swipe actions open, a tap closes them instead of toggling
    if (revealWidth > 0) {
      setRevealWidth(0)
      return
    }
    onToggle(todo.id, !todo.is_completed)
  }

  const handleEditStart = (e: React.MouseEvent) => {
    e.stopPropagation()
    setRevealWidth(0)
    setEditText(todo.text)
    setIsEditing(true)
  }

  const handleEditSave = () => {
    const trimmed = editText.trim()
    if (trimmed && trimmed !== todo.text) {
      onEdit(todo.id, trimmed)
    }
    setIsEditing(false)
  }

  const handleEditKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter') {
      inputRef.current?.blur() // saves via onBlur
    } else if (e.key === 'Escape') {
      setEditText(todo.text)
      setIsEditing(false)
    }
  }

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (isEditing) return
    const touch = e.touches[0]
    touchStart.current = { x: touch.clientX, y: touch.clientY }
    startReveal.current = revealWidth
    locked.current = null
    swiping.current = false
  }, [isEditing, revealWidth])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchStart.current) return
    const touch = e.touches[0]
    const deltaX = touch.clientX - touchStart.current.x
    const deltaY = touch.clientY - touchStart.current.y

    if (!locked.current) {
      if (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10) {
        locked.current = Math.abs(deltaX) > Math.abs(deltaY) ? 'horizontal' : 'vertical'
      }
    }

    if (locked.current === 'horizontal') {
      e.preventDefault()
      swiping.current = true
      // Swipe left (negative deltaX) increases reveal; swipe right decreases
      const newWidth = Math.max(0, Math.min(SWIPE_MAX, startReveal.current - deltaX))
      setRevealWidth(newWidth)
    }
  }, [])

  const handleTouchEnd = useCallback(() => {
    touchStart.current = null
    if (!swiping.current) return
    // Small delay to prevent toggle firing on swipe end
    setTimeout(() => { swiping.current = false }, 50)
    // Measure from where the swipe began, so closing takes as little as opening
    const openAt = startReveal.current > 0 ? SWIPE_MAX - SWIPE_THRESHOLD : SWIPE_THRESHOLD
    setRevealWidth((prev) => (prev >= openAt ? SWIPE_MAX : 0))
  }, [])

  const isAnimating = revealWidth === 0 || revealWidth === SWIPE_MAX

  return (
    <div
      ref={rowRef}
      className={cn('flex border-b transition-colors duration-700', isNew && 'bg-mustard/40')}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      {/* Content area — stays in place, shrinks from right when swiping */}
      <div
        className={cn(
          'group flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 py-1.5 pl-2 pr-2 transition-colors duration-150',
          '[@media(hover:hover)]:hover:bg-turquoise/15 active:bg-turquoise/25',
        )}
        onClick={handleToggle}
      >
        <button
          type="button"
          role="checkbox"
          aria-checked={todo.is_completed}
          aria-label={todo.text}
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-tv',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            'transition-transform duration-150 active:scale-90'
          )}
          onClick={(e) => { e.stopPropagation(); handleToggle() }}
        >
          {todo.is_completed
            ? <CheckBurst className={cn('h-7 w-7', isBursting && 'animate-burst')} />
            : <span className="h-[22px] w-[22px] rounded-tv-sm border-2 border-primary bg-card" />}
        </button>
        {isEditing ? (
          <>
          {/* Catches the tap that ends editing so it can't toggle another item */}
          <div
            className="fixed inset-0 z-20 cursor-default"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); inputRef.current?.blur() }}
          />
          <input
            ref={inputRef}
            type="text"
            aria-label="Edit item"
            enterKeyHint="done"
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onBlur={handleEditSave}
            onKeyDown={handleEditKeyDown}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            // 16px text on phones stops iOS zooming in on focus
            className="relative z-30 min-w-0 flex-1 rounded-none border-b-2 border-primary bg-transparent text-[17px] outline-none"
          />
          </>
        ) : (
          <span
            className={cn(
              // Long items wrap so they can always be read in full
              'min-w-0 flex-1 text-[17px] leading-snug [overflow-wrap:anywhere]',
              todo.is_completed && 'text-muted-foreground line-through decoration-tomato/60 decoration-[1.5px]'
            )}
          >
            {todo.text}
          </span>
        )}
        {/* Hover devices only; touch devices use the swipe actions */}
        {!isEditing && (
          <div className="hidden shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 [@media(hover:hover)]:flex">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:bg-primary/15 hover:text-primary"
              aria-label="Edit item"
              title="Edit"
              onClick={handleEditStart}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
              aria-label="Delete item"
              title="Delete"
              onClick={(e) => { e.stopPropagation(); onDelete(todo.id) }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>

      {/* Swipe actions — grow from 0 to SWIPE_MAX width */}
      {revealWidth > 0 && (
        <div
          className="flex shrink-0 overflow-hidden text-sm font-semibold"
          style={{
            width: revealWidth,
            transition: isAnimating ? 'width 200ms ease-out' : 'none',
          }}
        >
          <button
            type="button"
            className="flex min-w-0 flex-1 items-center justify-center overflow-hidden bg-mustard text-foreground"
            onClick={handleEditStart}
          >
            Edit
          </button>
          <button
            type="button"
            className="flex min-w-0 flex-1 items-center justify-center overflow-hidden bg-destructive text-white"
            onClick={(e) => {
              e.stopPropagation()
              setRevealWidth(0)
              onDelete(todo.id)
            }}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  )
}
