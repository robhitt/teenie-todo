import { useState } from 'react'
import { Avatar } from './avatar'
import type { Profile } from '@/types/database'

interface AvatarStackProps {
  members: Profile[]
  ownerId?: string
  currentUserId?: string
  max?: number
}

function nameOf(member: Profile) {
  return member.display_name || member.email || 'Someone'
}

/** Faces of everyone on a list: hover one for a name, tap for the full list */
export function AvatarStack({ members, ownerId, currentUserId, max = 5 }: AvatarStackProps) {
  const [isOpen, setIsOpen] = useState(false)
  const visible = members.slice(0, max)
  const overflow = members.length - max
  const labelFor = (member: Profile) => (member.id === currentUserId ? `${nameOf(member)} (you)` : nameOf(member))

  return (
    <div className="relative" onKeyDown={(e) => { if (e.key === 'Escape') setIsOpen(false) }}>
      <button
        type="button"
        className="flex min-h-11 items-center -space-x-1 rounded-tv px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`On this list: ${members.map(labelFor).join(', ')}`}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        {visible.map((member) => (
          <span key={member.id} className="group/person relative hover:z-10">
            <Avatar profile={member} />
            {!isOpen && (
              <span className="pointer-events-none absolute left-1/2 top-full mt-2 hidden -translate-x-1/2 whitespace-nowrap rounded-tv-sm bg-foreground px-2.5 py-1 text-sm font-medium text-background group-hover/person:block">
                {labelFor(member)}
              </span>
            )}
          </span>
        ))}
        {overflow > 0 && (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-medium ring-2 ring-background">
            +{overflow}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-[5]" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 z-10 mt-1 w-72 max-w-[calc(100vw-5rem)] rounded-tv border-2 border-foreground bg-popover p-4">
            <p className="mb-3 font-display text-xl leading-none">On this list</p>
            <ul className="space-y-3">
              {members.map((member) => (
                <li key={member.id} className="flex items-center gap-3">
                  <Avatar profile={member} className="shrink-0" />
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate font-medium">{labelFor(member)}</p>
                    {member.display_name && <p className="truncate text-sm text-muted-foreground">{member.email}</p>}
                  </div>
                  {member.id === ownerId && <span className="shrink-0 text-sm text-muted-foreground">Owner</span>}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  )
}
