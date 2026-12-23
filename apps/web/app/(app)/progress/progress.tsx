'use client'

import Link from 'next/link'
import {
  addDays,
  PLATFORM_NAMES,
  weekStart,
  type Day,
  type DayCount,
  type Platform,
} from '@forge/shared'
import { Loaded } from '@/components/loaded'
import { useAccounts, useProgress, useStats } from '@/lib/api'
import { dateOf, plural } from '@/lib/format'

type Data = NonNullable<ReturnType<typeof useProgress>['data']>
type Topic = Data['topics'][number]
type Stats = NonNullable<ReturnType<typeof useStats>['data']>

const STATES = {
  strong: { label: 'Solved', className: 'bg-ink border-ink' },
  weak: { label: 'Needs practice', className: 'bg-ember border-ink' },
  new: { label: 'Not yet', className: 'border-ink' },
}
type State = keyof typeof STATES

const Piece = ({ state }: { state: string }) => (
  <span className={`h-6 w-4 shrink-0 rounded-sm border-2 ${STATES[state as State].className}`} />
)

function TopicRow({ topic }: { topic: Topic }) {
  const count = (state: State) => topic.problems.filter((p) => p.state === state).length
  const solved = topic.problems.length - count('new')
  return (
    <li className="!py-0">
      <details className="group">
        <summary className="flex cursor-pointer items-center gap-4 py-3 leading-snug">
          <span className="min-w-0 flex-1">
            <b className="underline-offset-4 group-open:underline">{topic.name}</b>
            <br />
            {solved} of {topic.problems.length} solved
          </span>
          <span className="flex gap-1" aria-hidden>
            {topic.problems.map((p) => (
              <Piece key={p.slug} state={p.state} />
            ))}
          </span>
        </summary>
        <ul className="pb-4">
          {topic.problems.map((p) => (
            <li key={p.slug} className="flex items-center gap-3">
              <Piece state={p.state} />
              <a href={p.url} target="_blank" rel="noreferrer" className="link min-w-0 flex-1">
                {p.title}
              </a>
              <span className="text-right leading-tight">{STATES[p.state as State].label}</span>
            </li>
          ))}
        </ul>
      </details>
    </li>
  )
}

function advice(topics: Topic[]) {
  const weak = topics.flatMap((t) => t.problems.filter((p) => p.state === 'weak').map(() => t.name))
  if (!weak.length) return null
  const most = [...new Set(weak)].sort(
    (a, b) => weak.filter((n) => n === b).length - weak.filter((n) => n === a).length,
  )[0]
  const topic = topics.find((t) => t.name === most)!
  const tried = topic.problems.filter((p) => p.state !== 'new').length
  return `Practise ${topic.name.toLowerCase()} first. You needed help with ${weak.filter((n) => n === most).length} of the ${tried} you did there, or forgot them since.`
}

const WEEKS = 14
const HEAT = ['bg-dip', 'bg-ember', 'bg-brick', 'bg-ink']

function Calendar({ days, today }: { days: DayCount[]; today: Day }) {
  const done = new Map(days.map((d) => [d.day, d.done]))
  const first = addDays(weekStart(today), -7 * (WEEKS - 1))
  const active = days.filter((d) => d.done > 0 && d.day >= first).length
  return (
    <>
      <div
        role="img"
        aria-label={`You practised on ${plural(active, 'day')} in the last ${WEEKS} weeks.`}
        className="grid max-w-2xl grid-flow-col grid-rows-7 gap-[3px] sm:gap-1"
      >
        {Array.from({ length: WEEKS * 7 }, (_, i) => addDays(first, i)).map((day) => {
          const count = done.get(day) ?? 0
          return (
            <span
              key={day}
              title={day <= today ? `${dateOf(day)}: ${count} done` : undefined}
              className={`aspect-square rounded-sm ${day > today ? '' : HEAT[Math.min(count, 3)]} ${day === today ? 'outline-ink outline outline-2' : ''}`}
            />
          )
        })}
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1" aria-hidden>
        {['Nothing', '1 done', '2', '3 or more'].map((label, i) => (
          <span key={label} className="flex items-center gap-1.5">
            <span className={`size-4 rounded-sm ${HEAT[i]}`} /> {label}
          </span>
        ))}
      </p>
    </>
  )
}

const FACTS: Record<Platform, (stats: Stats) => [value: string | number | null, label: string][]> =
  {
    LEETCODE: ({ solvedCount, rating, details: { easy, medium, hard } }) => [
      [solvedCount, 'solved'],
      [`${easy} + ${medium} + ${hard}`, 'easy, medium, hard'],
      [rating, 'contest rating'],
    ],
    CODEFORCES: ({ rating, maxRating, rank }) => [
      [rating, 'rating'],
      [maxRating, 'best rating'],
      [rank, 'rank'],
    ],
    GITHUB: ({ details: { year }, streak }) => [
      [(year ?? 0).toLocaleString(), 'contributions in a year'],
      [streak, 'days in a row'],
    ],
  }

function Site({ platform, handle }: { platform: Platform; handle: string }) {
  const query = useStats(platform)
  return (
    <li>
      <h3 className="text-lg">{PLATFORM_NAMES[platform]}</h3>
      <p className="break-words">{handle === 'sample' ? 'Sample numbers' : handle}</p>
      <Loaded query={query}>
        {(stats) => (
          <>
            <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-2">
              {FACTS[platform](stats).map(([value, label]) => (
                <div key={label} className="flex min-w-0 flex-col-reverse justify-end">
                  <dt className="leading-snug">{label}</dt>
                  <dd className="font-poster break-words text-xl leading-tight">
                    {value ?? 'None yet'}
                  </dd>
                </div>
              ))}
            </dl>
            {stats.old && (
              <p className="mt-2">
                {PLATFORM_NAMES[platform]} did not answer. These numbers are from{' '}
                {new Date(stats.capturedAt).toLocaleDateString()}.
              </p>
            )}
          </>
        )}
      </Loaded>
    </li>
  )
}

export function Progress() {
  const query = useProgress()
  const { data: accounts } = useAccounts()

  return (
    <div className="wrap pt-8">
      <Loaded query={query}>
        {({ day, days, streak, topics, pace }) => {
          const all = topics.flatMap((t) => t.problems)
          const solved = all.filter((p) => p.state !== 'new').length
          return (
            <>
              <h1 className="text-3xl sm:text-4xl">
                {solved} of {all.length} problems solved
              </h1>
              <p className="mb-6 mt-3 max-w-xl text-lg">
                {advice(topics) ??
                  (solved
                    ? 'You are strong in everything you tried so far.'
                    : 'These are the topics interviews ask about. They fill up as you practise.')}
              </p>
              <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14">
                <section>
                  <p className="mb-3 flex flex-wrap gap-x-5 gap-y-1" aria-hidden>
                    {Object.entries(STATES).map(([state, { label }]) => (
                      <span key={state} className="flex items-center gap-2">
                        <Piece state={state} /> {label}
                      </span>
                    ))}
                  </p>
                  <ul className="rows">
                    {topics.map((topic) => (
                      <TopicRow key={topic.name} topic={topic} />
                    ))}
                  </ul>
                </section>
                <div className="space-y-12">
                  <section>
                    <h2 className="mb-3 text-2xl">
                      {streak.current ? `${plural(streak.current, 'day')} on fire` : 'Your days'}
                    </h2>
                    <Calendar days={days} today={day} />
                    <p className="mt-3">
                      {streak.best > streak.current &&
                        `Your best was ${plural(streak.best, 'day')}. `}
                      {pace.left > 0
                        ? `You finish the plan on ${dateOf(pace.finishOn, { day: 'numeric', month: 'long', year: 'numeric' })} at ${plural(pace.perDay, 'problem')} a day.`
                        : 'You finished your whole plan.'}
                    </p>
                  </section>
                  <section>
                    <h2 className="mb-3 text-2xl">Your coding sites</h2>
                    {accounts && accounts.length > 0 && (
                      <ul className="rows">
                        {accounts.map((account) => (
                          <Site key={account.platform} {...account} />
                        ))}
                      </ul>
                    )}
                    {accounts && accounts.length < 3 && (
                      <>
                        <p className="mt-4">
                          Add your LeetCode name and Forge OS notices what you solve there.
                          Codeforces and GitHub show your numbers here.
                        </p>
                        <Link href="/settings" className="button-ink mt-4">
                          Add a site
                        </Link>
                      </>
                    )}
                  </section>
                </div>
              </div>
            </>
          )
        }}
      </Loaded>
    </div>
  )
}
