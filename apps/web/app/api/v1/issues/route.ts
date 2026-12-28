import { ForgeError } from '@forge/shared'
import { goodFirstIssues, LANGUAGES } from '@/lib/issues'
import { respond } from '@/lib/respond'

export const GET = (request: Request) =>
  respond(async () => {
    const asked = new URL(request.url).searchParams.get('language')
    const language = LANGUAGES.find((l) => l === asked)
    if (!language) throw new ForgeError(400, 'Choose a language from the list.')
    return goodFirstIssues(language).catch((error) => {
      console.warn('GitHub issues failed:', error)
      throw new ForgeError(503, 'GitHub is not answering right now. Try again in a few minutes.')
    })
  })
