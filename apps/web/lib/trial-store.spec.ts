import { describe, expect, it } from 'vitest'
import { Forge, memoryStore } from '@forge/shared'
import { sampleState, SAMPLE_HANDLE, trialLookup } from './trial-store'

describe('sample data', () => {
  const now = new Date('2026-12-23T10:00:00Z')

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
