import { Check } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface LoginPageProps {
  redirectTo?: string
}

const SAMPLE_ITEMS = [
  { text: 'Peanut butter', done: true },
  { text: 'Milk', done: true },
  { text: 'Birthday candles', done: false },
  { text: 'Lemons', done: false },
  { text: 'Dog food', done: false },
]

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="rounded-full bg-white p-0.5 !size-6">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

/** Decorative picture of the product: a page from the pad */
function SamplePad() {
  return (
    <div aria-hidden="true" className="w-full max-w-sm -rotate-2 bg-background shadow-[10px_12px_0_var(--color-pad-deep)]">
      <div className="h-7 bg-foreground" />
      <div className="paper-margin pb-11">
        <p className="border-b py-3 pl-14 font-display text-2xl font-bold">Groceries</p>
        {SAMPLE_ITEMS.map(({ text, done }) => (
          <div key={text} className="flex h-11 items-center border-b pl-3">
            <span className={cn('flex h-5 w-5 items-center justify-center rounded-[5px] border-2', done ? 'border-primary bg-primary' : 'border-foreground/45')}>
              {done && <Check className="h-3.5 w-3.5 text-white" strokeWidth={3.5} />}
            </span>
            <span className={cn('ml-6', done && 'text-muted-foreground line-through decoration-primary/60 decoration-[1.5px]')}>{text}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function LoginPage({ redirectTo }: LoginPageProps) {
  const handleGoogleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectTo ?? window.location.origin,
      },
    })
  }

  return (
    <main className="flex min-h-[100dvh] items-center overflow-hidden bg-pad px-6 py-10">
      <div className="mx-auto grid w-full max-w-5xl items-center gap-12 md:grid-cols-2 md:gap-16">
        <div>
          <h1 className="font-display text-5xl font-extrabold leading-none tracking-tight md:text-7xl">
            Teenie ToDo
          </h1>
          <p className="mt-4 max-w-sm text-lg leading-snug md:mt-6 md:text-xl">
            One list, shared. Check off the milk and everyone else sees it’s done.
          </p>
          <Button
            onClick={handleGoogleLogin}
            size="lg"
            className="mt-6 h-12 w-full gap-3 text-base sm:w-auto md:mt-8"
          >
            <GoogleIcon />
            Sign in with Google
          </Button>
        </div>
        <div className="flex justify-center">
          <SamplePad />
        </div>
      </div>
    </main>
  )
}
