'use client'

import { useState } from 'react'
import { nextInterval } from '@forge/shared'
import { plural } from '@/lib/format'
import { ReviewTrack } from './review-track'

interface Visit {
  day: number
  wait: number
  remembered: boolean
}

const FIRST: Visit[] = [{ day: 0, wait: 1, remembered: true }]

/** Lets people play through weeks of reviews in a few presses, with the rule the app really uses. */
export function FollowACard() {
  const [visits, setVisits] = useState(FIRST)
  const last = visits.at(-1)!
  const before = visits.at(-2) ?? last
  const due = last.day + last.wait
  const answer = (remembered: boolean) =>
    setVisits([...visits, { day: due, wait: nextInterval(last.wait, remembered), remembered }])

  return (
    <section className="mt-14" aria-labelledby="follow">
      <h2 id="follow" className="text-2xl sm:text-3xl">
        See what happens to a card
      </h2>
      <p className="mb-5 mt-2 max-w-2xl">
        You solved a problem on day 0, with some help. Play the days forward: each time you remember
        it, it waits longer. Forget it once, and it goes back to the start.
      </p>
      <div className="bg-ink text-page on-ink grid gap-8 rounded-md p-5 sm:p-8 lg:grid-cols-2">
        <div>
          <ReviewTrack from={before.wait} to={last.wait} />
          <p className="mt-6 text-lg font-bold" aria-live="polite">
            It is day {due}, and the card is back. Do you remember it?
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button className="button-page" onClick={() => answer(true)}>
              I remember
            </button>
            <button className="button-line" onClick={() => answer(false)}>
              I forgot it
            </button>
            {visits.length > 1 && (
              <button className="link px-1" onClick={() => setVisits(FIRST)}>
                Start over
              </button>
            )}
          </div>
        </div>
        <ol className="border-page space-y-2 border-l-4 pl-4 leading-snug">
          {visits.slice(-6).map((visit) => (
            <li key={visit.day}>
              <b>Day {visit.day}:</b>{' '}
              {visit.day === 0
                ? 'you solved it'
                : visit.remembered
                  ? 'you remembered it'
                  : 'you forgot it, so it starts again'}
              . Next look in {plural(visit.wait, 'day')}.
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
