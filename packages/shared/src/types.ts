import type { Day } from './days'

export const PLATFORMS = ['LEETCODE', 'CODEFORCES', 'GITHUB'] as const
export type Platform = (typeof PLATFORMS)[number]

export const PLATFORM_NAMES: Record<Platform, string> = {
  LEETCODE: 'LeetCode',
  CODEFORCES: 'Codeforces',
  GITHUB: 'GitHub',
}

/** The database knows one more type, from before the study plan. It is shown like CUSTOM. */
export type TaskType =
  | 'LEETCODE_DAILY'
  | 'CODEFORCES_PRACTICE'
  | 'GITHUB_CONTRIBUTION'
  | 'REVISION'
  | 'INTERVIEW_QUESTION'
  | 'CUSTOM'
export type TaskStatus = 'PENDING' | 'COMPLETED' | 'SKIPPED'

export interface Plan {
  timezone: string
  interviewOn: Day | null
  /** Null until the person has answered the two questions at the start. */
  startRound: number | null
  displayName: string | null
  /** What this person is working towards. */
  bio: string | null
}

export interface Profile extends Plan {
  id: string
  email: string | null
  /** Where this is saved: an account, the sample, or only this browser. */
  kind: 'account' | 'sample' | 'browser'
}

export interface PlatformStats {
  handle: string
  solvedCount: number | null
  rating: number | null
  maxRating: number | null
  rank: string | null
  streak: number | null
  details: {
    easy?: number
    medium?: number
    hard?: number
    /** Problems solved lately, newest first. */
    recent?: string[]
    /** Codeforces problems accepted lately. */
    accepted?: { at: string; rating: number | null }[]
    /** The last day GitHub counted a contribution, as YYYY-MM-DD. */
    lastDay?: string
    /** The rating after each contest, oldest first. */
    history?: number[]
    /** GitHub contributions in the last year. */
    year?: number
    /** One digit from 0 to 4 for each of those days, oldest first. */
    calendar?: string
    followers?: number
    stars?: number
    languages?: string[]
  }
  capturedAt: string
}

export interface Account {
  platform: Platform
  handle: string
  stats: PlatformStats | null
}

export interface Task {
  id: string
  type: TaskType
  title: string
  url: string | null
  status: TaskStatus
}

export interface DayCount {
  day: Day
  done: number
  /** How many of the finished tasks were problems from the plan. */
  problems: number
  total: number
}

export interface Card {
  id: string
  title: string
  topic: string
  difficulty: string
  notes: string | null
  solutionUrl: string | null
  nextReviewAt: string
  intervalDays: number
  reviewCount: number
}

export interface Solved {
  slug: string
  /** False if help was needed, or if the card was forgotten since. */
  confident: boolean
}

/** Everything one person has saved. Postgres and the browser each implement it once. */
export interface Store {
  profile(): Promise<Profile | null>
  savePlan(plan: Partial<Plan>): Promise<void>
  deleteEverything(): Promise<void>

  accounts(): Promise<Account[]>
  saveAccount(platform: Platform, stats: PlatformStats): Promise<void>
  removeAccount(platform: Platform): Promise<void>

  tasks(day: Day): Promise<Task[]>
  /** Tasks whose id already exists are left alone. */
  addTasks(day: Day, tasks: Task[]): Promise<void>
  moveTask(id: string, to: TaskStatus): Promise<void>
  /** Only changes a task that is not finished. */
  replaceTask(id: string, title: string, url: string): Promise<void>
  removeTask(id: string): Promise<void>
  days(): Promise<DayCount[]>

  solved(): Promise<Solved[]>
  saveSolved(solved: Solved[]): Promise<void>
  removeSolved(slug: string): Promise<void>

  cards(): Promise<Card[]>
  /** A card whose id already exists is left alone. */
  addCard(card: Card): Promise<void>
  /** Changes nothing if the card was reviewed or removed meanwhile. */
  reviewCard(before: Card, after: Card): Promise<void>
  removeCard(id: string): Promise<void>
}

/** Gets public numbers from a coding site. Throws a ForgeError if it cannot. */
export type Lookup = (platform: Platform, handle: string) => Promise<PlatformStats>

export class ForgeError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}
