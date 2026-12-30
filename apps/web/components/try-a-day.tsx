'use client'

import { useState } from 'react'
import { Check, RotateCcw } from 'lucide-react'
import { firstInterval, nextInterval, XP, type LinkState } from '@forge/shared'
import { plural } from '@/lib/format'
import { Smithy } from './smithy'

/** One day in the app. The waiting times and points come from the rules the app really uses. */
const again = (remembered: boolean) => nextInterval(3, remembered)
const STEPS = [
  {
    task: 'Look at an old card: Two Sum',
    answers: [
      ['I still know it', `Good. This card waited 3 days, and now it can wait ${again(true)}.`],
      ['I forgot it', `No problem. It comes back in ${plural(again(false), 'day')}, not in 3.`],
    ],
  },
  {
    task: "Solve today's problem: Group Anagrams",
    answers: [
      [
        'Solved it',
        `+${XP.problem} points. It is a card now, and comes back in ${firstInterval(true)} days.`,
      ],
      ['Needed help', `+${XP.problem} points. It is a card now, and comes back tomorrow.`],
    ],
  },
  {
    task: 'Say one interview answer out loud',
    answers: [['Said it', 'All three done. The link is closed, and your chain is one day longer.']],
  },
] as const

const WEEK: { state: LinkState; label: string }[] = [
  ...['T', 'F', 'S', 'S', 'M', 'T', 'W', 'T', 'F', 'S', 'S', 'M', 'T'].map((label, i) => ({
    label,
    state: (i === 4 ? 'rest' : 'link') as LinkState,
  })),
  { state: 'today', label: 'W' },
]

/** The forge of the first page with a day half done, for pages that have nothing of their own. */
export const WeekForge = () => (
  <Smithy
    done={2}
    total={3}
    chain={WEEK}
    className="h-60 sm:h-72"
    label="A forge with a chain of days and a hot iron on the anvil."
  />
)

export function TryADay({ children }: { children: React.ReactNode }) {
  const [said, setSaid] = useState<string[]>([])
  const done = said.length
  const step = STEPS[done]

  const label = `A forge. Today's link is ${done} of 3 parts finished.`

  return (
    <section className="bg-blue text-chalk on-dark">
      <div className="relative">
        <div className="absolute inset-0 hidden lg:block">
          <Smithy
            done={done}
            total={3}
            chain={WEEK}
            anvilAt={0.755}
            chainFrom={0.51}
            days={WEEK.length}
            className="h-full"
            label={label}
          />
        </div>
        <div className="wrap pointer-events-none relative pb-2 pt-9 lg:flex lg:min-h-[33rem] lg:items-center lg:pb-10 lg:pt-4">
          {children}
        </div>
        <div className="lg:hidden">
          <Smithy
            done={done}
            total={3}
            chain={WEEK}
            days={WEEK.length}
            className="h-[19.5rem] sm:h-[26rem]"
            label={label}
          />
        </div>
      </div>
      <div className="bg-ink pb-9 pt-1">
        <div className="wrap grid gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="flex min-h-[6.5rem] gap-4 sm:items-center" aria-live="polite">
            <span className="flex flex-col gap-1.5 sm:flex-row" aria-hidden>
              {STEPS.map((s, i) => (
                <span
                  key={s.task}
                  className={`grid size-8 place-items-center rounded-lg font-bold ${i < done ? 'bg-straw text-ink' : i === done ? 'bg-red' : 'bg-blue'}`}
                >
                  {i < done ? <Check className="stamp size-5" strokeWidth={4} /> : i + 1}
                </span>
              ))}
            </span>
            <div className="min-w-0">
              <p key={done} className="rise leading-snug">
                {done ? said[done - 1] : 'Try one day. Three small jobs make one link.'}
              </p>
              <p className="font-poster mt-1 text-3xl font-black leading-none sm:text-4xl">
                {step ? step.task : 'See you tomorrow'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            {step ? (
              step.answers.map(([name, result], i) => (
                <button
                  key={name}
                  className={i ? 'button-line' : 'button-red'}
                  onClick={() => setSaid([...said, result])}
                >
                  {name}
                </button>
              ))
            ) : (
              <>
                {/* A full page load, because /try sets a cookie */}
                <a href="/try" className="button-red">
                  Open the real app
                </a>
                <button className="button-line" onClick={() => setSaid([])}>
                  <RotateCcw className="size-5" aria-hidden /> Again
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
