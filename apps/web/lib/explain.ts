import { addDays, XP, type Day } from '@forge/shared'
import type { Told } from '@/components/note'
import { dateOf, plural } from './format'

/** The words shown after each action on the Today page. The numbers come from the engine's rules. */
export const explain = {
  solved: (title: string, confident: boolean, day: Day, wait: number, hadCard: boolean): Told => ({
    what: `${title} is done: +${XP.problem} points. ${
      hadCard
        ? 'It already had a card, so that one stays as it is.'
        : `It is now a card, and comes back on ${dateOf(addDays(day, wait))}.`
    }`,
    why: confident
      ? 'You solved it yourself, so it is fresh in your mind. The first look back can wait 3 days.'
      : 'You needed help, so it fades faster. The first look back is tomorrow already.',
    without:
      'Most people lose a new trick within days. You would solve it today, and be stuck on it again in the interview.',
  }),
  done: (type: string): Told =>
    type === 'INTERVIEW_QUESTION'
      ? {
          what: `Question answered: +${XP.task} points. Tomorrow brings a different one.`,
          why: 'Interviews are spoken. Saying an answer out loud shows you where you get stuck.',
          without: 'You would solve the code, and then go quiet at "tell me about yourself".',
        }
      : type === 'CODEFORCES_PRACTICE' || type === 'GITHUB_CONTRIBUTION'
        ? {
            what: `Ticked by hand: +${XP.task} points. It counts for your chain.`,
            why: 'The site can be slow or unreachable, so your word is enough.',
            without: 'A day you really practised could look empty.',
          }
        : {
            what: `Your own task is done: +${XP.task} points.`,
            why: 'It counts for your chain like every other task, because it is practice too.',
            without: 'Practice outside the plan would be forgotten, and the day would look empty.',
          },
  skipped: (title: string): Told => ({
    what: `"${title}" is skipped for today. No points, and nothing is lost.`,
    why: 'A skipped problem stays first in line, so the plan offers it again tomorrow.',
    without: 'With no skip button, one bad task could make you close the page for the whole day.',
  }),
  undone: (title: string): Told => ({
    what: `"${title}" is open again. Its points, and the card it made, are gone too.`,
    why: 'Points are counted from finished tasks each time, so they always match what you did.',
    without: 'Pressing done and undo again and again would give free points.',
  }),
  known: (title: string): Told => ({
    what: `${title} counts as solved. The next problem of your plan took its place.`,
    why: 'Time is short. It is better spent on something you cannot do yet. It gives no points.',
    without: 'You would solve easy things again and run out of days for the hard ones.',
  }),
  unknown: (title: string): Told => ({
    what: `${title} is back in your plan.`,
    why: 'It is no longer marked as solved, so the plan needs you to do it once.',
    without: 'One wrong tap would hide a problem from you for good.',
  }),
  added: (title: string): Told => ({
    what: `"${title}" is on today's list. Today's link now has one more part to bend.`,
    why: 'Your own tasks count just like the ones from the plan.',
    without: 'You would keep a second list somewhere else, and forget to look at it.',
  }),
  another: (left: number): Told => ({
    what: 'One more problem is on the anvil.',
    why: `It is the next in line. Doing it today leaves ${plural(Math.max(0, left - 1), 'problem')} for later.`,
    without: 'You would pick something at random, often a topic you are already good at.',
  }),
}
