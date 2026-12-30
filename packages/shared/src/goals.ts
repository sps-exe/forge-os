import { addDays, daysBetween, runsOf, streakOf, weekStart, type Day } from './days'
import type { Account, DayCount } from './types'

/**
 * Experience, weekly goals and badges are worked out from the days themselves, never stored. So an
 * undone task takes its points back, and nobody can earn the same points twice.
 */
export const XP = { task: 10, problem: 25, streak: 100 }
export const STREAK_MARKS = [3, 7, 14, 30]

const RANKS = ['Beginner', 'Helper', 'Apprentice', 'Smith', 'Senior smith', 'Master smith']

/** Level n starts at (n - 1)² × 100 points, so every level takes longer than the one before. */
export function levelFor(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 100)) + 1
  const from = (level - 1) ** 2 * 100
  return {
    level,
    rank: RANKS[Math.min(level, RANKS.length) - 1]!,
    have: xp - from,
    need: level ** 2 * 100 - from,
  }
}

export interface Goal {
  id: string
  title: string
  how: string
  value: number
  target: number
  done: boolean
  /** The day it was reached. Null while it is open, or if it depends on another site. */
  on: Day | null
}

export interface Win {
  id: string
  day: Day
  kind: 'streak' | 'quest' | 'badge' | 'level'
  title: string
  xp: number
}

const dayXp = (d: DayCount) => d.problems * XP.problem + (d.done - d.problems) * XP.task

const QUESTS = [
  {
    id: 'tasks',
    title: 'Finish 10 tasks',
    how: 'Every finished task counts.',
    target: 10,
    xp: 150,
  },
  {
    id: 'xp',
    title: 'Earn 200 points',
    how: 'Points from daily tasks count.',
    target: 200,
    xp: 100,
  },
  {
    id: 'streak',
    title: 'Practise 3 days in a row',
    how: 'One task a day is enough.',
    target: 3,
    xp: 120,
  },
]
const SITES = {
  id: 'sites',
  title: 'Connect 2 coding sites',
  how: 'Add your names in settings. Counts while they are connected.',
  target: 2,
  xp: 80,
}

/** One week of one goal: how far it got, and the day it was reached. */
function questIn(week: DayCount[], runs: Map<Day, number>, quest: (typeof QUESTS)[number]) {
  let value = 0
  let on: Day | null = null
  for (const day of week) {
    if (quest.id === 'tasks') value += day.done
    else if (quest.id === 'xp') value += dayXp(day)
    // Days before Monday do not count, or one long streak would win every week on its first day.
    else
      value = Math.max(value, Math.min(runs.get(day.day)!, daysBetween(week[0]!.day, day.day) + 1))
    if (value >= quest.target) on ??= day.day
  }
  return { value, on }
}

export function goalsOf(all: DayCount[], accounts: Account[], today: Day) {
  const days = all
    .filter((d) => d.done > 0 && d.day <= today)
    .sort((a, b) => a.day.localeCompare(b.day))
  const active = days.map((d) => d.day)
  const { runs } = runsOf(active, today)
  const runAt = new Map(runs.map((r) => [r.day, r.run]))
  const wins: Win[] = []

  for (const { day, run } of runs)
    if (STREAK_MARKS.includes(run))
      wins.push({
        id: `streak-${run}-${day}`,
        day,
        kind: 'streak',
        title: `${run} days in a row`,
        xp: XP.streak,
      })

  const inWeek = (monday: Day) => days.filter((d) => weekStart(d.day) === monday)
  for (const monday of new Set(active.map(weekStart)))
    for (const quest of QUESTS) {
      const { on } = questIn(inWeek(monday), runAt, quest)
      if (on)
        wins.push({
          id: `quest-${quest.id}-${monday}`,
          day: on,
          kind: 'quest',
          title: quest.title,
          xp: quest.xp,
        })
    }

  const sites = accounts.length
  const sitesDone = sites >= SITES.target
  const reached = new Map<number, Day>()
  let xp = sitesDone ? SITES.xp : 0
  let level = levelFor(xp).level
  for (const day of days) {
    xp += dayXp(day)
    for (const win of wins) if (win.day === day.day) xp += win.xp
    for (const mark of [100, 500, 1000])
      if (xp >= mark && !reached.has(mark)) reached.set(mark, day.day)
    const now = levelFor(xp)
    if (now.level > level) {
      level = now.level
      const id = `level-${level}`
      wins.push({ id, day: day.day, kind: 'level', title: `Level ${level}: ${now.rank}`, xp: 0 })
    }
  }

  const best = streakOf(active, today).best
  const firstRun = (length: number) => runs.find((r) => r.run >= length)?.day ?? null
  const stats = (platform: Account['platform']) =>
    accounts.find((a) => a.platform === platform)?.stats
  const leetcode = stats('LEETCODE')?.solvedCount ?? 0
  const rating = stats('CODEFORCES')?.rating ?? 0
  const sweep = days.find((d) => d.done === d.total)?.day ?? null

  const badges: Goal[] = (
    [
      ['first', 'First hit', 'Finish one task.', active.length, 1, active[0] ?? null],
      ['sweep', 'Clean sweep', 'Finish every task of a day.', sweep ? 1 : 0, 1, sweep],
      ['run-3', 'Three-day spark', 'Practise 3 days in a row.', best, 3, firstRun(3)],
      ['run-7', 'One-week rhythm', 'Practise 7 days in a row.', best, 7, firstRun(7)],
      ['xp-100', '100 club', 'Earn 100 points.', xp, 100, reached.get(100) ?? null],
      ['xp-500', 'Momentum', 'Earn 500 points.', xp, 500, reached.get(500) ?? null],
      ['xp-1000', 'Red hot', 'Earn 1,000 points.', xp, 1000, reached.get(1000) ?? null],
      ['lc-10', 'Problem solver', 'Solve 10 problems on LeetCode.', leetcode, 10, null],
      ['lc-50', 'Fifty strong', 'Solve 50 problems on LeetCode.', leetcode, 50, null],
      ['cf-rated', 'Rated', 'Get any rating on Codeforces.', rating ? 1 : 0, 1, null],
      ['cf-pupil', 'Pupil', 'Reach a rating of 1200 on Codeforces.', rating, 1200, null],
      [
        'gh-streak',
        'Green squares',
        'Contribute on GitHub today or yesterday.',
        stats('GITHUB')?.streak ? 1 : 0,
        1,
        null,
      ],
      ['sites', 'All connected', 'Connect all three coding sites.', sites, 3, null],
    ] as const
  ).map(([id, title, how, value, target, on]) => ({
    id,
    title,
    how,
    value: Math.min(value, target),
    target,
    done: value >= target,
    on,
  }))
  for (const { id, title, on } of badges)
    if (on) wins.push({ id: `badge-${id}`, day: on, kind: 'badge', title, xp: 0 })

  const monday = weekStart(today)
  const thisWeek = inWeek(monday)
  const quests: (Goal & { xp: number })[] = [
    ...QUESTS.map((quest) => {
      const { value, on } = questIn(thisWeek, runAt, quest)
      return { ...quest, value: Math.min(value, quest.target), done: on !== null, on }
    }),
    { ...SITES, value: Math.min(sites, SITES.target), done: sitesDone, on: null },
  ]

  const now = days.find((d) => d.day === today)
  return {
    day: today,
    xp,
    xpToday:
      (now ? dayXp(now) : 0) +
      wins.filter((w) => w.day === today).reduce((sum, w) => sum + w.xp, 0),
    ...levelFor(xp),
    quests,
    weekEnds: addDays(monday, 6),
    badges,
    /** Newest first. */
    wins: wins.sort((a, b) => b.day.localeCompare(a.day)).slice(0, 20),
  }
}
