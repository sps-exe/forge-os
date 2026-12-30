import { addDays, chainOf, dayIn, streakOf, type Day } from './days'
import { goalsOf } from './goals'
import { isProven, siteTasks } from './proof'
import { firstInterval, nextInterval, paceOf, problemsLeft, questionFor, reasonFor } from './plan'
import { problemAt, PROBLEMS, problemUrl, type Problem } from './problems'
import {
  ForgeError,
  type Card,
  type DayCount,
  type Lookup,
  type Plan,
  type Platform,
  type PlatformStats,
  type Store,
  type Task,
  type TaskStatus,
} from './types'

const STATS_FRESH_MS = 2 * 60 * 1000
/** "Check again" reads the site anew, but not more often than this. */
export const CHECK_AGAIN_MS = 15 * 1000
const SITE_TASK: Partial<Record<Platform, Task['type']>> = {
  CODEFORCES: 'CODEFORCES_PRACTICE',
  GITHUB: 'GITHUB_CONTRIBUTION',
}
const MAX_OWN_TASKS = 10
const MAX_PROBLEMS_A_DAY = 10
const MAX_CARDS = 500
const CHAIN_DAYS = 14
const HISTORY_DAYS = 7
const ORDER = [
  'REVISION',
  'LEETCODE_DAILY',
  'CODEFORCES_PRACTICE',
  'GITHUB_CONTRIBUTION',
  'INTERVIEW_QUESTION',
]
const placeOf = (task: Task) =>
  ORDER.includes(task.type) ? ORDER.indexOf(task.type) : ORDER.length

/** Every action in the app. It runs on the server with an account, and in the browser at /try. */
export class Forge {
  constructor(
    private readonly store: Store,
    private readonly lookup: Lookup,
    private readonly now: () => Date = () => new Date(),
  ) {}

  private async today() {
    const profile = await this.store.profile()
    if (!profile) throw new ForgeError(401, 'Please sign in again.')
    return { profile, day: dayIn(profile.timezone, this.now()) }
  }

  async me() {
    return (await this.today()).profile
  }

  async savePlan(plan: Partial<Plan>) {
    const { profile, day } = await this.today()
    const date = plan.interviewOn
    // Saving again on the day of the interview must not be refused, or the date gets lost.
    if (date && (date < day || (date === day && date !== profile.interviewOn)))
      throw new ForgeError(400, 'Choose a day after today for the interview.')
    await this.store.savePlan(plan)
    const changed =
      (plan.startRound !== undefined && plan.startRound !== profile.startRound) ||
      (date !== undefined && date !== profile.interviewOn)
    if (changed && profile.startRound !== null) await this.replan()
  }

  /** Makes today's open problems fit a plan that has just changed. */
  private async replan() {
    const { profile, day } = await this.today()
    const { left, pace } = await this.plan(profile, day)
    const problems = (await this.store.tasks(day)).filter(problemOf)
    let extra = problems.length - pace.perDay
    const open: Task[] = []
    for (const task of [...problems].reverse()) {
      if (task.status !== 'PENDING') continue
      if (extra > 0) {
        extra -= 1
        await this.store.removeTask(task.id)
      } else open.unshift(task)
    }
    const used = new Set(
      problems.filter((t) => t.status !== 'PENDING').map((t) => problemOf(t)!.slug),
    )
    for (const task of open) {
      const next = left.find((p) => !used.has(p.slug))
      if (!next) await this.store.removeTask(task.id)
      else if (next.slug !== problemOf(task)!.slug)
        await this.store.replaceTask(task.id, next.title, problemUrl(next.slug))
      if (next) used.add(next.slug)
    }
  }

  async deleteEverything() {
    await this.store.deleteEverything()
  }

  private async plan(profile: Plan, day: Day) {
    const startRound = profile.startRound ?? 1
    const [solved, tasks] = await Promise.all([this.store.solved(), this.store.tasks(day)])
    const slugs = new Set(solved.map((s) => s.slug))
    const left = problemsLeft(slugs, startRound)
    const doneToday = tasks.filter(
      (t) => t.status === 'COMPLETED' && (problemOf(t)?.round ?? 0) >= startRound,
    ).length
    return { solved, slugs, left, pace: paceOf(left.length, profile.interviewOn, day, doneToday) }
  }

  /** Fixed ids mean that two tabs opening at the same moment cannot create a task twice. */
  private newProblem(owner: string, day: Day, taken: Task[], problem: Problem): Task {
    // Replanning can remove one from the middle, so counting them would reuse a number.
    let number = 1
    while (taken.some((t) => t.id === `${owner}-${day}-problem-${number}`)) number += 1
    return {
      id: `${owner}-${day}-problem-${number}`,
      type: 'LEETCODE_DAILY',
      title: problem.title,
      url: problemUrl(problem.slug),
      status: 'PENDING',
    }
  }

  private async fillToday(owner: string, day: Day, left: Problem[], perDay: number) {
    const saved = await this.store.tasks(day)
    const has = (type: Task['type']) => saved.filter((t) => t.type === type)
    const added: Task[] = []

    const problems = saved.filter(problemOf)
    const free = left.filter((p) => !problems.some((t) => problemOf(t)!.slug === p.slug))
    for (let count = problems.length; count < perDay && free.length; count += 1)
      added.push(this.newProblem(owner, day, [...saved, ...added], free.shift()!))

    const { due } = await this.cards()
    const [review] = has('REVISION')
    if (due.length && !review)
      added.push({
        id: `${owner}-${day}-review`,
        type: 'REVISION',
        title: 'Review your cards',
        url: null,
        status: 'PENDING',
      })

    if (!has('INTERVIEW_QUESTION').length)
      added.push({
        id: `${owner}-${day}-question`,
        type: 'INTERVIEW_QUESTION',
        title: questionFor(day),
        url: null,
        status: 'PENDING',
      })

    for (const task of siteTasks(owner, day, await this.store.accounts()))
      if (!has(task.type).length) added.push(task)

    if (added.length) await this.store.addTasks(day, added)
  }

  async tasks() {
    const { profile, day } = await this.today()
    if (profile.startRound === null) return { day, ready: false as const }

    const { slugs, left, pace } = await this.plan(profile, day)
    await this.fillToday(profile.id, day, left, pace.perDay)

    const [tasks, accounts, { due }] = await Promise.all([
      this.store.tasks(day),
      this.store.accounts(),
      this.cards(),
    ])
    // Work that the site itself shows ticks its own task.
    for (const task of tasks)
      if (task.status === 'PENDING' && isProven(task, accounts, day, profile.timezone)) {
        await this.store.moveTask(task.id, 'COMPLETED')
        task.status = 'COMPLETED'
      }
    const days = await this.store.days()
    const recent = accounts.find((a) => a.platform === 'LEETCODE')?.stats?.details.recent ?? []
    return {
      day,
      ready: true as const,
      pace,
      tasks: tasks
        .filter((t) => {
          if (t.status !== 'PENDING') return true
          // The first version of the app had a daily LeetCode task without a problem in it.
          if (t.type === 'LEETCODE_DAILY') return problemOf(t)
          if (t.type === 'CODEFORCES_PRACTICE')
            return accounts.some((a) => a.platform === 'CODEFORCES')
          if (t.type === 'GITHUB_CONTRIBUTION') return accounts.some((a) => a.platform === 'GITHUB')
          return t.type !== 'REVISION' || due.length
        })
        .sort((a, b) => placeOf(a) - placeOf(b))
        .map((task) => {
          const problem = problemOf(task)
          return {
            ...task,
            url: safeUrl(task.url),
            problem: problem ?? null,
            reason: problem ? reasonFor(problem, slugs) : null,
            seenOnLeetCode: Boolean(problem && recent.includes(problem.slug)),
            proven: isProven(task, accounts, day, profile.timezone),
          }
        }),
      streak: streakOf(activeDays(days), latestDay(days, day)),
      chain: chainOf(activeDays(days), day, CHAIN_DAYS),
    }
  }

  private async todaysTask(id: string) {
    const task = (await this.store.tasks((await this.today()).day)).find((t) => t.id === id)
    if (!task) throw new ForgeError(404, 'That task is from another day. Reload to see today.')
    return task
  }

  async addTask(input: { title: string; url?: string }) {
    const { day } = await this.today()
    const own = (await this.store.tasks(day)).filter((t) => t.type === 'CUSTOM')
    if (own.length >= MAX_OWN_TASKS)
      throw new ForgeError(409, `You can add up to ${MAX_OWN_TASKS} tasks a day.`)
    const id = crypto.randomUUID()
    await this.store.addTasks(day, [
      { id, type: 'CUSTOM', title: input.title, url: input.url || null, status: 'PENDING' },
    ])
    // Many requests can pass the check above at once, so each one counts again after saving. In such
    // a burst a few too many may be taken back, but the limit is never passed.
    const saved = (await this.store.tasks(day)).filter((t) => t.type === 'CUSTOM')
    if (saved.length > MAX_OWN_TASKS) {
      await this.store.removeTask(id)
      throw new ForgeError(409, `You can add up to ${MAX_OWN_TASKS} tasks a day.`)
    }
  }

  async anotherProblem() {
    const { profile, day } = await this.today()
    const { left, pace } = await this.plan(profile, day)
    if (pace.daysLeft === 0)
      throw new ForgeError(409, 'Today is your interview, so there are no new problems.')
    const saved = await this.store.tasks(day)
    const today = saved.filter(problemOf)
    // A double click asks twice. One open problem is enough.
    if (today.some((t) => t.status === 'PENDING')) return
    const problem = left.find((p) => !today.some((t) => problemOf(t)!.slug === p.slug))
    if (!problem) throw new ForgeError(409, 'You have done every problem in your plan.')
    if (today.length >= MAX_PROBLEMS_A_DAY)
      throw new ForgeError(409, 'That is plenty for one day. Come back tomorrow.')
    await this.store.addTasks(day, [this.newProblem(profile.id, day, saved, problem)])
  }

  async moveTask(id: string, to: TaskStatus) {
    const task = await this.todaysTask(id)
    if (task.type === 'REVISION' && to === 'COMPLETED' && (await this.cards()).due.length)
      throw new ForgeError(409, 'There are still cards to review.')
    const problem = problemOf(task)
    if (problem && to !== task.status) {
      if (to === 'COMPLETED') throw new ForgeError(400, 'Say how it went first.')
      if (task.status === 'COMPLETED') {
        await this.store.removeSolved(problem.slug)
        await this.store.removeCard(cardFor(id))
      }
    }
    await this.store.moveTask(id, to)
  }

  /** Finishing a problem also makes its card. Repeating this after a failure is safe. */
  async solve(id: string, confident: boolean, notes?: string) {
    const task = await this.todaysTask(id)
    const problem = problemOf(task)
    if (!problem) throw new ForgeError(400, 'This task is not a problem from the plan.')
    if (task.status === 'COMPLETED') return
    const intervalDays = firstInterval(confident)
    await this.store.saveSolved([{ slug: problem.slug, confident }])
    if (!(await this.store.cards()).some((c) => problemAt(c.solutionUrl)?.slug === problem.slug))
      await this.store.addCard({
        id: cardFor(id),
        title: problem.title,
        topic: problem.topic,
        difficulty: problem.level,
        notes: notes || null,
        solutionUrl: problemUrl(problem.slug),
        nextReviewAt: await this.inDays(intervalDays),
        intervalDays,
        reviewCount: 0,
      })
    await this.store.moveTask(id, 'COMPLETED')
  }

  /** For people who solved it before they came here. */
  async alreadyKnow(id: string, slug: string) {
    const { profile, day } = await this.today()
    const task = await this.todaysTask(id)
    const problem = problemOf(task)
    // A double click asks twice, and the task already shows the next problem by then.
    if (problem?.slug !== slug) return
    if (task.status === 'COMPLETED')
      throw new ForgeError(409, 'You already finished this one. Reload to see it.')
    await this.store.saveSolved([{ slug, confident: true }])
    const { left } = await this.plan(profile, day)
    const today = await this.store.tasks(day)
    const next = left.find((p) => !today.some((t) => problemOf(t)?.slug === p.slug))
    if (next) await this.store.replaceTask(id, next.title, problemUrl(next.slug))
    else await this.store.moveTask(id, 'SKIPPED')
  }

  /** Takes alreadyKnow back. */
  async doNotKnow(id: string, slug: string) {
    const task = await this.todaysTask(id)
    const problem = PROBLEMS.find((p) => p.slug === slug)
    if (!problem) return
    if (task.status === 'COMPLETED')
      throw new ForgeError(
        409,
        'You already finished the new problem. Undo it first, then bring this one back.',
      )
    await this.store.removeSolved(slug)
    await this.store.replaceTask(id, problem.title, problemUrl(slug))
    await this.store.moveTask(id, 'PENDING')
  }

  async cards() {
    const { profile, day } = await this.today()
    const cards = (await this.store.cards())
      .map((c) => ({
        ...c,
        solutionUrl: safeUrl(c.solutionUrl),
        dueDay: dayIn(profile.timezone, new Date(c.nextReviewAt)),
      }))
      .sort((a, b) => a.nextReviewAt.localeCompare(b.nextReviewAt))
    return {
      day,
      due: cards.filter((c) => c.dueDay <= day),
      later: cards.filter((c) => c.dueDay > day),
    }
  }

  async addCard(
    input: Pick<Card, 'title' | 'topic' | 'difficulty'> & { notes?: string; solutionUrl?: string },
  ) {
    if ((await this.store.cards()).length >= MAX_CARDS)
      throw new ForgeError(409, `You can keep up to ${MAX_CARDS} cards. Remove one first.`)
    const id = crypto.randomUUID()
    await this.store.addCard({
      id,
      title: input.title,
      topic: input.topic,
      difficulty: input.difficulty,
      notes: input.notes || null,
      solutionUrl: input.solutionUrl || null,
      nextReviewAt: await this.inDays(1),
      intervalDays: 1,
      reviewCount: 0,
    })
    // The same guard as for own tasks, against many requests at once.
    if ((await this.store.cards()).length > MAX_CARDS) {
      await this.store.removeCard(id)
      throw new ForgeError(409, `You can keep up to ${MAX_CARDS} cards. Remove one first.`)
    }
  }

  async reviewCard(id: string, remembered: boolean) {
    const { day, due, later } = await this.cards()
    const card = due.find((c) => c.id === id)
    if (!card) {
      if (later.some((c) => c.id === id)) throw new ForgeError(409, 'This card is not due yet.')
      throw new ForgeError(404, 'This card was removed.')
    }
    const intervalDays = nextInterval(card.intervalDays, remembered)
    await this.store.reviewCard(card, {
      ...card,
      intervalDays,
      reviewCount: card.reviewCount + 1,
      nextReviewAt: await this.inDays(intervalDays),
    })
    const problem = problemAt(card.solutionUrl)
    if (problem) await this.store.saveSolved([{ slug: problem.slug, confident: remembered }])

    // The last card finishes the task, so nobody has to tick it by hand.
    const review = (await this.store.tasks(day)).find((t) => t.type === 'REVISION')
    if (review && !(await this.cards()).due.length)
      await this.store.moveTask(review.id, 'COMPLETED')
    return { intervalDays }
  }

  async removeCard(id: string) {
    await this.store.removeCard(id)
  }

  async accounts() {
    return (await this.store.accounts()).map(({ platform, handle }) => ({ platform, handle }))
  }

  async connect(platform: Platform, handle: string) {
    await this.saveStats(platform, await this.lookup(platform, handle))
  }

  async disconnect(platform: Platform) {
    const account = (await this.store.accounts()).find((a) => a.platform === platform)
    // Today's task was made for this username, so the next one gets its own.
    const type = SITE_TASK[platform]
    const { day } = await this.today()
    for (const task of await this.store.tasks(day))
      if (task.type === type && (task.status !== 'COMPLETED' || account?.handle === 'sample'))
        await this.store.removeTask(task.id)
    await this.store.removeAccount(platform)
  }

  /** If the site cannot be reached, the last saved numbers are returned and marked as old. */
  async stats(platform: Platform, freshFor = STATS_FRESH_MS) {
    const account = (await this.store.accounts()).find((a) => a.platform === platform)
    if (!account) throw new ForgeError(404, 'This site is not connected.')
    const saved = account.stats
    if (saved && this.now().getTime() - new Date(saved.capturedAt).getTime() < freshFor)
      return { ...saved, old: false }
    try {
      const fresh = await this.lookup(platform, account.handle)
      await this.saveStats(platform, fresh)
      return { ...fresh, old: false }
    } catch (error) {
      if (saved) return { ...saved, old: true }
      throw error
    }
  }

  /** Plan problems solved on LeetCode count, except today's, which wait for "how did it go?". */
  private async saveStats(platform: Platform, stats: PlatformStats) {
    const before = (await this.store.accounts()).find((a) => a.platform === platform)
    // One failed part of an answer must not wipe what was known before.
    if (platform === 'CODEFORCES' && !stats.details.accepted)
      stats = {
        ...stats,
        details: { ...stats.details, accepted: before?.stats?.details.accepted },
      }
    await this.store.saveAccount(platform, stats)
    const recent = stats.details.recent ?? []
    if (!recent.length) return
    const { day } = await this.today()
    const [solved, tasks] = await Promise.all([this.store.solved(), this.store.tasks(day)])
    const known = new Set([...solved.map((s) => s.slug), ...tasks.map((t) => problemOf(t)?.slug)])
    const found = PROBLEMS.filter((p) => recent.includes(p.slug) && !known.has(p.slug))
    if (found.length)
      await this.store.saveSolved(found.map((p) => ({ slug: p.slug, confident: true })))
  }

  async progress() {
    const { profile, day } = await this.today()
    const [{ solved, pace }, days] = await Promise.all([this.plan(profile, day), this.store.days()])
    const bySlug = new Map(solved.map((s) => [s.slug, s.confident]))
    const topics = [...new Set(PROBLEMS.map((p) => p.topic))].map((name) => {
      const problems = PROBLEMS.filter((p) => p.topic === name).map((p) => ({
        ...p,
        url: problemUrl(p.slug),
        state: !bySlug.has(p.slug) ? 'new' : bySlug.get(p.slug) ? 'strong' : 'weak',
      }))
      return { name, problems }
    })
    const past = days
      .filter((d) => d.day < day)
      .sort((a, b) => b.day.localeCompare(a.day))
      .slice(0, HISTORY_DAYS)
    const history = await Promise.all(
      past.map(async (d) => ({
        ...d,
        tasks: (await this.store.tasks(d.day))
          .sort((a, b) => placeOf(a) - placeOf(b))
          .map(({ id, title, status }) => ({ id, title, status })),
      })),
    )
    const streak = streakOf(activeDays(days), latestDay(days, day))
    return { day, days, history, topics, pace, streak }
  }

  /** Experience, weekly goals and badges. Worked out from what was really done, never stored. */
  async goals() {
    const { day } = await this.today()
    const [days, accounts] = await Promise.all([this.store.days(), this.store.accounts()])
    return goalsOf(days, accounts, latestDay(days, day))
  }

  /** This time of day, `count` days from now. */
  private async inDays(count: number) {
    const { profile, day } = await this.today()
    const target = addDays(day, count)
    const at = this.now().getTime() + count * 864e5
    // Around a clock change a day has 23 or 25 hours, which could land on the day before or after.
    const right = [0, -2, 2]
      .map((hours) => new Date(at + hours * 36e5))
      .find((date) => dayIn(profile.timezone, date) === target)
    return (right ?? new Date(at)).toISOString()
  }
}

/** Only the plan's own tasks are problems. A task someone typed stays theirs, whatever it links to. */
const problemOf = (task: Task) => (task.type === 'LEETCODE_DAILY' ? problemAt(task.url) : undefined)

/** After a move to a time zone further west, work can be dated after today. It still counts. */
const latestDay = (days: DayCount[], today: Day) =>
  days.reduce((latest, d) => (d.done > 0 && d.day > latest ? d.day : latest), today)

const cardFor = (taskId: string) => `${taskId}-card`

const activeDays = (days: DayCount[]): Day[] => days.filter((d) => d.done > 0).map((d) => d.day)

/** Links saved before validation existed could be javascript: addresses. */
const safeUrl = (url: string | null) => (url && /^https?:\/\//i.test(url) ? url : null)
