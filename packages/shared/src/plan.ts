import { addDays, daysBetween, type Day } from './days'
import { PROBLEMS, type Problem } from './problems'

/** Days until the next review. Forgetting a card sends it back to the first step. */
export const REVIEW_STEPS = [1, 3, 7, 14, 30]

/** A problem solved without help can wait a little longer for its first review. */
export const firstInterval = (confident: boolean) => (confident ? 3 : 1)

export const nextInterval = (current: number, remembered: boolean) =>
  remembered ? (REVIEW_STEPS.find((step) => step > current) ?? 30) : 1

/** 1 right after a review, 0 on the day the card comes back. Shown as the colour of cooling iron. */
export const heatOf = (daysLeft: number, intervalDays: number) =>
  Math.min(1, Math.max(0, daysLeft / Math.max(1, intervalDays)))

export const MOST_A_DAY = 3

export interface Pace {
  /** Problems still to solve in the rounds this person chose. */
  left: number
  /** The same number when today began, so that solving one does not change today's plan. */
  atStart: number
  perDay: number
  /** Days until the interview, 0 on the day itself, or null without a date or after it. */
  daysLeft: number | null
  /** How many of the problems left fit before the interview. */
  fits: number
  finishOn: Day
}

export function paceOf(left: number, interviewOn: Day | null, today: Day, doneToday = 0): Pace {
  const daysLeft = interviewOn && interviewOn >= today ? daysBetween(today, interviewOn) : null
  const atStart = left + doneToday
  const perDay = daysLeft ? Math.min(MOST_A_DAY, Math.max(1, Math.ceil(atStart / daysLeft))) : 1
  const stillToday = Math.max(0, perDay - doneToday)
  return {
    left,
    atStart,
    // The day of the interview is for rest and cards.
    perDay: daysLeft === 0 ? 0 : perDay,
    daysLeft,
    fits: daysLeft === null ? left : Math.min(left, stillToday + (daysLeft - 1) * perDay),
    finishOn: addDays(today, Math.ceil(Math.max(0, left - stillToday) / perDay)),
  }
}

/** Round by round, so every topic is met early and again later with harder problems. */
export function problemsLeft(solved: Set<string>, startRound: number): Problem[] {
  return [1, 2, 3]
    .filter((round) => round >= startRound)
    .flatMap((round) => {
      const list = PROBLEMS.filter((p) => p.round === round)
      // First problem of every topic, then the second one.
      return [...list.filter((_, i) => i % 2 === 0), ...list.filter((_, i) => i % 2 === 1)]
    })
    .filter((p) => !solved.has(p.slug))
}

const placeInTopic = (problem: Problem) =>
  PROBLEMS.filter((p) => p.topic === problem.topic).indexOf(problem)

/** Why this problem is next: its place in the line that problemsLeft works through. */
export function reasonFor(problem: Problem, solved: Set<string>) {
  const place = placeInTopic(problem)
  return {
    round: problem.round,
    turn: (place % 2) + 1,
    number: place + 1,
    line: PROBLEMS.filter((p) => p.round === problem.round && placeInTopic(p) === place).map(
      (p) => ({
        topic: p.topic,
        state: p === problem ? 'this' : solved.has(p.slug) ? 'solved' : 'waiting',
      }),
    ),
  }
}

const QUESTIONS = [
  'Tell me about yourself in one minute.',
  'Tell me about a project you are proud of.',
  'What was the hardest bug you ever fixed?',
  'Tell me about a time you disagreed with a teammate.',
  'What is the difference between an array and a linked list?',
  'Tell me about a time you failed. What did you change?',
  'How does a hash map work, and when is it slow?',
  'Why do you want to work here?',
  'What happens when you type an address in a browser and press Enter?',
  'Tell me about a time you had to learn something quickly.',
  'What is the difference between a process and a thread?',
  'How do you decide what to do first when you have too much work?',
  'What is a database index, and what does it cost?',
  'Tell me about a time you helped someone in your team.',
  'What is the difference between a stack and a queue?',
  'Describe a decision you made without all the facts.',
  'How would you find out why a website is slow?',
  'Tell me about feedback that was hard to hear.',
  'What is a deadlock, and how can you avoid one?',
  'What would you do differently in your last project?',
]

export const questionFor = (day: Day) =>
  QUESTIONS[Math.abs(daysBetween('2026-01-01', day)) % QUESTIONS.length]!
