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
            <svg viewBox="0 0 52 48" className="h-12">
              <rect x="22" y="2" width="9" height="30" rx="3" fill={HEAT[2]} />
              <path d="M8 26h30c6 0 8 4 8 8v4c0 4-2 8-8 8H8z" fill={HEAT[1]} />
              <path d="M8 26h8v20H8z" fill="#b9ccff" />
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
