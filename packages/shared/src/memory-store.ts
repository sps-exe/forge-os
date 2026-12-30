import type { Day } from './days'
import type { Account, Card, DayCount, Profile, Solved, Store, Task } from './types'

export interface MemoryState {
  profile: Profile
  accounts: Account[]
  tasks: (Task & { day: Day })[]
  solved: Solved[]
  cards: Card[]
  /** Set once a visitor changes the sample, so that it is not replaced under them. */
  touched?: boolean
}

/** Keeps everything in one object. `load` and `save` decide where that object lives. */
export function memoryStore(
  load: () => MemoryState,
  save: (state: MemoryState) => void,
  reset: () => void,
): Store {
  async function change(edit: (state: MemoryState) => void) {
    const state = load()
    edit(state)
    save(state)
  }

  return {
    profile: async () => load().profile,
    savePlan: (plan) => change((s) => Object.assign(s.profile, plan)),
    deleteEverything: async () => reset(),

    accounts: async () => load().accounts,
    saveAccount: (platform, stats) =>
      change((s) => {
        s.accounts = s.accounts.filter((a) => a.platform !== platform)
        s.accounts.push({ platform, handle: stats.handle, stats })
      }),
    removeAccount: (platform) =>
      change((s) => {
        s.accounts = s.accounts.filter((a) => a.platform !== platform)
      }),

    tasks: async (day) => load().tasks.filter((t) => t.day === day),
    addTasks: (day, tasks) =>
      change((s) => {
        for (const task of tasks)
          if (!s.tasks.some((t) => t.id === task.id)) s.tasks.push({ ...task, day })
      }),
    moveTask: (id, to) =>
      change((s) => {
        const task = s.tasks.find((t) => t.id === id)
        if (task) task.status = to
      }),
    replaceTask: (id, title, url) =>
      change((s) => {
        const task = s.tasks.find((t) => t.id === id && t.status !== 'COMPLETED')
        if (task) Object.assign(task, { title, url })
      }),
    removeTask: (id) =>
      change((s) => {
        s.tasks = s.tasks.filter((t) => t.id !== id)
      }),
    days: async () => {
      const days = new Map<Day, DayCount>()
      for (const task of load().tasks) {
        const count = days.get(task.day) ?? { day: task.day, done: 0, problems: 0, total: 0 }
        count.total += 1
        if (task.status === 'COMPLETED') {
          count.done += 1
          if (task.type === 'LEETCODE_DAILY') count.problems += 1
        }
        days.set(task.day, count)
      }
      return [...days.values()]
    },

    solved: async () => load().solved,
    saveSolved: (list) =>
      change((s) => {
        s.solved = [...s.solved.filter((o) => !list.some((n) => n.slug === o.slug)), ...list]
      }),
    removeSolved: (slug) =>
      change((s) => {
        s.solved = s.solved.filter((x) => x.slug !== slug)
      }),

    cards: async () => load().cards,
    addCard: (card) =>
      change((s) => {
        if (!s.cards.some((c) => c.id === card.id)) s.cards.push(card)
      }),
    reviewCard: (before, { intervalDays, reviewCount, nextReviewAt }) =>
      change((s) => {
        const card = s.cards.find((c) => c.id === before.id && c.reviewCount === before.reviewCount)
        if (card) Object.assign(card, { intervalDays, reviewCount, nextReviewAt })
      }),
    removeCard: (id) =>
      change((s) => {
        s.cards = s.cards.filter((c) => c.id !== id)
      }),
  }
}
