import { Check } from 'lucide-react'
import type { Answer } from '@/lib/api'
import { PaceTrack } from '@/components/pace-track'

type Data = Extract<Answer<'tasks'>, { ready: true }>

const LOOK = {
  solved: 'border-ink bg-ink text-page',
  this: 'border-ink bg-ember font-bold',
  waiting: 'border-ink',
}

/** Shows the rules that made today's plan, with this person's own numbers. */
export function Why({ data, startRound }: { data: Data; startRound: number }) {
  const problems = data.tasks.filter((t) => t.problem && t.reason)
  const next = problems.find((t) => t.status === 'PENDING')
  if (!next?.problem || !next.reason) return null
  const { problem, reason } = next
  const solved = reason.line.filter((l) => l.state === 'solved').length

  return (
    <section className="border-ink border-t-4 pt-8" aria-labelledby="why">
      <h2 id="why" className="text-2xl sm:text-3xl">
        How your plan is made
      </h2>

      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-14">
        <div>
          <h3 className="text-xl">Why {problem.title}?</h3>
          <p className="mt-2 max-w-2xl">
            Your plan takes one problem from each of the 12 topics, then starts over with harder
            ones, so you never go weeks without a topic.{' '}
            {solved
              ? `${solved} of the 12 are done this time around, and `
              : 'A new time around starts now, and '}
            {problem.topic.toLowerCase()} is next. This is problem {reason.number} of 6 there.
          </p>
          <ol className="mt-4 flex flex-wrap gap-2">
            {reason.line.map(({ topic, state }) => (
              <li
                key={topic}
                className={`flex items-center gap-1.5 rounded-md border-2 px-2.5 py-1 leading-snug ${LOOK[state as keyof typeof LOOK]}`}
              >
                {state === 'solved' && (
                  <Check className="size-4" strokeWidth={3} aria-label="Solved:" />
                )}
                {topic}
                {state === 'this' && <span className="sr-only">, next</span>}
              </li>
            ))}
          </ol>
          {startRound > 1 && (
            <p className="mt-3 max-w-2xl">
              The easiest {startRound === 2 ? '24' : '48'} problems are left out, because you said
              that you have practised before.
            </p>
          )}
        </div>
        <div>
          <h3 className="mb-2 text-xl">Why this many a day?</h3>
          <PaceTrack pace={data.pace} today={data.day} />
        </div>
      </div>
    </section>
  )
}
