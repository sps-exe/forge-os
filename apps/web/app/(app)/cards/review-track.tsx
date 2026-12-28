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
            <svg viewBox="0 0 52 44" className="h-12">
              <rect x="3" y="3" width="46" height="30" rx="7" fill={HEAT[1]} />
              <path d="M12 13h28M12 22h18" stroke="#0e1c4d" strokeWidth="4" strokeLinecap="round" />
              <path d="M18 33h16l-8 10z" fill={HEAT[1]} />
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
