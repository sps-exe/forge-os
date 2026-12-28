import { expect, it } from 'vitest'
import { Forge } from './forge'
import { problemUrl } from './problems'
import { handle } from './router'
import type { PlatformStats, Store } from './types'

export const stats = (handle: string, recent: string[] = []): PlatformStats => ({
  handle,
  solvedCount: 10,
  rating: null,
  maxRating: null,
  rank: null,
  streak: null,
  details: { easy: 10, medium: 0, hard: 0, recent },
  capturedAt: new Date(0).toISOString(),
})

/** The same story is played against every store, so /try and accounts cannot drift apart. */
export function storeCases(newStore: () => Promise<Store>) {
  async function start(plan: Record<string, unknown> = {}) {
    const clock = { now: new Date('2026-12-21T09:00:00Z') }
    const site: { answer: () => PlatformStats } = { answer: () => stats('asha') }
    const store = await newStore()
    const forge = new Forge(
      store,
      async () => site.answer(),
      () => clock.now,
    )
    await handle(forge, 'PATCH', 'me', { timezone: 'UTC', startRound: 1, ...plan })
    const today = async () => {
      const result = await forge.tasks()
      if (!result.ready) throw new Error('No plan')
      return result
    }
    const nextDay = (count = 1) => (clock.now = new Date(clock.now.getTime() + count * 864e5))
    const problem = async () =>
      (await today()).tasks.find((t) => t.problem && t.status === 'PENDING')!
    return { forge, store, clock, site, today, nextDay, problem }
  }

  it('asks for a plan first, then gives one named problem and one question', async () => {
    const forge = new Forge(await newStore(), async () => stats('x'))
    expect(await forge.tasks()).toMatchObject({ ready: false })
    const { today } = await start()
    const { tasks, streak } = await today()
    expect(tasks.map((t) => t.type)).toEqual(['LEETCODE_DAILY', 'INTERVIEW_QUESTION'])
    expect(tasks[0]).toMatchObject({ title: 'Two Sum', url: problemUrl('two-sum') })
    expect(streak.current).toBe(0)
  })

  it('gives more problems when the interview is close', async () => {
    const { today } = await start({ interviewOn: '2026-12-31' })
    expect((await today()).tasks.filter((t) => t.problem)).toHaveLength(3)
  })

  it('makes a card from a solved problem and brings it back on the right days', async () => {
    const { forge, problem, today, nextDay } = await start()
    const { id } = await problem()
    await forge.solve(id, false, 'Use a map')
    expect((await forge.cards()).due).toHaveLength(0)

    nextDay()
    expect((await today()).tasks[0]).toMatchObject({ type: 'REVISION', status: 'PENDING' })
    const [card] = (await forge.cards()).due
    expect(card).toMatchObject({ title: 'Two Sum', notes: 'Use a map', intervalDays: 1 })
    await expect(forge.moveTask((await today()).tasks[0]!.id, 'COMPLETED')).rejects.toThrow('still')

    expect(await forge.reviewCard(card!.id, true)).toEqual({ intervalDays: 3 })
    expect((await today()).tasks[0]).toMatchObject({ type: 'REVISION', status: 'COMPLETED' })
    await expect(forge.reviewCard(card!.id, true)).rejects.toThrow('not due')

    nextDay(2)
    expect((await forge.cards()).due).toHaveLength(0)
    nextDay()
    expect(await forge.reviewCard(card!.id, false)).toEqual({ intervalDays: 1 })
    const arrays = (await forge.progress()).topics[0]!
    expect(arrays.problems[0]).toMatchObject({ slug: 'two-sum', state: 'weak' })
  })

  it('brings a card back on the promised day when the clocks change', async () => {
    const { forge, clock, problem } = await start({ timezone: 'Europe/Berlin' })
    // 23:30 on the evening before the day that only has 23 hours.
    clock.now = new Date('2027-03-27T22:30:00Z')
    await forge.solve((await problem()).id, false)
    expect((await forge.cards()).later[0]!.dueDay).toBe('2027-03-28')
  })

  it('keeps the streak over one missed day and ends it after two', async () => {
    const { forge, problem, today, nextDay } = await start()
    await forge.solve((await problem()).id, true)
    expect((await today()).streak.current).toBe(1)
    nextDay(2)
    expect((await today()).streak).toEqual({ current: 1, best: 1, atRisk: true })
    await forge.solve((await problem()).id, true)
    expect((await today()).streak).toMatchObject({ current: 2, atRisk: false })
    nextDay(3)
    expect((await today()).streak).toMatchObject({ current: 0, best: 2 })
  })

  it('takes everything back on undo', async () => {
    const { forge, problem, today } = await start()
    const { id } = await problem()
    await forge.solve(id, true)
    expect(await forge.goals()).toMatchObject({ xp: 25, xpToday: 25, level: 1 })
    await forge.moveTask(id, 'PENDING')
    expect((await forge.goals()).xp).toBe(0)
    expect((await today()).streak.current).toBe(0)
    expect((await forge.cards()).later).toHaveLength(0)
    expect((await problem()).title).toBe('Two Sum')
  })

  it('makes one task list and one card when everything happens twice at once', async () => {
    const { forge, problem, today } = await start()
    await Promise.all([forge.tasks(), forge.tasks(), forge.tasks()])
    expect((await today()).tasks).toHaveLength(2)
    const { id } = await problem()
    await Promise.all([forge.solve(id, true), forge.solve(id, true)])
    expect((await forge.cards()).later).toHaveLength(1)
  })

  it('swaps a problem the person already knows, and never offers it again', async () => {
    const { forge, problem, nextDay } = await start()
    const { id } = await problem()
    await Promise.all([forge.alreadyKnow(id, 'two-sum'), forge.alreadyKnow(id, 'two-sum')])
    expect((await problem()).title).toBe('Valid Palindrome')
    await forge.alreadyKnow(id, 'two-sum')
    expect((await problem()).title).toBe('Valid Palindrome')
    await forge.doNotKnow(id, 'two-sum')
    expect((await problem()).title).toBe('Two Sum')
    await forge.alreadyKnow(id, 'two-sum')
    nextDay()
    expect((await problem()).title).toBe('Valid Palindrome')
    expect((await forge.cards()).later).toHaveLength(0)
  })

  it('adds one more problem at a time', async () => {
    const { forge, problem, today } = await start()
    await forge.solve((await problem()).id, true)
    await forge.anotherProblem()
    await forge.anotherProblem()
    expect((await today()).tasks.filter((t) => t.problem)).toHaveLength(2)
  })

  it('names a problem even if the first version left its own task for today', async () => {
    const { store, today } = await start()
    await store.addTasks('2026-12-21', [
      {
        id: crypto.randomUUID(),
        type: 'LEETCODE_DAILY',
        title: 'Daily Problem Solving',
        url: 'https://leetcode.com/problemset/all/',
        status: 'PENDING',
      },
    ])
    expect((await today()).tasks.map((t) => t.title)).not.toContain('Daily Problem Solving')
    expect((await today()).tasks[0]).toMatchObject({ title: 'Two Sum' })
  })

  it('does not move the finish date when a problem is solved', async () => {
    const { forge, problem, today } = await start({ interviewOn: '2027-01-30' })
    const before = (await today()).pace
    await forge.solve((await problem()).id, true)
    expect((await today()).pace).toMatchObject({
      left: before.left - 1,
      perDay: before.perDay,
      finishOn: before.finishOn,
    })
  })

  it('gives no new problem on the day of the interview', async () => {
    const { today, nextDay } = await start({ interviewOn: '2026-12-22' })
    nextDay()
    const { tasks, pace } = await today()
    expect(pace.daysLeft).toBe(0)
    expect(tasks.filter((t) => t.problem)).toHaveLength(0)
  })

  it('stores text with a null character in it', async () => {
    const { forge, today } = await start()
    await handle(forge, 'POST', 'tasks', { title: 'a\0b' })
    expect((await today()).tasks.at(-1)?.title).toBe('ab')
    await handle(forge, 'DELETE', 'cards', { id: 'x\0' })
  })

  it('keeps the name and the goal of a person', async () => {
    const { forge } = await start()
    await handle(forge, 'PATCH', 'me', { displayName: ' Asha ', bio: 'A first job' })
    expect(await forge.me()).toMatchObject({
      displayName: 'Asha',
      bio: 'A first job',
      startRound: 1,
    })
    await expect(handle(forge, 'PATCH', 'me', { displayName: 'x'.repeat(41) })).rejects.toThrow(
      '40',
    )
  })

  it('refuses tasks from another day', async () => {
    const { forge, problem, nextDay } = await start()
    const { id } = await problem()
    nextDay()
    await expect(forge.solve(id, true)).rejects.toThrow('another day')
    await expect(forge.moveTask(id, 'SKIPPED')).rejects.toThrow('another day')
  })

  it('allows several own tasks a day, up to ten', async () => {
    const { forge, today } = await start()
    for (let i = 0; i < 10; i += 1) await handle(forge, 'POST', 'tasks', { title: `Task ${i}` })
    expect((await today()).tasks.filter((t) => t.type === 'CUSTOM')).toHaveLength(10)
    await expect(handle(forge, 'POST', 'tasks', { title: 'Too many' })).rejects.toThrow('up to 10')
  })

  it('notices problems solved on LeetCode', async () => {
    const { forge, site, today } = await start()
    await today()
    site.answer = () => stats('asha', ['two-sum', 'subsets', 'not-in-the-plan'])
    await handle(forge, 'POST', 'accounts', { platform: 'LEETCODE', handle: 'asha' })
    expect((await today()).tasks[0]).toMatchObject({ title: 'Two Sum', seenOnLeetCode: true })
    const solved = (await forge.progress()).topics.flatMap((t) => t.problems)
    expect(solved.filter((p) => p.state !== 'new').map((p) => p.slug)).toEqual(['subsets'])
  })

  it('shows the last numbers when a site is down, and says that they are old', async () => {
    const { forge, site } = await start()
    await forge.connect('CODEFORCES', 'asha')
    site.answer = () => {
      throw new Error('down')
    }
    expect(await forge.stats('CODEFORCES')).toMatchObject({ solvedCount: 10, old: true })
    await forge.disconnect('CODEFORCES')
    await expect(forge.stats('CODEFORCES')).rejects.toThrow('not connected')
  })

  it('forgets everything when asked', async () => {
    const { forge, store, problem } = await start()
    await forge.solve((await problem()).id, true)
    await forge.deleteEverything()
    expect(await store.cards()).toEqual([])
    expect(await store.solved()).toEqual([])
    expect(await store.days()).toEqual([])
  })

  it('keeps an own task your own, even with the link of a plan problem', async () => {
    const { forge, today } = await start()
    await handle(forge, 'POST', 'tasks', { title: 'Redo it', url: problemUrl('two-sum') })
    const own = (await today()).tasks.find((t) => t.type === 'CUSTOM')!
    expect(own.problem).toBeNull()
    await forge.moveTask(own.id, 'COMPLETED')
    expect((await forge.goals()).xp).toBe(10)
  })

  it('changes the problem of today when the level changes', async () => {
    const { forge, problem } = await start()
    expect((await problem()).problem!.round).toBe(1)
    await handle(forge, 'PATCH', 'me', { startRound: 3 })
    expect((await problem()).problem!.round).toBe(3)
    await handle(forge, 'PATCH', 'me', { startRound: 1 })
    expect((await problem()).title).toBe('Two Sum')
  })

  it('takes back the extra problems when the interview date goes', async () => {
    const { forge, today } = await start({ interviewOn: '2026-12-31' })
    expect((await today()).tasks.filter((t) => t.problem)).toHaveLength(3)
    await handle(forge, 'PATCH', 'me', { interviewOn: null })
    expect((await today()).tasks.filter((t) => t.problem)).toHaveLength(1)
  })

  it('keeps the date and adds no problem on the day of the interview', async () => {
    const { forge, nextDay, today } = await start({ interviewOn: '2026-12-22' })
    nextDay()
    await handle(forge, 'PATCH', 'me', { interviewOn: '2026-12-22', startRound: 2 })
    await expect(forge.anotherProblem()).rejects.toThrow('interview')
    expect((await today()).tasks.filter((t) => t.problem)).toHaveLength(0)
    await expect(handle(forge, 'PATCH', 'me', { interviewOn: '2026-12-21' })).rejects.toThrow(
      'after today',
    )
  })

  it('does not claim to bring back a problem when the next one is already finished', async () => {
    const { forge, problem } = await start()
    const { id } = await problem()
    await forge.alreadyKnow(id, 'two-sum')
    await forge.solve(id, true)
    await expect(forge.doNotKnow(id, 'two-sum')).rejects.toThrow('already finished')
  })

  it('keeps finished work when the time zone moves west', async () => {
    const { forge, clock, problem, today } = await start({ timezone: 'Asia/Kolkata' })
    clock.now = new Date('2026-12-21T23:00:00Z')
    await forge.solve((await problem()).id, true)
    await handle(forge, 'PATCH', 'me', { timezone: 'America/New_York' })
    expect((await today()).streak.current).toBe(1)
    expect((await forge.goals()).xp).toBe(25)
  })

  it('holds the limit of own tasks when many arrive at once', async () => {
    const { forge, today } = await start()
    await today()
    const sent = await Promise.allSettled(
      Array.from({ length: 30 }, (_, i) => handle(forge, 'POST', 'tasks', { title: `${i}` })),
    )
    const saved = (await today()).tasks.filter((t) => t.type === 'CUSTOM').length
    expect(saved).toBeLessThanOrEqual(10)
    expect(saved).toBe(sent.filter((r) => r.status === 'fulfilled').length)
  })

  it('lists what was done on earlier days, newest first', async () => {
    const { forge, problem, nextDay } = await start()
    await forge.solve((await problem()).id, true)
    nextDay()
    await problem()
    nextDay()
    await problem()
    const { history } = await forge.progress()
    expect(history.map((d) => d.day)).toEqual(['2026-12-22', '2026-12-21'])
    expect(history[1]).toMatchObject({ done: 1, total: 2 })
    expect(history[1]!.tasks[0]).toMatchObject({ title: 'Two Sum', status: 'COMPLETED' })
  })
}
