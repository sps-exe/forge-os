import { describe, expect, it } from 'vitest'
import { addDays, dayIn, isDay, isTimezone, streakOf, weekStart } from './days'

const back = (today: string, ...ago: number[]) => ago.map((n) => addDays(today, -n))

describe('days', () => {
  it('uses the calendar of the time zone', () => {
    const lateEvening = new Date('2026-12-31T20:00:00Z')
    expect(dayIn('UTC', lateEvening)).toBe('2026-12-31')
    expect(dayIn('Asia/Kolkata', lateEvening)).toBe('2027-01-01')
    expect(dayIn('America/Los_Angeles', new Date('2026-07-01T03:00:00Z'))).toBe('2026-06-30')
  })

  it('crosses months, years and clock changes', () => {
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09')
  })

  it('starts the week on Monday', () => {
    expect(weekStart('2026-12-23')).toBe('2026-12-21')
    expect(weekStart('2026-12-21')).toBe('2026-12-21')
    expect(weekStart('2026-12-27')).toBe('2026-12-21')
  })

  it('refuses days and time zones that do not exist', () => {
    expect(isDay('2026-02-30')).toBe(false)
    expect(isDay('soon')).toBe(false)
    expect(isDay('2026-02-28')).toBe(true)
    expect(isTimezone('Mars/Base')).toBe(false)
  })
})

describe('streak', () => {
  const today = '2026-12-23'
  const streak = (...ago: number[]) => streakOf(back(today, ...ago), today)

  it('is zero for a new person', () => {
    expect(streak()).toEqual({ current: 0, best: 0, atRisk: false })
  })

  it('survives an empty today', () => {
    expect(streak(1, 2, 3).current).toBe(3)
    expect(streak(0, 1, 2, 3).current).toBe(4)
  })

  it('forgives one missed day and says that it is at risk', () => {
    expect(streak(2, 3)).toEqual({ current: 2, best: 2, atRisk: true })
    expect(streak(0, 2, 3)).toEqual({ current: 3, best: 3, atRisk: false })
  })

  it('ends after two missed days', () => {
    expect(streak(3, 4, 5)).toEqual({ current: 0, best: 3, atRisk: false })
  })

  it('forgives only one missed day a week', () => {
    expect(streak(0, 2, 4).current).toBe(1)
    expect(streak(2, 4, 5).current).toBe(0)
    expect(streak(0, 2, 3, 4, 5, 6, 7, 9).current).toBe(8)
  })

  it('ignores repeated and future days', () => {
    expect(streakOf([today, today, addDays(today, 1)], today).current).toBe(1)
  })
})
