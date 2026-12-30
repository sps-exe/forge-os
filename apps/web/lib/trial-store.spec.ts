import { describe, expect, it } from 'vitest'
import { Forge, memoryStore } from '@forge/shared'
import { isOldSample, readState, sampleState, SAMPLE_HANDLE, trialLookup } from './trial-store'

describe('sample data', () => {
  const now = new Date('2026-12-23T10:00:00Z')

  it('is replaced on the next day, but a real plan never is', () => {
    const state = sampleState(now, 'Asia/Kolkata')
    const tomorrow = new Date(now.getTime() + 864e5)
    expect(isOldSample(state, now)).toBe(false)
    expect(isOldSample(state, tomorrow)).toBe(true)
    state.profile.kind = 'browser'
    expect(isOldSample(state, tomorrow)).toBe(false)
  })

  it('works in the real app and has something to do on every page', async () => {
    let state = sampleState(now, 'Asia/Kolkata')
    const forge = new Forge(
      memoryStore(
        () => state,
        (next) => (state = next),
        () => {},
      ),
      trialLookup(async () => {
        throw new Error('The sample must not call real sites')
      }),
      () => now,
    )
    const today = await forge.tasks()
    if (!today.ready) throw new Error('No plan')
    expect(today.streak.current).toBeGreaterThan(3)
    expect(today.tasks.map((t) => t.type)).toContain('REVISION')
    expect((await forge.cards()).due.length).toBeGreaterThan(1)
    const problems = (await forge.progress()).topics.flatMap((t) => t.problems)
    expect(new Set(problems.map((p) => p.state))).toEqual(new Set(['strong', 'weak', 'new']))
    expect((await forge.stats('LEETCODE')).handle).toBe(SAMPLE_HANDLE)
  })
})

describe('saved data', () => {
  const now = new Date('2026-12-23T10:00:00Z')

  it('keeps a sample that the visitor has changed', () => {
    const state = { ...sampleState(now, 'Asia/Kolkata'), touched: true }
    state.profile.timezone = 'Pacific/Kiritimati'
    expect(isOldSample(state, new Date(now.getTime() + 2 * 864e5))).toBe(false)
  })

  it('refuses damaged data, so that the app never breaks on it', () => {
    const good = sampleState(now, 'UTC')
    expect(readState(JSON.stringify(good))).toEqual(good)
    const bad = [
      '{oops',
      'null',
      '{"profile":{},"tasks":[]}',
      JSON.stringify({ ...good, cards: undefined }),
      JSON.stringify({ ...good, tasks: [...good.tasks, null] }),
      JSON.stringify({ ...good, profile: { ...good.profile, timezone: 'Mars/Base' } }),
      JSON.stringify({ ...good, cards: [{ ...good.cards[0], nextReviewAt: 'soon' }] }),
    ]
    for (const raw of bad) expect(readState(raw), raw.slice(0, 80)).toBeNull()
  })
})
