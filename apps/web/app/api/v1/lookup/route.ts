import { check, ForgeError, handleInput, platformInput } from '@forge/shared'
import { respond } from '@/lib/respond'
import { lookup } from '@/lib/sites'

// shortcut: counts per server instance, move to a shared store if someone abuses this address
const recent = new Map<string, number[]>()

function slowDown(visitor: string) {
  const minuteAgo = Date.now() - 60_000
  const calls = (recent.get(visitor) ?? []).filter((at) => at > minuteAgo)
  if (calls.length >= 20) throw new ForgeError(429, 'That was a lot of requests. Wait a minute.')
  if (recent.size > 5000) recent.clear()
  recent.set(visitor, [...calls, Date.now()])
}

/** Lets /try show real public numbers without an account. */
export const GET = (request: Request) =>
  respond(async () => {
    slowDown(request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local')
    const params = new URL(request.url).searchParams
    const platform = check(platformInput, params.get('platform'))
    return lookup(platform, check(handleInput, params.get('handle')))
  })
