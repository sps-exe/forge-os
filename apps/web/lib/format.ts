import type { Day } from '@forge/shared'

/** In the visitor's own time zone and language. */
export const startsAt = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })

export const dateOf = (
  day: Day,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' },
) => new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { ...options, timeZone: 'UTC' })

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`
