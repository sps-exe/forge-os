import { describe, expect, it } from 'vitest'
import { addDays, chainOf } from './days'
import { goalsOf, levelFor } from './goals'
import { stats } from './store-cases'
import type { Account, DayCount } from './types'

const MONDAY = '2026-12-21'
const day = (offset: number, problems = 0, others = 1, open = 0): DayCount => ({
  day: addDays(MONDAY, offset),
  done: problems + others,
  problems,
  total: problems + others + open,
})
const site = (platform: Account['platform']): Account => ({
  platform,
  handle: 'asha',
  stats: stats('asha'),
})

describe('levels', () => {
  it('starts at 1 and takes longer each time', () => {
    expect([0, 99, 100, 399, 400, 900].map((xp) => levelFor(xp).level)).toEqual([1, 1, 2, 2, 3, 4])
    expect(levelFor(150)).toMatchObject({ have: 50, need: 300 })
  })
})

describe('goals', () => {
  it('starts with nothing, and never invents progress', () => {
    const { xp, quests, badges, wins } = goalsOf([], [], MONDAY)
    expect(xp).toBe(0)
    expect(quests.every((q) => !q.done && q.value === 0)).toBe(true)
    expect(badges.every((b) => !b.done)).toBe(true)
    expect(wins).toEqual([])
  })

  it('gives 25 for a problem and 10 for any other task, once', () => {
    expect(goalsOf([day(0, 1, 2, 1)], [], MONDAY)).toMatchObject({ xp: 45, xpToday: 45 })
  })

  it('adds a streak bonus and a weekly bonus on the third day', () => {
    const result = goalsOf([day(0), day(1), day(2)], [], addDays(MONDAY, 2))
    // 3 tasks, 3 days in a row, and the weekly goal for it.
    expect(result.xp).toBe(30 + 100 + 120)
    expect(result.quests.find((q) => q.id === 'streak')).toMatchObject({ done: true, value: 3 })
    expect(result.wins.map((w) => w.kind)).toContain('streak')
  })

  it('starts the weekly goals again on Monday, and keeps the points of last week', () => {
    const week = [0, 1, 2, 3].map((n) => day(n, 0, 3))
    const before = goalsOf(week, [], addDays(MONDAY, 6))
    const after = goalsOf(week, [], addDays(MONDAY, 7))
    expect(before.quests.find((q) => q.id === 'tasks')).toMatchObject({ done: true, value: 10 })
    expect(after.quests.find((q) => q.id === 'tasks')).toMatchObject({ done: false, value: 0 })
    expect(after.xp).toBe(before.xp)
  })

  it('does not let a long streak win the weekly goal on Monday', () => {
    const { quests } = goalsOf(
      [-3, -2, -1, 0].map((n) => day(n)),
      [],
      MONDAY,
    )
    expect(quests.find((q) => q.id === 'streak')).toMatchObject({ value: 1, done: false })
  })

  it('counts a clean sweep only when nothing was left open or skipped', () => {
    const sweep = (days: DayCount[]) =>
      goalsOf(days, [], MONDAY).badges.find((b) => b.id === 'sweep')
    expect(sweep([day(0, 1, 1, 1)])?.done).toBe(false)
    expect(sweep([day(0, 1, 1)])).toMatchObject({ done: true, on: MONDAY })
  })

  it('reads the site badges from the real numbers', () => {
    const { badges, quests } = goalsOf([], [site('LEETCODE'), site('GITHUB')], MONDAY)
    const done = badges.filter((b) => b.done).map((b) => b.id)
    expect(done).toEqual(['lc-10'])
    expect(quests.find((q) => q.id === 'sites')?.done).toBe(true)
  })
})

describe('chain', () => {
  it('shows practice, a forgiven day, a gap and today', () => {
    const active = [0, 1, 3, 6].map((n) => addDays(MONDAY, n))
    expect(chainOf(active, addDays(MONDAY, 7), 9).map((l) => l.state)).toEqual([
      'before',
      'link',
      'link',
      'rest',
      'link',
      'gap',
      'gap',
      'link',
      'today',
    ])
  })
})
