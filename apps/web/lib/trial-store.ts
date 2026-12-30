import {
  addDays,
  dayIn,
  isDay,
  isTimezone,
  memoryStore,
  problemsLeft,
  problemUrl,
  questionFor,
  type Lookup,
  type MemoryState,
} from '@forge/shared'

const KEY = 'forge-1'
export const SAMPLE_HANDLE = 'sample'

const sampleLeetCode = () => ({
  handle: SAMPLE_HANDLE,
  solvedCount: 31,
  rating: 1534,
  maxRating: null,
  rank: null,
  streak: null,
  details: { easy: 24, medium: 7, hard: 0, history: [1500, 1478, 1491, 1509, 1502, 1534] },
  capturedAt: new Date().toISOString(),
})

const sampleCodeforces = () => ({
  ...sampleLeetCode(),
  solvedCount: null,
  rating: 1184,
  maxRating: 1243,
  rank: 'newbie',
  details: { history: [800, 912, 1035, 1002, 1108, 1243, 1184], accepted: [] },
})

/** GitHub shows a contribution today, so one task in the sample is already ticked. */
const sampleGitHub = () => {
  const now = new Date()
  return {
    ...sampleLeetCode(),
    solvedCount: null,
    rating: null,
    streak: 6,
    details: {
      year: 412,
      calendar: '0120310244013201102331040122203141',
      lastDay: dayIn(timezone(), now),
    },
  }
}

const SAMPLES = { LEETCODE: sampleLeetCode, CODEFORCES: sampleCodeforces, GITHUB: sampleGitHub }

/** Sample numbers stay sample numbers. Any other username is looked up for real. */
export const trialLookup =
  (real: Lookup): Lookup =>
  async (platform, handle) =>
    handle === SAMPLE_HANDLE ? SAMPLES[platform]() : real(platform, handle)

export const emptyState = (timezone: string): MemoryState => ({
  profile: {
    id: 'browser',
    email: null,
    kind: 'browser',
    timezone,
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

/** What the sample person did on each earlier day, yesterday first: problems solved, or 0 for a day off. */
const HISTORY = [2, 1, 2, 1, 0, 1, 2, 1, 1, 0, 0, 2, 1, 2, 2, 1, 0, 1, 1, 2]
const NEEDED_HELP = [4, 9, 15, 21, 23]

const NOTES: Record<string, string> = {
  subsets:
    'For each number there are two choices: take it or leave it. Undo the choice before trying the other one.',
  'kth-largest-element-in-a-stream':
    'Keep a small heap with only k numbers. The top of the heap is the answer.',
  'find-the-town-judge':
    'Count who trusts whom. The judge is trusted by everyone else and trusts nobody.',
}

export function sampleState(now: Date, timezone: string): MemoryState {
  const today = dayIn(timezone, now)
  const state = emptyState(timezone)
  state.profile = {
    ...state.profile,
    id: 'sample',
    kind: 'sample',
    interviewOn: addDays(today, 45),
    startRound: 1,
  }
  state.accounts = (['LEETCODE', 'CODEFORCES', 'GITHUB'] as const).map((platform) => ({
    platform,
    handle: SAMPLE_HANDLE,
    stats: SAMPLES[platform](),
  }))

  const problems = problemsLeft(new Set(), 1)
  let next = 0
  for (let ago = HISTORY.length; ago >= 1; ago -= 1) {
    const day = addDays(today, -ago)
    const count = HISTORY[ago - 1]!
    for (let i = 0; i < Math.max(1, count); i += 1) {
      const problem = problems[next]!
      const done = i < count
      state.tasks.push({
        id: `sample-${day}-problem-${i + 1}`,
        day,
        type: 'LEETCODE_DAILY',
        title: problem.title,
        url: problemUrl(problem.slug),
        status: done ? 'COMPLETED' : 'PENDING',
      })
      if (!done) continue
      const confident = !NEEDED_HELP.includes(next)
      state.solved.push({ slug: problem.slug, confident })
      const dueIn = next % 7 === 2 || next % 7 === 5 ? (ago > 14 ? 9 : 0) : 2 + ((next * 5) % 21)
      state.cards.push({
        id: `sample-${day}-problem-${i + 1}-card`,
        title: problem.title,
        topic: problem.topic,
        difficulty: problem.level,
        notes: NOTES[problem.slug] ?? null,
        solutionUrl: problemUrl(problem.slug),
        nextReviewAt: new Date(now.getTime() + dueIn * 864e5).toISOString(),
        intervalDays: confident ? 7 : 3,
        reviewCount: ago > 7 ? 2 : 1,
      })
      next += 1
    }
    state.tasks.push({
      id: `sample-${day}-question`,
      day,
      type: 'INTERVIEW_QUESTION',
      title: questionFor(day),
      url: null,
      status: count > 1 ? 'COMPLETED' : 'PENDING',
    })
  }
  return state
}

/**
 * The sample is a story that ends yesterday. A day later it would only show missed days, so it is
 * made again, but never after the visitor has changed something in it.
 */
export const isOldSample = ({ profile, tasks, touched }: MemoryState, now: Date) =>
  profile.kind === 'sample' &&
  !touched &&
  tasks[0]?.day !== addDays(dayIn(profile.timezone, now), -HISTORY.length)

const isText = (...values: unknown[]) => values.every((v) => typeof v === 'string')
const isList = <T>(list: unknown, fits: (item: T) => boolean) =>
  Array.isArray(list) && list.every((item) => item && typeof item === 'object' && fits(item as T))

/** Saved or imported data, or null if the app could not work with it. */
export function readState(raw: string): MemoryState | null {
  try {
    const state = JSON.parse(raw)
    const { kind, timezone, interviewOn, startRound } = state.profile
    const ok =
      (kind === 'sample' || kind === 'browser') &&
      isText(timezone) &&
      isTimezone(timezone) &&
      (interviewOn === null || isDay(interviewOn)) &&
      [null, 1, 2, 3].includes(startRound) &&
      isList<MemoryState['tasks'][number]>(
        state.tasks,
        (t) => isText(t.id, t.title, t.type, t.status) && isDay(t.day),
      ) &&
      isList<MemoryState['solved'][number]>(state.solved, (s) => isText(s.slug)) &&
      isList<MemoryState['cards'][number]>(
        state.cards,
        (c) =>
          isText(c.id, c.title, c.topic, c.difficulty) &&
          !Number.isNaN(Date.parse(c.nextReviewAt)) &&
          c.intervalDays > 0,
      ) &&
      isList<MemoryState['accounts'][number]>(
        state.accounts,
        (a) => isText(a.platform, a.handle) && (a.stats === null || Boolean(a.stats?.details)),
      )
    return ok ? state : null
  } catch {
    return null
  }
}

let inMemory: MemoryState | null = null

const timezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

function save(state: MemoryState) {
  inMemory = state
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Private windows can block storage. The data then lasts until the page is closed.
  }
}

function load(): MemoryState {
  try {
    const saved = localStorage.getItem(KEY)
    const state = saved && readState(saved)
    if (state) inMemory = state
    // Damaged data is set aside, not thrown away, and a new sample takes its place below.
    else if (saved) localStorage.setItem(`${KEY}-damaged`, saved)
  } catch {
    // Storage is blocked.
  }
  if (!inMemory || isOldSample(inMemory, new Date())) showSample()
  return inMemory!
}

export const showSample = () => save(sampleState(new Date(), timezone()))
export const startEmpty = () => save(emptyState(timezone()))

export function touchSample() {
  const state = load()
  if (state.profile.kind === 'sample' && !state.touched) save({ ...state, touched: true })
}

export const isTouched = () => Boolean(load().touched)

export const exportState = () => JSON.stringify(load())

/** False if the file is not a copy of Forge OS data. */
export function importState(raw: string) {
  const state = readState(raw)
  if (state) save(state.profile.kind === 'sample' ? { ...state, touched: true } : state)
  return Boolean(state)
}

export const trialStore = memoryStore(load, save, startEmpty)
