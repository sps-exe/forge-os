import { NextResponse } from 'next/server'
import { TRIAL_COOKIE } from '@/lib/trial'

export function GET(request: Request) {
  const leaving = new URL(request.url).searchParams.has('leave')
  // A relative address, because the host seen here can differ from the public one.
  const response = new NextResponse(null, {
    status: 307,
    headers: { Location: leaving ? '/' : '/today', 'Cache-Control': 'no-store' },
  })
  response.cookies.set(TRIAL_COOKIE, '1', {
    path: '/',
    sameSite: 'lax',
    maxAge: leaving ? 0 : 60 * 60 * 24 * 365,
  })
  return response
}
