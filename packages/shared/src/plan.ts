import { addDays, daysBetween, type Day } from './days'
import { PROBLEMS, type Problem } from './problems'

/** Days until the next review. Forgetting a card sends it back to the first step. */
export const REVIEW_STEPS = [1, 3, 7, 14, 30]

export const nextInterval = (current: number, remembered: boolean) =>
  remembered ? (REVIEW_STEPS.find((step) => step > current) ?? 30) : 1

export const MOST_A_DAY = 3

export interface Pace {
  /** Problems still to solve in the rounds this person chose. */
  left: number
  perDay: number
  /** Days until the interview, or null without a date in the future. */
  daysLeft: number | null
  /** How many of the problems left fit before the interview. */
  fits: number
  finishOn: Day
}

export function paceOf(left: number, interviewOn: Day | null, today: Day): Pace {
  const daysLeft = interviewOn && interviewOn > today ? daysBetween(today, interviewOn) : null
  const perDay = daysLeft ? Math.min(MOST_A_DAY, Math.max(1, Math.ceil(left / daysLeft))) : 1
  return {
    left,
    perDay,
    daysLeft,
    fits: daysLeft ? Math.min(left, daysLeft * perDay) : left,
    finishOn: addDays(today, Math.max(0, Math.ceil(left / perDay) - 1)),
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
