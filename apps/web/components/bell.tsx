'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Bell as BellIcon } from 'lucide-react'
import { daysBetween } from '@forge/shared'
import { useCards, useContests, useGoals, useTasks } from '@/lib/api'
import { dateOf, plural, startsAt } from '@/lib/format'

const KEY = 'forge-read'
const DAY = 864e5

interface News {
  id: string
  title: string
  text: string
  href: string
  /** Older than three days: shown, but not counted as new. */
  old?: boolean
}

const KIND = {
  level: 'You reached a new level',
  streak: 'Your chain grew',
  quest: 'Weekly goal done',
  badge: 'New badge',
}

/** What needs attention now, then what was won. Nothing here is made up: it comes from the pages. */
function useNews(): News[] {
  const { data: goals } = useGoals()
  const { data: cards } = useCards()
  const { data: tasks } = useTasks()
  const { data: contests } = useContests()
  const news: News[] = []
  const day = goals?.day
  if (tasks?.ready && tasks.streak.atRisk)
    news.push({
      id: `risk-${day}`,
      title: 'Your chain needs you',
      text: 'You rested yesterday. Finish one task today, or the chain breaks.',
      href: '/today',
    })
  if (cards?.due.length)
    news.push({
      id: `due-${day}`,
      title: `${plural(cards.due.length, 'card')} went cold`,
      text: 'Look at them today, before you forget them.',
      href: '/cards',
    })
  for (const contest of contests?.contests ?? []) {
    const wait = Date.parse(contest.startsAt) - Date.now()
    if (wait > 0 && wait < DAY)
      news.push({
        id: contest.id,
        title: `Soon: ${contest.name}`,
        text: `Starts ${startsAt(contest.startsAt)}.`,
        href: '/contests',
      })
  }
  for (const win of goals?.wins ?? [])
    news.push({
      id: win.id,
      title: win.title,
      text: `${KIND[win.kind]}, ${dateOf(win.day)}${win.xp ? `. +${win.xp} points` : ''}`,
      href: '/goals',
      old: day !== undefined && daysBetween(win.day, day) > 3,
    })
  return news
}

export function Bell() {
  const news = useNews()
  // shortcut: read marks stay on this device, save them with the account if people ask for it
  const [read, setRead] = useState<string[] | null>(null)
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
      setRead(Array.isArray(saved) ? saved : [])
    } catch {
      setRead([])
    }
  }, [])
  const mark = (ids: string[]) => {
    const all = [...new Set([...ids, ...(read ?? [])])].slice(0, 200)
    setRead(all)
    try {
      localStorage.setItem(KEY, JSON.stringify(all))
    } catch {
      // Storage is blocked. The marks then last until the page is closed.
    }
  }
  const fresh = read ? news.filter((n) => !n.old && !read.includes(n.id)) : []

  return (
    <>
      <button
        popoverTarget="news"
        aria-label={`News, ${fresh.length} new`}
        className="hover:bg-blue relative grid size-11 place-items-center rounded-xl"
      >
        <BellIcon className="size-6" aria-hidden />
        {fresh.length > 0 && (
          <span
            key={fresh.length}
            aria-hidden
            className="stamp bg-red text-chalk absolute -right-0.5 -top-0.5 grid h-[22px] min-w-[22px] place-items-center rounded-full px-1 text-sm font-bold leading-none"
          >
            {fresh.length}
          </span>
        )}
      </button>
      <div
        id="news"
        popover="auto"
        className="on-light text-ink bg-chalk inset-auto right-2 top-[4.25rem] m-0 max-h-[75vh] w-[min(24rem,calc(100vw-1rem))] overflow-y-auto rounded-3xl p-5 sm:right-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-3xl">News</h2>
          {fresh.length > 0 && (
            <button className="link" onClick={() => mark(news.map((n) => n.id))}>
              Mark all as read
            </button>
          )}
        </div>
        {news.length ? (
          <ul className="mt-2">
            {news.map((item) => {
              const isNew = fresh.includes(item)
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="hover:bg-straw flex gap-3 rounded-xl px-2 py-2.5 leading-snug"
                    onClick={() => {
                      mark([item.id])
                      document.getElementById('news')?.hidePopover()
                    }}
                  >
                    <span
                      aria-hidden
                      className={`mt-1.5 size-3 shrink-0 rounded-full ${isNew ? 'bg-red' : ''}`}
                    />
                    <span className="min-w-0 break-words">
                      <b>{item.title}</b>
                      {isNew && <span className="sr-only"> (new)</span>}
                      <br />
                      {item.text}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="mt-2">Nothing yet. Finish a task, and it shows up here.</p>
        )}
      </div>
    </>
  )
}
