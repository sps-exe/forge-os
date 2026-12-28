/** A calendar day such as 2026-12-23, so that streaks never depend on clock times. */
export type Day = string

export function dayIn(timezone: string, at: Date): Day {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(at)
}

const utc = (day: Day) => new Date(`${day}T00:00:00Z`)

export function addDays(day: Day, count: number): Day {
  const date = utc(day)
  date.setUTCDate(date.getUTCDate() + count)
  return date.toISOString().slice(0, 10)
}

export const daysBetween = (from: Day, to: Day) => (utc(to).getTime() - utc(from).getTime()) / 864e5

/** The Monday of that week. */
export const weekStart = (day: Day): Day => addDays(day, -((utc(day).getUTCDay() + 6) % 7))

export function isTimezone(name: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: name })
    return true
  } catch {
    return false
  }
}

export const isDay = (text: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) &&
  !Number.isNaN(utc(text).getTime()) &&
  addDays(text, 0) === text

export interface Streak {
  current: number
  best: number
  /** Yesterday was the rest day, so the streak ends unless something is done today. */
  atRisk: boolean
}

/** How long the streak was on each day with practice, and which missed days were forgiven. */
export function runsOf(active: Day[], today: Day) {
  const runs: { day: Day; run: number }[] = []
  const rests: Day[] = []
  let rest: Day | null = null

  const canRest = (day: Day): boolean => !rest || daysBetween(rest, day) >= 7

  for (const day of [...new Set(active)].filter((d) => d <= today).sort()) {
    const last = runs.at(-1)
    const missed: Day = addDays(day, -1)
    let run = 1
    if (last && addDays(last.day, 1) === day) run = last.run + 1
    else if (last && addDays(last.day, 2) === day && canRest(missed)) {
      run = last.run + 1
      rest = missed
      rests.push(missed)
    } else rest = null
    runs.push({ day, run })
  }

  const last = runs.at(-1)
  const atRisk = Boolean(last && daysBetween(last.day, today) === 2 && canRest(addDays(today, -1)))
  if (atRisk) rests.push(addDays(today, -1))
  return { runs, rests, atRisk }
}

/**
 * Counts days with practice. One missed day is forgiven as a rest day, but not again within a week.
 * An empty today never ends the streak, because the day is not over yet.
 */
export function streakOf(active: Day[], today: Day): Streak {
  const { runs, atRisk } = runsOf(active, today)
  const last = runs.at(-1)
  const alive = last && (daysBetween(last.day, today) <= 1 || atRisk)
  return { current: alive ? last.run : 0, best: Math.max(0, ...runs.map((r) => r.run)), atRisk }
}

export type LinkState = 'link' | 'rest' | 'gap' | 'today' | 'before'

/** The last days as links of a chain, oldest first. */
export function chainOf(
  active: Day[],
  today: Day,
  count: number,
): { day: Day; state: LinkState }[] {
  const { runs, rests } = runsOf(active, today)
  const first = runs[0]?.day ?? today
  return Array.from({ length: count }, (_, i) => {
    const day = addDays(today, i - count + 1)
    if (runs.some((r) => r.day === day)) return { day, state: 'link' }
    if (day === today) return { day, state: 'today' }
    if (day < first) return { day, state: 'before' }
    return { day, state: rests.includes(day) ? 'rest' : 'gap' }
  })
}
