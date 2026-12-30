'use client'

import { useEffect, useState } from 'react'
import { ArrowUpRight, CalendarPlus, Download } from 'lucide-react'
import { Loaded } from '@/components/loaded'
import { useContests } from '@/lib/api'
import { calendarFile, googleCalendarUrl } from '@/lib/calendar'
import type { Contest } from '@/lib/contests'
import { startsAt } from '@/lib/format'

function download(contest: Contest) {
  const url = URL.createObjectURL(new Blob([calendarFile(contest)], { type: 'text/calendar' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${contest.id}.ics`
  link.click()
  URL.revokeObjectURL(url)
}

function lengthOf(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const rest = Math.round(minutes % 60)
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(' ')
}

function Buttons({ contest }: { contest: Contest }) {
  return (
    <>
      <a
        className="link"
        href={googleCalendarUrl(contest)}
        target="_blank"
        rel="noreferrer"
        aria-label={`Add ${contest.name} to Google Calendar`}
      >
        <CalendarPlus className="size-5" aria-hidden /> Google Calendar
      </a>
      <button
        className="link"
        aria-label={`Download a calendar file for ${contest.name}`}
        onClick={() => download(contest)}
      >
        <Download className="size-5" aria-hidden /> Other calendar
      </button>
    </>
  )
}

/** Counts down to the nearest contest. When it starts, `onStart` loads the list again. */
function Next({ contest, onStart }: { contest: Contest; onStart: () => void }) {
  const [now, setNow] = useState(Date.now)
  const left = Math.max(0, Date.parse(contest.startsAt) - now)
  const over = left === 0
  useEffect(() => {
    if (over) return onStart()
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [over, onStart])
  const parts = [
    [Math.floor(left / 864e5), 'days'],
    [Math.floor(left / 36e5) % 24, 'hours'],
    [Math.floor(left / 6e4) % 60, 'minutes'],
    [Math.floor(left / 1000) % 60, 'seconds'],
  ] as const
  return (
    <section className="on-light bg-straw text-ink mb-6 rounded-3xl p-5 sm:p-8">
      <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-8">
        <div>
          <p className="font-bold">The next one starts in</p>
          <div className="my-4 grid max-w-xl grid-cols-4 gap-2 text-center sm:gap-4" role="timer">
            {parts.map(([value, name]) => (
              <span key={name}>
                <span className="bg-ink text-straw font-poster block overflow-hidden rounded-2xl py-2 text-5xl font-black leading-none sm:py-4 sm:text-7xl">
                  <span key={value} className={name === 'seconds' ? 'rise block' : 'block'}>
                    {String(value).padStart(2, '0')}
                  </span>
                </span>
                <span className="mt-1 block text-base">
                  {value === 1 ? name.slice(0, -1) : name}
                </span>
              </span>
            ))}
          </div>
        </div>
        <div className="min-w-0">
          <h2 className="break-words text-4xl">{contest.name}</h2>
          <p className="mt-1">
            {contest.site}, {lengthOf(contest.minutes)}, {startsAt(contest.startsAt)}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            <a className="button-ink" href={contest.url} target="_blank" rel="noreferrer">
              Open it <ArrowUpRight className="size-5" aria-hidden />
            </a>
            <Buttons contest={contest} />
          </div>
        </div>
      </div>
    </section>
  )
}

function Row({ contest }: { contest: Contest }) {
  const start = new Date(contest.startsAt)
  const part = (options: Intl.DateTimeFormatOptions) => start.toLocaleString(undefined, options)
  return (
    <li className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-5 lg:grid-cols-[4.5rem_minmax(0,1fr)_auto] lg:items-center">
      <p className="bg-red text-chalk self-start rounded-xl py-2.5 text-center leading-tight">
        <span className="font-poster block text-4xl font-black leading-none">
          {part({ day: 'numeric' })}
        </span>
        <span className="font-bold">{part({ month: 'short' })}</span>
      </p>
      <div className="min-w-0 leading-snug">
        <p className="break-words text-lg font-bold leading-snug">{contest.name}</p>
        <p className="mt-1">
          {part({ weekday: 'long', hour: 'numeric', minute: '2-digit' })}
          <br />
          {contest.site}, {lengthOf(contest.minutes)}
        </p>
      </div>
      <p className="col-start-2 flex flex-wrap gap-x-5 lg:col-start-auto">
        <a className="link" href={contest.url} target="_blank" rel="noreferrer">
          Open
        </a>
        <Buttons contest={contest} />
      </p>
    </li>
  )
}

export function Contests() {
  const query = useContests()
  return (
    <div className="wrap on-dark pt-8">
      <h1 className="title">Contests coming up</h1>
      <p className="mb-7 mt-3 max-w-2xl text-lg">
        Timed rounds are good practice for the real thing, and anyone can join. Add one to your
        calendar so you do not miss it. The times are for where you are.
      </p>
      <Loaded query={query}>
        {({ contests, missing }) => (
          <>
            {missing.length > 0 && (
              <div role="alert" className="mb-5">
                <p className="mb-2">
                  {missing.join(' and ')} did not answer, so some contests may be missing.
                </p>
                <button
                  className="button-line"
                  disabled={query.isFetching}
                  onClick={() => query.refetch()}
                >
                  Try again
                </button>
              </div>
            )}
            {contests[0] && (
              <Next key={contests[0].id} contest={contests[0]} onStart={query.refetch} />
            )}
            {contests.length > 1 && (
              <ul className="tile rows !py-2">
                {contests.slice(1).map((contest) => (
                  <Row key={contest.id} contest={contest} />
                ))}
              </ul>
            )}
            {!contests.length && !missing.length && <p>No contests are announced right now.</p>}
          </>
        )}
      </Loaded>
    </div>
  )
}
