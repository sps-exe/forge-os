'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useEffect } from 'react'
import { Menu, Search, Settings } from 'lucide-react'
import { useGoals, useMe, useRefresh, useSend } from '@/lib/api'
import { PAGES, SETTINGS } from '@/lib/pages'
import { startEmpty } from '@/lib/trial-store'
import { Bell } from './bell'
import { Finder, useFinder } from './finder'
import { Logo } from './logo'

function TrialBar({ kind }: { kind?: string }) {
  const refresh = useRefresh()
  const sample = kind === 'sample'
  return (
    <div className="on-light bg-chalk text-ink">
      <div className="wrap flex flex-wrap items-center gap-x-5 leading-snug">
        <p className="py-2">
          {sample ? (
            <>
              <b>This is sample data.</b> Press anything.{' '}
              <span className="hidden sm:inline">It starts fresh every day.</span>
            </>
          ) : (
            <>
              <b>Saved in this browser only.</b>{' '}
              <span className="hidden sm:inline">It does not move to an account.</span>
            </>
          )}
        </p>
        <span className="flex flex-wrap gap-x-5 sm:ml-auto">
          {sample && (
            <Link
              href="/today"
              className="link"
              onClick={() => {
                startEmpty()
                void refresh()
              }}
            >
              Start my own plan
            </Link>
          )}
          <a href="/try?leave" className="link">
            Leave
          </a>
        </span>
      </div>
    </div>
  )
}

/** Level and points, on every page. */
function Points() {
  const { data } = useGoals()
  if (!data) return null
  return (
    <Link
      href="/goals"
      aria-label={`Level ${data.level}, ${data.xp} points`}
      className="bg-blue hover:bg-deep relative flex min-h-11 items-center gap-2 overflow-hidden rounded-xl px-3 font-bold leading-none"
    >
      <span aria-hidden className="bg-ink border-blue absolute inset-x-0 bottom-0 h-2 border-b-2">
        <span
          className="fill bg-straw block h-full"
          style={{ '--part': data.have / data.need } as React.CSSProperties}
        />
      </span>
      <span className="min-[400px]:hidden">Lv</span>
      <span className="font-poster text-straw text-2xl font-black">{data.level}</span>
      <span className="hidden min-[400px]:block">{data.xp.toLocaleString()} pts</span>
    </Link>
  )
}

export function Shell({ trial, children }: { trial: boolean; children: React.ReactNode }) {
  const pathname = usePathname()
  const { data: me } = useMe()
  const { mutate: savePlan } = useSend<{ timezone: string }>('PATCH', 'me')
  const { box, open } = useFinder()
  const page = [...PAGES, SETTINGS].find((p) => p.href === pathname)

  // UTC is only the starting value. Without this, the day would change at the wrong hour.
  const guess = me?.timezone === 'UTC'
  useEffect(() => {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
    if (guess && timeZone && timeZone !== 'UTC') savePlan({ timezone: timeZone })
  }, [guess, savePlan])

  return (
    <div className="flex min-h-screen flex-col pb-[4.5rem] lg:pb-0">
      <a
        href="#main"
        className="button-straw sr-only !absolute left-4 top-3 z-50 focus:not-sr-only focus:px-5 focus:py-3"
      >
        Skip the menu
      </a>
      <header className="bg-ink text-chalk on-dark relative z-30">
        <div className="mx-auto flex h-[4.25rem] w-full max-w-7xl items-center px-4 sm:px-8">
          <Logo href="/today" />
          <nav aria-label="Pages" className="ml-6 hidden self-end lg:flex">
            {PAGES.map((p) => (
              <Link
                key={p.href}
                href={p.href}
                aria-current={pathname === p.href ? 'page' : undefined}
                className={`flex min-h-[3.25rem] items-center whitespace-nowrap rounded-t-2xl px-3.5 font-bold transition-transform xl:px-4 ${pathname === p.href ? p.color : 'hover:bg-blue translate-y-1 hover:translate-y-0'}`}
              >
                {p.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <Points />
            <button
              onClick={open}
              aria-label="Find a page (Ctrl+K)"
              title="Find a page (Ctrl+K)"
              className="hover:bg-blue hidden size-11 place-items-center rounded-xl lg:grid"
            >
              <Search className="size-6" aria-hidden />
            </button>
            <Bell />
            <Link
              href="/settings"
              aria-label="Settings"
              aria-current={pathname === '/settings' ? 'page' : undefined}
              className="hover:bg-blue aria-[current]:bg-sky aria-[current]:text-ink -mr-2 grid size-11 place-items-center rounded-xl"
            >
              <Settings className="size-6" aria-hidden />
            </Link>
          </div>
        </div>
      </header>
      <main id="main" className={`flex-1 ${page?.color ?? 'bg-chalk text-ink'}`}>
        {trial && <TrialBar kind={me?.kind} />}
        <div className="pb-16">{children}</div>
      </main>
      <nav
        aria-label="Pages"
        className="bg-ink text-chalk on-dark fixed inset-x-0 bottom-0 z-40 grid h-[4.5rem] grid-cols-5 gap-1 p-1.5 lg:hidden"
      >
        {PAGES.slice(0, 4).map((p) => (
          <Link
            key={p.href}
            href={p.href}
            aria-current={pathname === p.href ? 'page' : undefined}
            className={`flex flex-col items-center justify-center rounded-xl text-sm font-bold leading-tight ${pathname === p.href ? p.color : ''}`}
          >
            <p.icon className="mb-0.5 size-5" aria-hidden />
            {p.label}
          </Link>
        ))}
        <button
          onClick={open}
          className="flex flex-col items-center justify-center rounded-xl text-sm font-bold leading-tight"
        >
          <Menu className="mb-0.5 size-5" aria-hidden />
          More
        </button>
      </nav>
      <Finder box={box} />
    </div>
  )
}
