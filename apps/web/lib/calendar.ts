import type { Contest } from './contests'

const stamp = (time: number) => new Date(time).toISOString().replace(/[-:]|\.\d+/g, '')

function when(contest: Contest) {
  const start = Date.parse(contest.startsAt)
  return { start: stamp(start), end: stamp(start + contest.minutes * 60_000) }
}

export function googleCalendarUrl(contest: Contest) {
  const { start, end } = when(contest)
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE',
    text: `${contest.site}: ${contest.name}`,
    dates: `${start}/${end}`,
    details: contest.url,
  })}`
}

const escape = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, ' ')

/** An .ics file, with a reminder an hour before the start. */
export function calendarFile(contest: Contest, now = Date.now()) {
  const { start, end } = when(contest)
  const title = escape(`${contest.site}: ${contest.name}`)
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Forge OS//Contests//EN',
    'BEGIN:VEVENT',
    `UID:${contest.id}@forge-os`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${title}`,
    `URL:${contest.url}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${title}`,
    'TRIGGER:-PT1H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
