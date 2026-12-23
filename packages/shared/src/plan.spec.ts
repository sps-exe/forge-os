import { describe, expect, it } from 'vitest'
import { nextInterval, paceOf, problemsLeft } from './plan'
import { problemAt, PROBLEMS } from './problems'

describe('review steps', () => {
  it('waits longer each time and stops at 30 days', () => {
    expect([1, 3, 7, 14, 30].map((days) => nextInterval(days, true))).toEqual([3, 7, 14, 30, 30])
  })

  it('starts again after a forgotten card', () => {
    expect(nextInterval(30, false)).toBe(1)
  })
})

describe('problems', () => {
  it('has six different problems for each of 12 topics', () => {
    expect(PROBLEMS).toHaveLength(72)
    expect(new Set(PROBLEMS.map((p) => p.slug)).size).toBe(72)
    expect(new Set(PROBLEMS.map((p) => p.topic)).size).toBe(12)
  })

  it('meets every topic once before any topic twice', () => {
    const first = problemsLeft(new Set(), 1).slice(0, 12)
    expect(new Set(first.map((p) => p.topic)).size).toBe(12)
  })

  it('leaves out solved problems and earlier rounds', () => {
    expect(problemsLeft(new Set(['two-sum']), 1)).toHaveLength(71)
    expect(problemsLeft(new Set(), 3).every((p) => p.round === 3)).toBe(true)
  })

  it('only recognises plan problems on LeetCode itself', () => {
    expect(problemAt('https://leetcode.com/problems/two-sum/')?.title).toBe('Two Sum')
    expect(problemAt('https://evil.example/leetcode.com/problems/two-sum/')).toBeUndefined()
    expect(problemAt(null)).toBeUndefined()
  })
})

describe('pace', () => {
  const today = '2026-12-01'

  it('is one a day without a date, or with a date that has passed', () => {
    expect(paceOf(72, null, today)).toMatchObject({ perDay: 1, daysLeft: null, fits: 72 })
    expect(paceOf(72, '2026-11-30', today)).toMatchObject({ perDay: 1, daysLeft: null })
  })

  it('goes up as the interview gets closer, but never above three', () => {
    expect(paceOf(72, '2027-01-10', today).perDay).toBe(2)
    expect(paceOf(72, '2026-12-11', today)).toMatchObject({ perDay: 3, daysLeft: 10, fits: 30 })
  })

  it('says when the plan ends', () => {
    expect(paceOf(4, null, today).finishOn).toBe('2026-12-04')
    expect(paceOf(0, null, today).finishOn).toBe(today)
  })
})
