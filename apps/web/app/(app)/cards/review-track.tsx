'use client'

import { useEffect, useState } from 'react'
import { REVIEW_STEPS } from '@forge/shared'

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
      <div className="relative h-12" aria-hidden>
        <span
          className="absolute inset-y-0 grid w-1/5 place-items-center transition-[left] duration-700 motion-reduce:transition-none"
          style={{ left: `${step * 20}%` }}
        >
          <svg viewBox="0 0 52 44" className="h-11">
            <rect x="4" y="3" width="44" height="30" rx="4" fill="#f0562b" />
            <path d="M12 13h28M12 22h18" stroke="#23161a" strokeWidth="4" strokeLinecap="round" />
            <path d="M19 33h14l-7 9z" fill="#f0562b" />
          </svg>
        </span>
      </div>
      <ol className="grid grid-cols-5 gap-1 text-center leading-tight">
        {REVIEW_STEPS.map((days, i) => (
          <li key={days} aria-current={i === step ? 'step' : undefined}>
            <span
              className={`font-poster block rounded-md border-2 border-current py-1.5 text-lg ${i === step ? 'bg-page text-ink' : ''}`}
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
