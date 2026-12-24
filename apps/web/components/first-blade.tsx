'use client'

import { useState } from 'react'
import { Check } from 'lucide-react'
import { Workshop } from './workshop'

/** One real day in the app: what you do, and what it changes. */
const DAY = [
  {
    button: 'Review Two Sum',
    result: 'You still knew it, so this card now waits 7 days instead of 3.',
  },
  {
    button: 'Solve Group Anagrams',
    result: 'You needed help, so it became a card. It comes back tomorrow.',
  },
  {
    button: 'Answer one question',
    result: 'Three tasks done, so the blade is finished and the fire burns for one more day.',
  },
]

export function FirstBlade() {
  const [done, setDone] = useState(0)
  const next = DAY[done]
  return (
    <>
      <Workshop done={done} total={DAY.length} streak={next ? 3 : 4} />
      <div className="bg-ink text-page on-ink">
        <div className="wrap grid gap-x-10 gap-y-4 pb-6 pt-1 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div>
            <p className="font-poster text-xl">Try one day. Each task is one hit on the iron.</p>
            <button
              className="button-page mt-3 min-w-60"
              onClick={() => setDone(next ? done + 1 : 0)}
            >
              {next ? next.button : 'Start the day again'}
            </button>
          </div>
          <ol className="space-y-2 leading-snug" aria-live="polite">
            {DAY.map(({ button, result }, i) => (
              <li key={button} className="flex min-h-12 gap-3">
                <span
                  aria-hidden
                  className={`border-page mt-0.5 grid size-6 shrink-0 place-items-center rounded border-2 ${i < done ? 'bg-page text-ink' : ''}`}
                >
                  {i < done && <Check className="size-4" strokeWidth={4} />}
                </span>
                <span>
                  <b>{button}</b>
                  {i < done && (
                    <>
                      <br />
                      {result}
                    </>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </>
  )
}
