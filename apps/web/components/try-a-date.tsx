'use client'

import { useState } from 'react'
import { addDays, paceOf, PROBLEMS } from '@forge/shared'
import { plural } from '@/lib/format'

const START = '2026-01-01'

/** The real pace rule, on a slider. Each block is one problem on one of the days that are left. */
export function TryADate() {
  const [days, setDays] = useState(45)
  const { perDay, fits, left, finishOn } = paceOf(PROBLEMS.length, addDays(START, days), START)
  const work = Math.ceil(Math.min(fits, left) / perDay)
  const spare = days - work

  return (
    <div
      className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center"
      data-end={finishOn}
    >
      <div>
        <h2 className="title">When is your interview?</h2>
        <label className="mt-6 block text-xl">
          In <b>{plural(days, 'day')}</b>
          <input
            type="range"
            min={7}
            max={90}
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
            className="slider mt-2 block w-full"
          />
        </label>
        <p className="mt-5 text-xl leading-snug" aria-live="polite">
          <span className="font-poster block pb-2 text-6xl font-black leading-[1.05]">
            {plural(perDay, 'problem')} a day
          </span>
          {fits < left
            ? `Not everything fits. You get the ${fits} most basic ones first, and it tells you so.`
            : spare > 0
              ? `You finish ${plural(spare, 'day')} early. Those are for your cards.`
              : 'You finish just in time.'}
        </p>
      </div>
      <div
        className="grid grid-cols-10 gap-1.5 sm:grid-cols-[repeat(15,minmax(0,1fr))]"
        role="img"
        aria-label={`${plural(work, 'day')} with problems, then ${plural(Math.max(0, spare), 'day')} for cards.`}
      >
        {Array.from({ length: 90 }, (_, i) => (
          <span
            key={i}
            className="border-ink flex aspect-square flex-col justify-end gap-[2px] overflow-hidden rounded-md border-[3px] transition-[opacity,transform] duration-300"
            style={{
              opacity: i < days ? 1 : 0.18,
              transform: i < days ? 'none' : 'scale(.7)',
              background: i >= work && i < days ? '#b9ccff' : undefined,
            }}
          >
            {i < work &&
              Array.from({ length: perDay }, (_, n) => (
                <span key={n} className="bg-red block w-full flex-1" />
              ))}
          </span>
        ))}
      </div>
    </div>
  )
}
