'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { Check, RefreshCw } from 'lucide-react'
import { PLATFORM_NAMES, PLATFORMS, type Platform } from '@forge/shared'
import { useAccounts, useRefresh, useSend, useStats, type Answer } from '@/lib/api'
import { HEAT } from '@/lib/colors'
import { plural } from '@/lib/format'

type Data = Extract<Answer<'tasks'>, { ready: true }>
type Stats = Answer<'stats'>

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

const TYPE: Record<Platform, string> = {
  LEETCODE: 'LEETCODE_DAILY',
  CODEFORCES: 'CODEFORCES_PRACTICE',
  GITHUB: 'GITHUB_CONTRIBUTION',
}

function figure(platform: Platform, s: Stats) {
  if (platform === 'LEETCODE') return { big: s.solvedCount ?? 0, small: 'solved' }
  if (platform === 'CODEFORCES') return { big: s.rating ?? '-', small: s.rank ?? 'not rated yet' }
  return { big: s.streak ?? 0, small: 'day streak' }
}

/** A small picture of each site's own numbers, told in the colours of the iron. */
function Picture({ platform, stats }: { platform: Platform; stats: Stats }) {
  const { details } = stats
  if (platform === 'LEETCODE') {
    const levels = [
      ['Easy', details.easy ?? 0, HEAT[0]],
      ['Medium', details.medium ?? 0, HEAT[2]],
      ['Hard', details.hard ?? 0, HEAT[3]],
    ] as const
    return (
      <>
        <div className="bg-ink/15 flex h-5 gap-0.5 overflow-hidden rounded-md" aria-hidden>
          {levels.map(([name, count, color]) => (
            <span key={name} style={{ flexGrow: count, background: color }} />
          ))}
        </div>
        <p className="mt-1 leading-snug">
          {levels.map(([name, count]) => `${count} ${name.toLowerCase()}`).join(', ')}
        </p>
      </>
    )
  }
  if (platform === 'CODEFORCES') {
    const ratings = (details.history ?? []).slice(-12)
    if (ratings.length < 2) return <p className="leading-snug">No rated contests yet.</p>
    const low = Math.min(...ratings)
    const span = Math.max(...ratings) - low || 1
    const points = ratings
      .map((r, i) => `${(i / (ratings.length - 1)) * 100},${22 - ((r - low) / span) * 20}`)
      .join(' ')
    return (
      <>
        <svg viewBox="-2 0 104 24" className="h-5 w-full" preserveAspectRatio="none" aria-hidden>
          <polyline
            points={points}
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <p className="mt-1 leading-snug">
          Rating over {ratings.length} contests, best {stats.maxRating ?? Math.max(...ratings)}
        </p>
      </>
    )
  }
  const days = (details.calendar ?? '').slice(-14).split('')
  return (
    <>
      <div className="flex h-5 gap-0.5" aria-hidden>
        {days.map((level, i) => (
          <span
            key={i}
            className="border-ink flex-1 rounded-sm border"
            style={{ background: level === '0' ? 'transparent' : HEAT[Number(level) - 1] }}
          />
        ))}
      </div>
      <p className="mt-1 leading-snug">{plural(details.year ?? 0, 'contribution')} this year</p>
    </>
  )
}

function Station({ platform, handle, data }: { platform: Platform; handle?: string; data: Data }) {
  const { data: stats, isError, isFetching, refetch, dataUpdatedAt } = useStats(platform, handle)
  const check = useSend<void>('POST', `stats/${platform}`)
  const busy = isFetching || check.isPending
  const refresh = useRefresh()
  // New numbers can finish a task, so the list is read again after them.
  useEffect(() => {
    if (dataUpdatedAt) void refresh()
  }, [dataUpdatedAt, refresh])
  const name = PLATFORM_NAMES[platform]
  const tasks = data.tasks.filter((t) => t.type === TYPE[platform] && t.status !== 'SKIPPED')
  const done = tasks.length > 0 && tasks.every((t) => t.status === 'COMPLETED')
  const seen = !done && tasks.some((t) => t.seenOnLeetCode && t.status === 'PENDING')

  return (
    <li className="tile flex min-w-0 flex-col gap-1 !p-3 sm:!p-5">
      <h2 className="text-base sm:text-2xl">{name}</h2>
      {!handle ? (
        <>
          <p className="leading-snug max-sm:hidden">
            Add your name and today&apos;s work here ticks itself.
          </p>
          <Link href="/settings" className="link mt-auto">
            Connect<span className="sr-only"> {name}</span>
          </Link>
        </>
      ) : (
        <>
          {stats ? (
            <p className="leading-tight">
              <span className="font-poster block text-4xl font-black sm:text-5xl">
                {figure(platform, stats).big}
              </span>
              <span className="max-sm:text-sm">{figure(platform, stats).small}</span>
            </p>
          ) : (
            <p className="leading-snug">{isError ? 'Not answering.' : 'Reading...'}</p>
          )}
          {stats && (
            <div className="mt-2 max-sm:hidden">
              <Picture platform={platform} stats={stats} />
            </div>
          )}
          <p
            className={`mt-auto flex items-center justify-center gap-1 rounded-lg px-1 py-1 text-center font-bold leading-tight max-sm:text-sm ${done ? 'bg-ink text-straw' : 'border-ink border-2 border-dashed'}`}
          >
            {done && <Check className="stamp size-4 shrink-0" strokeWidth={4} aria-hidden />}
            {done ? 'Done today' : seen ? 'Solved! Say how' : tasks.length ? 'Waiting' : 'No task'}
          </p>
          <p className="break-words text-xs leading-snug sm:text-sm">
            {handle === 'sample' ? 'Sample numbers' : handle}
            {stats?.old
              ? ', last saved numbers'
              : stats && handle !== 'sample' && `, checked ${timeOf(stats.capturedAt)}`}
          </p>
          <button
            className="link self-start text-sm"
            disabled={busy}
            onClick={() => check.mutate(undefined, { onSuccess: () => void refetch() })}
            aria-label={`Check ${name} again`}
          >
            <RefreshCw className={`size-4 ${busy ? 'animate-spin' : ''}`} aria-hidden />
            <span className="max-sm:hidden">{busy ? 'Checking...' : 'Check again'}</span>
          </button>
        </>
      )}
    </li>
  )
}

/** The three places a coder practises, side by side. */
export function Stations({ data }: { data: Data }) {
  const { data: accounts } = useAccounts()
  if (!accounts) return null
  return (
    <ul className="mb-6 grid grid-cols-3 gap-2 sm:mb-8 sm:gap-4" aria-label="Your coding sites">
      {PLATFORMS.map((platform) => (
        <Station
          key={platform}
          platform={platform}
          handle={accounts.find((a) => a.platform === platform)?.handle}
          data={data}
        />
      ))}
    </ul>
  )
}
