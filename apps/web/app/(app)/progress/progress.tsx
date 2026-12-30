'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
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
  weak: { label: 'Needs practice', className: 'bg-flame border-ink' },
  new: { label: 'Not yet', className: 'border-ink' },
}
type State = keyof typeof STATES

const Piece = ({ state }: { state: string }) => (
  <span
    className={`h-7 w-4 shrink-0 rounded-md border-[3px] sm:w-6 ${STATES[state as State].className}`}
  />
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
            {count('weak') > 0 && `, ${count('weak')} to practise`}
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
const HEAT = ['bg-sky/60', 'bg-straw', 'bg-flame', 'bg-red']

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
              className={`aspect-square rounded-sm ${day > today ? '' : HEAT[Math.min(count, 3)]} ${day === today ? 'outline-ink outline outline-[3px]' : ''}`}
            />
          )
        })}
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1" aria-hidden>
        {['Nothing', '1 done', '2 done', '3 or more'].map((label, i) => (
          <span key={label} className="flex items-center gap-1.5">
            <span className={`size-4 rounded-sm ${HEAT[i]}`} /> {label}
          </span>
        ))}
      </p>
    </>
  )
}

const MARK: Record<string, string> = { COMPLETED: 'done', SKIPPED: 'skipped', PENDING: 'not done' }

function History({ history }: { history: Data['history'] }) {
  return (
    <section className="tile">
      <h2 className="text-4xl">Recent history</h2>
      {history.length ? (
        <ul className="rows mt-2">
          {history.map((day) => (
            <li key={day.day} className="!py-0">
              <details>
                <summary className="flex cursor-pointer flex-wrap items-center gap-x-4 py-3 leading-snug">
                  <b className="min-w-0 flex-1">
                    {dateOf(day.day, { weekday: 'long', day: 'numeric', month: 'short' })}
                  </b>
                  <span>
                    {day.done} of {day.total} done
                  </span>
                  <span className="flex gap-1" aria-hidden>
                    {day.tasks.map((t) => (
                      <span
                        key={t.id}
                        className={`border-ink h-5 w-3 rounded border-2 ${t.status === 'COMPLETED' ? 'bg-ink' : ''}`}
                      />
                    ))}
                  </span>
                </summary>
                <ul className="space-y-1 pb-3 leading-snug">
                  {day.tasks.map((task) => (
                    <li key={task.id} className="flex justify-between gap-3">
                      <span className="min-w-0 break-words">{task.title}</span>
                      <span className="shrink-0 font-bold">{MARK[task.status]}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2">Nothing yet. Tomorrow, today shows up here.</p>
      )}
    </section>
  )
}

const FACTS: Record<Platform, (stats: Stats) => [value: string | number | null, label: string][]> =
  {
    LEETCODE: ({ solvedCount, rating, rank, details: { easy, medium, hard } }) => [
      [solvedCount, 'solved'],
      [`${easy} + ${medium} + ${hard}`, 'easy, medium, hard'],
      [rating, 'contest rating'],
      [rank, 'place in the world'],
    ],
    CODEFORCES: ({ rating, maxRating, rank }) => [
      [rating, 'rating'],
      [maxRating, 'best rating'],
      [rank, 'rank'],
    ],
    GITHUB: ({ details: { year, followers, stars }, streak }) => [
      [(year ?? 0).toLocaleString(), 'contributions in a year'],
      [streak, 'days in a row'],
      ...(followers === undefined
        ? []
        : [[followers.toLocaleString(), 'followers'] as [string, string]]),
      ...(stars === undefined ? [] : [[stars.toLocaleString(), 'stars'] as [string, string]]),
    ],
  }

const PROFILE: Record<Platform, string> = {
  LEETCODE: 'https://leetcode.com/u/',
  CODEFORCES: 'https://codeforces.com/profile/',
  GITHUB: 'https://github.com/',
}

/** The rating after each of the last contests. */
function Rating({ history }: { history: number[] }) {
  const [low, high] = [Math.min(...history), Math.max(...history)]
  const at = (value: number, i: number) => [
    8 + (i / (history.length - 1)) * 284,
    82 - ((value - low) / (high - low || 1)) * 68,
  ]
  const [x, y] = at(history.at(-1)!, history.length - 1) as [number, number]
  return (
    <figure className="mt-4">
      <svg
        viewBox="0 0 300 90"
        className="w-full"
        role="img"
        aria-label={`Rating over ${history.length} contests: lowest ${low}, highest ${high}, now ${history.at(-1)}.`}
      >
        <polyline
          points={history.map((value, i) => at(value, i).join()).join(' ')}
          fill="none"
          stroke="#0e1c4d"
          strokeWidth="4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle cx={x} cy={y} r="7" fill="#cf2e14" />
      </svg>
      <figcaption className="leading-snug">
        Last {history.length} contests, between {low} and {high}
      </figcaption>
    </figure>
  )
}

const GREENS = ['bg-sky/60', 'bg-straw', 'bg-flame', 'bg-red', 'bg-ink']

/** GitHub's own calendar, half a year of it. */
function Year({ calendar }: { calendar: string }) {
  return (
    <div
      role="img"
      aria-label="GitHub activity in the last 26 weeks"
      className="mt-4 grid grid-flow-col grid-rows-7 gap-[3px]"
    >
      {[...calendar.slice(-182)].map((level, i) => (
        <span key={i} className={`aspect-square rounded-[3px] ${GREENS[Number(level)]}`} />
      ))}
    </div>
  )
}

function Site({ platform, handle }: { platform: Platform; handle: string }) {
  const query = useStats(platform, handle)
  return (
    <li>
      <h3 className="text-3xl">{PLATFORM_NAMES[platform]}</h3>
      {handle === 'sample' ? (
        <p>Sample numbers</p>
      ) : (
        <a href={PROFILE[platform] + handle} target="_blank" rel="noreferrer" className="link">
          <span className="min-w-0 break-all">{handle}</span>
          <ArrowUpRight className="size-4 shrink-0" aria-hidden />
        </a>
      )}
      <Loaded query={query}>
        {(stats) => (
          <>
            <dl className="mt-3 grid grid-cols-2 gap-4">
              {FACTS[platform](stats).map(([value, label]) => (
                <div
                  key={label}
                  className={`flex min-w-0 flex-col-reverse justify-end ${String(value).length > 16 ? 'col-span-2' : ''}`}
                >
                  <dt className="leading-snug">{label}</dt>
                  <dd className="font-poster break-words text-3xl font-black leading-tight">
                    {value ?? 'None yet'}
                  </dd>
                </div>
              ))}
            </dl>
            {stats.details.history && stats.details.history.length > 1 && (
              <Rating history={stats.details.history} />
            )}
            {stats.details.calendar && <Year calendar={stats.details.calendar} />}
            {Boolean(stats.details.languages?.length) && (
              <p className="mt-3">Mostly writes {stats.details.languages!.join(', ')}.</p>
            )}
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
        {({ day, days, history, streak, topics, pace }) => {
          const all = topics.flatMap((t) => t.problems)
          const solved = all.filter((p) => p.state !== 'new').length
          return (
            <>
              <h1 className="title">
                {solved} of {all.length} problems solved
              </h1>
              <p className="mb-7 mt-3 max-w-xl text-lg">
                {advice(topics) ??
                  (solved
                    ? 'You are strong in everything you tried so far.'
                    : 'These are the topics interviews ask about. They fill up as you practise.')}
              </p>
              <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_25rem]">
                <section className="tile">
                  <h2 className="mb-3 text-4xl">12 topics</h2>
                  <p className="mb-2 flex flex-wrap gap-x-5 gap-y-1" aria-hidden>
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
                <div className="grid min-w-0 gap-6">
                  <section className="tile">
                    <h2 className="mb-4 text-4xl">
                      {streak.current ? `${plural(streak.current, 'day')} in a row` : 'Your days'}
                    </h2>
                    <Calendar days={days} today={day} />
                    <p className="mt-3">
                      {streak.best > streak.current &&
                        `Your best was ${plural(streak.best, 'day')}. `}
                      {pace.daysLeft === 0
                        ? 'Your interview is today. Good luck!'
                        : pace.left > 0
                          ? `You finish the plan on ${dateOf(pace.finishOn, { day: 'numeric', month: 'long', year: 'numeric' })} at ${plural(pace.perDay, 'problem')} a day.`
                          : 'You finished your whole plan.'}
                    </p>
                  </section>
                  <History history={history} />
                  <section className="tile">
                    <h2 className="mb-3 text-4xl">Your coding sites</h2>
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
                        <Link href="/settings" className="button-red mt-4">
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
