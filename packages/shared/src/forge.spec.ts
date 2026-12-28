import { describe, expect, it } from 'vitest'
import { Forge } from './forge'
import { memoryStore, type MemoryState } from './memory-store'
import { handle } from './router'
import { stats, storeCases } from './store-cases'

function browserStore() {
  const empty = (): MemoryState => ({
    profile: {
      id: 'me',
      email: null,
      kind: 'browser',
      timezone: 'UTC',
      interviewOn: null,
      startRound: null,
      displayName: null,
      bio: null,
    },
    accounts: [],
    tasks: [],
    solved: [],
    cards: [],
  })
  let saved = JSON.stringify(empty())
  return memoryStore(
    () => JSON.parse(saved),
    (state) => (saved = JSON.stringify(state)),
    () => (saved = JSON.stringify(empty())),
  )
}

describe('saved in the browser', () => storeCases(async () => browserStore()))

describe('what people type', () => {
  const send = (method: string, path: string, body?: unknown) =>
    handle(new Forge(browserStore(), async (_, name) => stats(name)), method, path, body)

  it.each([
    ['POST', 'tasks', { title: '  ' }],
    ['POST', 'tasks', { title: 'x', url: 'javascript:alert(1)' }],
    ['POST', 'cards', { title: 'x', topic: 'y', difficulty: 'Impossible' }],
    ['POST', 'accounts', { platform: 'GITHUB', handle: '../../etc' }],
    ['POST', 'accounts', { platform: 'MYSPACE', handle: 'me' }],
    ['POST', 'accounts', { platform: 'GITHUB', handle: '..' }],
    ['POST', 'accounts', { platform: 'GITHUB', handle: '.' }],
    ['PATCH', 'me', { timezone: 'Mars/Base' }],
    ['PATCH', 'me', { interviewOn: '2026-02-30' }],
    ['PATCH', 'me', { interviewOn: '2001-01-01' }],
    ['PATCH', 'tasks', undefined],
  ])('refuses %s %s %j', async (method, path, body) => {
    await expect(send(method, path, body)).rejects.toMatchObject({ status: 400 })
  })

  it('says what is wrong in plain words', async () => {
    await expect(send('POST', 'tasks', { title: 'x'.repeat(121) })).rejects.toThrow('at most 120')
    await expect(send('POST', 'tasks', { title: 5 })).rejects.toThrow('check what you typed')
  })

  it('answers unknown addresses with 404', async () => {
    await expect(send('GET', 'secrets')).rejects.toMatchObject({ status: 404 })
  })

  it('does not show dangerous links that were saved long ago', async () => {
    const store = browserStore()
    await store.savePlan({ startRound: 1 })
    await store.addTasks(new Date().toISOString().slice(0, 10), [
      { id: '1', type: 'CUSTOM', title: 'old', url: 'javascript:alert(1)', status: 'PENDING' },
    ])
    const today = await new Forge(store, async () => stats('x')).tasks()
    expect(today.ready && today.tasks.find((t) => t.id === '1')?.url).toBeNull()
  })
})
