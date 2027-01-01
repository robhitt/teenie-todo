import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { Plus, LogOut, Users } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { fetchLists } from '@/store/slices/listsSlice'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface SidebarProps {
  onNavigate: () => void
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const dispatch = useAppDispatch()
  const lists = useAppSelector((state) => state.lists.items)
  const listsLoading = useAppSelector((state) => state.lists.loading)
  const user = useAppSelector((state) => state.auth.user)

  useEffect(() => {
    dispatch(fetchLists())
  }, [dispatch])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
  }

  return (
    <div className="flex h-full w-full flex-col bg-turquoise md:w-64">
      <div className="flex items-center justify-between py-4 pl-5 pr-3">
        <h2 className="font-logo text-[26px] leading-none">Teenie ToDo</h2>
        <Button variant="ghost" size="icon" className="hover:bg-foreground/10" onClick={handleSignOut} title="Sign out" aria-label="Sign out">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>

      <nav aria-label="Your lists" className="flex-1 overflow-auto py-2 pl-2">
        {listsLoading ? (
          <div className="space-y-2 p-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-9 animate-pulse rounded-tv bg-foreground/10" />
            ))}
          </div>
        ) : lists.length === 0 ? (
          <div className="px-3 py-4 text-sm">
            Your lists will show up here.
          </div>
        ) : (
          lists.map((list) => (
            <NavLink
              key={list.id}
              to={`/list/${list.id}`}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex min-h-11 items-center gap-2 px-4 py-2.5 text-base transition-colors',
                  isActive ? 'sign-tab bg-background font-semibold' : 'hover:bg-white/25'
                )
              }
            >
              <span className="flex-1 truncate">{list.name}</span>
              {list.owner_id !== user?.id && (
                <Users aria-label="Shared with you" className="h-4 w-4 shrink-0" />
              )}
            </NavLink>
          ))
        )}
      </nav>

      <div aria-hidden="true" className="laminate h-28 shrink-0 [@media(max-height:560px)]:hidden" />

      <div className="bg-turquoise-deep p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <NavLink
          to="/new-list"
          onClick={onNavigate}
          className="flex items-center gap-2 rounded-tv min-h-11 px-3 py-2.5 text-base font-semibold transition-colors hover:bg-foreground/10"
        >
          <Plus className="h-4 w-4" />
          New list
        </NavLink>

        <div className="mt-2 flex items-center justify-between px-3 py-1">
          {user && (
            <span className="truncate text-xs">
              {user.email}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
