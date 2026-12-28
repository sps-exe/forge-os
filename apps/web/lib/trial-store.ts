import {
  addDays,
  dayIn,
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

/** Sample numbers stay sample numbers. Any other username is looked up for real. */
export const trialLookup =
  (real: Lookup): Lookup =>
  async (platform, handle) =>
    handle === SAMPLE_HANDLE ? sampleLeetCode() : real(platform, handle)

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
  state.accounts = [{ platform: 'LEETCODE', handle: SAMPLE_HANDLE, stats: sampleLeetCode() }]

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

/** The sample is a story that ends yesterday. A day later it would only show missed days. */
export const isOldSample = ({ profile, tasks }: MemoryState, now: Date) =>
  profile.kind === 'sample' &&
  tasks[0]?.day !== addDays(dayIn(profile.timezone, now), -HISTORY.length)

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
    const state = saved && JSON.parse(saved)
    if (state?.profile && Array.isArray(state.tasks)) inMemory = state
  } catch {
    // Unreadable data is replaced with a new sample below.
  }
  if (!inMemory || isOldSample(inMemory, new Date())) showSample()
  return inMemory!
}

export const showSample = () => save(sampleState(new Date(), timezone()))
export const startEmpty = () => save(emptyState(timezone()))

export const trialStore = memoryStore(load, save, startEmpty)
