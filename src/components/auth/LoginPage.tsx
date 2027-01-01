import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { RoadsideSign, Starburst } from '@/components/ui/atomic'

interface LoginPageProps {
  redirectTo?: string
}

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
    <main className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-turquoise">
      <Starburst className="absolute left-[6%] top-[7%] h-14 w-14 text-white md:h-24 md:w-24" />
      <Starburst className="absolute right-[7%] top-[16%] h-10 w-10 text-mustard md:top-[10%] md:h-16 md:w-16" />
      <Starburst className="absolute bottom-[30%] right-[4%] hidden h-20 w-20 text-white md:block" />

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-end pt-6 md:grid md:grid-cols-2 md:items-end md:gap-12 md:px-6">
        <RoadsideSign className="mx-auto h-[min(52dvh,560px)] w-full px-6 md:h-[min(82dvh,720px)] md:px-0" />
        {/* On phones this is the counter the sign stands on */}
        <div className="relative border-t-8 border-foreground bg-background px-6 pb-5 pt-5 md:self-center md:border-0 md:bg-transparent md:p-0">
          <h1 className="sr-only">Teenie ToDo</h1>
          <p className="font-display text-4xl leading-none md:text-6xl">One list, shared.</p>
          <p className="mt-3 max-w-sm text-lg leading-snug md:mt-4 md:text-xl">
            Check off the milk and everyone else sees it’s done.
          </p>
          <Button
            onClick={handleGoogleLogin}
            size="lg"
            className="mt-5 h-[52px] w-full gap-3 bg-foreground text-lg hover:bg-foreground/85 sm:w-auto md:mt-8"
          >
            <GoogleIcon />
            Sign in with Google
          </Button>
        </div>
      </div>

      {/* Laminate counter with a chrome edge */}
      <div aria-hidden="true" className="h-14 shrink-0 border-foreground bg-background md:h-24 md:border-t-8">
        <div className="laminate h-full" />
      </div>
    </main>
  )
}
