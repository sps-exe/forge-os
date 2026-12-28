import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { startSignIn } from '@/app/actions'
import { Logo } from '@/components/logo'
import { WeekForge } from '@/components/try-a-day'
import { currentUserId, signInWith } from '@/lib/auth'

export const metadata: Metadata = { title: 'Sign in' }

const ERRORS: Record<string, string> = {
  OAuthAccountNotLinked:
    'You already have an account with this email. Use the button you used last time.',
  AccessDenied: 'Sign-in was cancelled.',
  SessionRequired: 'Your sign-in has ended. Please sign in again.',
  Cookies:
    'Your browser blocks cookies. Allow them for this site, because Forge OS needs one to open the version without an account.',
}

const NAMES = { github: 'GitHub', google: 'Google' }

export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const [{ error }, userId] = await Promise.all([searchParams, currentUserId()])
  if (userId && !error) redirect('/today')

  const providers = (['github', 'google'] as const).filter((name) => signInWith[name])
  const open = providers.length > 0
  return (
    <>
      <header className="bg-ink text-chalk on-dark">
        <div className="wrap flex h-16 items-center">
          <Logo />
        </div>
      </header>
      <main className="bg-straw min-h-[calc(100vh-4rem)] pb-14">
        <WeekForge />
        <div className="bg-ink mb-8 h-3" />
        <div className="tile mx-4 max-w-md sm:mx-auto">
          <h1 className="text-5xl">
            {open ? 'Keep your plan on every device' : 'No account needed'}
          </h1>
          {error && (
            <p role="alert" className="border-red mt-5 border-l-[6px] pl-3 font-bold">
              {ERRORS[error] ?? 'Sign-in did not work. Please try again.'}
            </p>
          )}
          {open ? (
            <div className="mt-7 space-y-3">
              {providers.map((name) => (
                <form key={name} action={startSignIn.bind(null, name)}>
                  <button className="button-ink w-full">Continue with {NAMES[name]}</button>
                </form>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-lg">
              Signing in is not set up on this site. You can still use everything, and it saves in
              this browser.
            </p>
          )}
          <p className="mt-8">
            {open ? 'Not ready for an account?' : 'It starts with sample data.'}
          </p>
          {/* A full page load, because /try sets a cookie */}
          <a href="/try" className={`${open ? 'button-line' : 'button-red'} mt-2 w-full`}>
            Try it without one
          </a>
        </div>
      </main>
    </>
  )
}
