'use client'

import { useEffect, useState } from 'react'
import { REVIEW_STEPS } from '@forge/shared'
import { HEAT } from '@/lib/colors'

/** The five waiting times, and where this card is. It slides from `from` to `to`. */
export function ReviewTrack({ from, to = from }: { from: number; to?: number }) {
  const [at, setAt] = useState(from)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setAt(to))
    return () => cancelAnimationFrame(frame)
  }, [to])
  const step = Math.max(0, REVIEW_STEPS.indexOf(at))

  return (
    <div className="max-w-xl">
      <div className="relative h-14" aria-hidden>
        <span
          className="absolute inset-0 transition-transform duration-700"
          style={{
            transform: `translateX(${step * 20}%)`,
            transitionTimingFunction: 'cubic-bezier(.3,1.4,.5,1)',
          }}
        >
          <span className="grid h-full w-1/5 place-items-center">
            {/* A hammer that hits the step the card is on */}
            <svg viewBox="0 0 52 52" className="h-14">
              <g transform="rotate(38 26 28)">
                <rect x="23" y="2" width="7" height="34" rx="3" fill={HEAT[2]} />
                <rect x="10" y="32" width="33" height="17" rx="3" fill="#b9ccff" />
                <rect x="10" y="32" width="8" height="17" rx="2" fill={HEAT[1]} />
              </g>
            </svg>
          </span>
        </span>
      </div>
      <ol className="grid grid-cols-5 items-end gap-1.5 text-center leading-tight">
        {REVIEW_STEPS.map((days, i) => (
          <li key={days} aria-current={i === step ? 'step' : undefined}>
            <span
              className={`font-poster grid place-items-center rounded-lg border-[3px] border-current text-2xl font-black transition-colors duration-500 ${i === step ? 'bg-straw text-ink' : ''}`}
              style={{ height: `${2.5 + i * 0.6}rem` }}
            >
              {days}
            </span>
            {days === 1 ? 'day' : 'days'}
          </li>
        ))}
      </ol>
    </div>
  )
}
