import { useEffect } from 'react'
import { Provider } from 'react-redux'
import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { Starburst } from '@/components/ui/atomic'
import { Toaster } from 'sonner'
import { store } from '@/store/store'
import { useAppSelector } from '@/store/hooks'
import { AuthGuard } from '@/components/auth/AuthGuard'
import { AppLayout } from '@/components/layout/AppLayout'
import { TodoList } from '@/components/todos/TodoList'
import { CreateListPage } from '@/components/lists/CreateListDialog'
import { InviteHandler } from '@/components/invite/InviteHandler'

function HomeRedirect() {
  const navigate = useNavigate()
  const lists = useAppSelector((state) => state.lists.items)
  const loading = useAppSelector((state) => state.lists.loading)

  useEffect(() => {
    if (loading) return
    const lastListId = localStorage.getItem('lastListId')
    const target = lists.find((l) => l.id === lastListId) ?? lists[0]
    if (target) navigate(`/list/${target.id}`, { replace: true })
  }, [lists, loading, navigate])

  if (loading || lists.length > 0) return null

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <Starburst className="mb-4 h-16 w-16 text-tomato" />
      <h1 className="font-display text-4xl">Start your first list</h1>
      <p className="mb-6 mt-2 text-muted-foreground">
        Groceries, errands, a packing list. You can share it once it’s made.
      </p>
      <Link to="/new-list" className={buttonVariants({ size: 'lg' })}>New list</Link>
    </div>
  )
}

function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <Routes>
          <Route path="invite/:token" element={<InviteHandler />} />
          <Route
            path="*"
            element={
              <AuthGuard>
                <Routes>
                  <Route element={<AppLayout />}>
                    <Route index element={<HomeRedirect />} />
                    <Route path="list/:listId" element={<TodoList />} />
                    <Route path="new-list" element={<CreateListPage />} />
                  </Route>
                </Routes>
              </AuthGuard>
            }
          />
        </Routes>
      </BrowserRouter>
      <Toaster
        position="bottom-center"
        duration={4000}
        // Sit above the add-item bar instead of covering it
        offset={{ bottom: 88 }}
        mobileOffset={{ bottom: 'calc(84px + env(safe-area-inset-bottom))' }}
        toastOptions={{
          style: { background: 'var(--color-foreground)', color: 'var(--color-background)', border: 'none', fontFamily: 'var(--font-sans)', fontSize: 15, borderRadius: 'var(--radius-tv)' },
          actionButtonStyle: { background: 'var(--color-mustard)', color: 'var(--color-foreground)', fontWeight: 600, height: 36, padding: '0 14px' },
        }}
      />
    </Provider>
  )
}

export default App
