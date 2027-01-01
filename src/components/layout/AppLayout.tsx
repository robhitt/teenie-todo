import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Starburst } from '@/components/ui/atomic'
import { Sidebar } from './Sidebar'
import { OfflineBanner } from './OfflineBanner'

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-[100dvh] bg-background">
      {/* Desktop sidebar */}
      <div className="hidden md:block">
        <Sidebar onNavigate={() => {}} />
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden" onClick={() => setSidebarOpen(false)}>
          <div className="absolute inset-0 bg-foreground/50" />
          <div
            className="relative h-full w-72 max-w-[85vw] animate-in slide-in-from-left duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <Sidebar onNavigate={() => setSidebarOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile header */}
        <div className="roofline flex items-center bg-turquoise px-2 pb-3 pt-1 md:hidden">
          <Button variant="ghost" size="icon" className="h-11 w-11 hover:bg-foreground/10" aria-label="Open your lists" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-5 w-5" />
          </Button>
          <span className="ml-1 font-logo text-2xl">Teenie ToDo</span>
          <Starburst className="ml-auto mr-3 h-8 w-8 text-white" />
        </div>

        <OfflineBanner />

        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
