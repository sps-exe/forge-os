import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { TRIAL_COOKIE } from '@/lib/trial'

const DAY = 60 * 60 * 24

/** Opens the version without an account, `?leave` closes it. */
export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  // Relative addresses, because the host seen here can differ from the public one.
  const go = (to: string) =>
    new NextResponse(null, { status: 307, headers: { Location: to, 'Cache-Control': 'no-store' } })

  // The second step checks that the browser kept the cookie. Without this it would go in circles.
  if (searchParams.has('check'))
    return go(request.cookies.has(TRIAL_COOKIE) ? '/today' : '/sign-in?error=Cookies')

  const leaving = searchParams.has('leave')
  const response = go(leaving ? '/' : '/try?check')
  response.cookies.set(TRIAL_COOKIE, '1', {
    path: '/',
    sameSite: 'lax',
    maxAge: leaving ? 0 : DAY * 365,
  })
  return response
}
