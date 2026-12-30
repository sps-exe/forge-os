import { z } from 'zod'
import { isDay, isTimezone } from './days'
import { CHECK_AGAIN_MS, type Forge } from './forge'
import { ForgeError, PLATFORMS } from './types'

/** Postgres cannot store the null character, and nobody types it on purpose. */
const text = (max: number) =>
  z
    .string()
    .transform((v) => v.replace(/\0|\p{Cs}/gu, '').trim())
    .refine((v) => v.length <= max, `That is too long. Use at most ${max} characters.`)
const filled = (max: number, message: string) => text(max).refine((v) => v !== '', message)

const link = text(500)
  .refine(
    (v) => v === '' || (/^https?:\/\//i.test(v) && URL.canParse(v)),
    'The link must start with https://',
  )
  .optional()

export const platformInput = z.enum(PLATFORMS)

export const handleInput = z
  .string()
  .trim()
  .regex(/^[\w.-]{1,40}$/, 'A username only has letters, numbers, dots, dashes and underscores.')
  // These two would change which page of the site is read.
  .refine((v) => v !== '.' && v !== '..', 'That is not a username.')

const planBody = z.object({
  timezone: z.string().refine(isTimezone, 'Choose a time zone from the list.').optional(),
  interviewOn: z.string().refine(isDay, 'Choose a date.').nullable().optional(),
  startRound: z.number().int().min(1).max(3).optional(),
  displayName: text(40).optional(),
  bio: text(280).optional(),
})
const taskBody = z.object({
  title: filled(120, 'Write what you want to do.'),
  url: link,
})
const moveBody = z.object({
  id: z.string(),
  status: z.enum(['PENDING', 'COMPLETED', 'SKIPPED']),
})
const notes = text(1000).optional()
const solveBody = z.object({ id: z.string(), confident: z.boolean(), notes })
const cardBody = z.object({
  title: filled(120, 'Give the card a name.'),
  topic: filled(64, 'Write a topic.'),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  notes,
  solutionUrl: link,
})
const reviewBody = z.object({ id: z.string(), remembered: z.boolean() })
const idBody = z.object({ id: text(200) })
const knowBody = z.object({ id: z.string(), slug: z.string() })
const connectBody = z.object({ platform: platformInput, handle: handleInput })
const platformBody = z.object({ platform: platformInput })

export function check<T>(schema: z.ZodType<T>, value: unknown): T {
  // This message only replaces the validator's own ones, not those written above.
  const result = schema.safeParse(value, { error: () => 'Please check what you typed.' })
  if (result.success) return result.data
  throw new ForgeError(400, result.error.issues[0]!.message)
}

/** The whole API. The server and /try both go through here, so they check and do the same things. */
export async function handle(forge: Forge, method: string, path: string, body?: unknown) {
  switch (`${method} ${path}`) {
    case 'GET me':
      return forge.me()
    case 'PATCH me':
      return forge.savePlan(check(planBody, body))
    case 'DELETE me':
      return forge.deleteEverything()

    case 'GET tasks':
      return forge.tasks()
    case 'POST tasks':
      return forge.addTask(check(taskBody, body))
    case 'PATCH tasks': {
      const { id, status } = check(moveBody, body)
      return forge.moveTask(id, status)
    }
    case 'POST tasks/solve': {
      const { id, confident, notes } = check(solveBody, body)
      return forge.solve(id, confident, notes)
    }
    case 'POST tasks/know':
    case 'DELETE tasks/know': {
      const { id, slug } = check(knowBody, body)
      return method === 'POST' ? forge.alreadyKnow(id, slug) : forge.doNotKnow(id, slug)
    }
    case 'POST tasks/another':
      return forge.anotherProblem()

    case 'GET cards':
      return forge.cards()
    case 'POST cards':
      return forge.addCard(check(cardBody, body))
    case 'PATCH cards': {
      const { id, remembered } = check(reviewBody, body)
      return forge.reviewCard(id, remembered)
    }
    case 'DELETE cards':
      return forge.removeCard(check(idBody, body).id)

    case 'GET accounts':
      return forge.accounts()
    case 'POST accounts': {
      const { platform, handle } = check(connectBody, body)
      return forge.connect(platform, handle)
    }
    case 'DELETE accounts':
      return forge.disconnect(check(platformBody, body).platform)

    case 'GET goals':
      return forge.goals()
    case 'GET progress':
      return forge.progress()
  }
  if ((method === 'GET' || method === 'POST') && path.startsWith('stats/'))
    return forge.stats(
      check(platformInput, path.slice(6)),
      method === 'POST' ? CHECK_AGAIN_MS : undefined,
    )
  throw new ForgeError(404, 'There is nothing at this address.')
}
