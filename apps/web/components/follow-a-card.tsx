'use client'

import { useState } from 'react'
import { heatOf, nextInterval } from '@forge/shared'
import { heatColor } from '@/lib/colors'
import { plural } from '@/lib/format'

interface Visit {
  day: number
  wait: number
  remembered: boolean
}

const START: Visit[] = [{ day: 0, wait: 1, remembered: true }]
/** Two reviews are already played, so that the picture explains itself before the first press. */
const FIRST: Visit[] = [
  ...START,
  { day: 1, wait: 3, remembered: true },
  { day: 4, wait: 7, remembered: true },
]
const SHOWN = 34

/**
 * One card as a row of days. It is hot after each look and cools until it comes back. People play
 * through weeks of reviews in a few presses, with the rule the app really uses.
 */
export function FollowACard() {
  const [visits, setVisits] = useState(FIRST)
  const last = visits.at(-1)!
  const due = last.day + last.wait
  const answer = (remembered: boolean) =>
    setVisits([...visits, { day: due, wait: nextInterval(last.wait, remembered), remembered }])

  const days = visits.flatMap((visit) =>
    Array.from({ length: visit.wait }, (_, i) => ({
      day: visit.day + i,
      look: i === 0,
      heat: heatOf(visit.wait - i, visit.wait),
    })),
  )
  const shown = days.slice(-SHOWN)
  const from = shown[0]!.day
  // The day it comes back takes one place too.
  const empty = Math.max(0, SHOWN - shown.length)

  return (
    <div>
      <div className="flex h-44 items-end gap-[3px] sm:h-56 sm:gap-1.5" aria-hidden>
        {shown.map(({ day, heat, look }) => (
          <span
            key={day}
            className="column relative flex-1 rounded-t-md"
            style={
              {
                '--i': day < last.day ? 0 : day - last.day,
                height: `${18 + heat * 74}%`,
                background: heatColor(heat),
                animationName: day < last.day ? 'none' : undefined,
              } as React.CSSProperties
            }
          >
            {look && <span className="bg-ink absolute inset-x-0 top-0 h-2 rounded-t-md" />}
          </span>
        ))}
        <span
          className="border-ink relative h-[18%] flex-1 rounded-t-md border-[3px] border-b-0 border-dashed"
          style={{ background: heatColor(0) }}
        />
        {Array.from({ length: empty }, (_, i) => (
          <span key={i} className="bg-ink/15 h-[18%] flex-1 rounded-t-md" />
        ))}
      </div>
      <div className="bg-ink h-3 rounded-b-md" aria-hidden />
      <p className="mt-1 flex justify-between font-bold" aria-hidden>
        <span>Day {from}</span>
        <span>Day {from + SHOWN}</span>
      </p>

      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        <div>
          <p className="text-xl font-bold leading-snug" aria-live="polite">
            It is day {due}. The card went cold, so it is back. Do you still remember it?
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button className="button-red" onClick={() => answer(true)}>
              I remember
            </button>
            <button className="button-line" onClick={() => answer(false)}>
              I forgot it
            </button>
            {visits.length > 1 && (
              <button className="link px-1" onClick={() => setVisits(START)}>
                Start over
              </button>
            )}
          </div>
        </div>
        <ol className="space-y-1.5 leading-snug">
          {visits.slice(-4).map((visit) => (
            <li key={visit.day} className="rise">
              <b>Day {visit.day}:</b>{' '}
              {visit.day === 0
                ? 'you solved it with some help'
                : visit.remembered
                  ? 'you remembered it'
                  : 'you forgot it, so it starts again'}
              . Next look in {plural(visit.wait, 'day')}.
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
