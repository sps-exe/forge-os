'use client'

import { Loaded } from '@/components/loaded'
import { useContests } from '@/lib/api'
import { calendarFile, googleCalendarUrl } from '@/lib/calendar'
import type { Contest } from '@/lib/contests'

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

function Row({ contest }: { contest: Contest }) {
  const start = new Date(contest.startsAt)
  const part = (options: Intl.DateTimeFormatOptions) => start.toLocaleString(undefined, options)
  return (
    <li className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-5 lg:grid-cols-[4.5rem_minmax(0,1fr)_auto] lg:items-center">
      <p className="bg-ink text-page self-start rounded-md py-2.5 text-center leading-tight">
        <span className="font-poster block text-3xl leading-none">{part({ day: 'numeric' })}</span>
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
        <a
          className="link"
          href={googleCalendarUrl(contest)}
          target="_blank"
          rel="noreferrer"
          aria-label={`Add ${contest.name} to Google Calendar`}
        >
          Google Calendar
        </a>
        <button
          className="link"
          aria-label={`Download a calendar file for ${contest.name}`}
          onClick={() => download(contest)}
        >
          Other calendar
        </button>
      </p>
    </li>
  )
}

export function Contests() {
  const query = useContests()
  return (
    <div className="wrap pt-8">
      <h1 className="text-3xl sm:text-4xl">Contests coming up</h1>
      <p className="mb-6 mt-3 max-w-xl text-lg">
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
            {contests.length > 0 && (
              <ul className="rows">
                {contests.map((contest) => (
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
