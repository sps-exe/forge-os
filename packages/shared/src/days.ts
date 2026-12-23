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

/**
 * Counts days with practice. One missed day is forgiven as a rest day, but not again within a week.
 * An empty today never ends the streak, because the day is not over yet.
 */
export function streakOf(active: Day[], today: Day): Streak {
  let run = 0
  let best = 0
  let previous: Day | null = null
  let rest: Day | null = null

  const canRest = (day: Day): boolean => !rest || daysBetween(rest, day) >= 7

  for (const day of [...new Set(active)].filter((d) => d <= today).sort()) {
    const missed: Day = addDays(day, -1)
    if (previous && addDays(previous, 1) === day) run += 1
    else if (previous && addDays(previous, 2) === day && canRest(missed)) {
      run += 1
      rest = missed
    } else {
      run = 1
      rest = null
    }
    best = Math.max(best, run)
    previous = day
  }

  const gap = previous ? daysBetween(previous, today) : Infinity
  const atRisk = gap === 2 && canRest(addDays(today, -1))
  return { current: gap <= 1 || atRisk ? run : 0, best, atRisk }
}
