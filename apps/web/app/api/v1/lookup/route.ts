import { check, handleInput, platformInput } from '@forge/shared'
import { respond } from '@/lib/respond'
import { lookup } from '@/lib/sites'
import { slowDown } from '@/lib/slow-down'

/** Lets /try show real public numbers without an account. */
export const GET = (request: Request) =>
  respond(async () => {
    slowDown(request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local')
    const params = new URL(request.url).searchParams
    const platform = check(platformInput, params.get('platform'))
    return lookup(platform, check(handleInput, params.get('handle')))
  })
