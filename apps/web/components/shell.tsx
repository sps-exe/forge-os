'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useEffect } from 'react'
import { Calendar, ChartNoAxesColumn, Hammer, Layers, Settings } from 'lucide-react'
import { toast } from 'sonner'
import { useMe, useRefresh, useSend } from '@/lib/api'
import { startEmpty } from '@/lib/trial-store'
import { Logo } from './logo'

const PAGES = [
  { href: '/today', label: 'Today', icon: Hammer },
  { href: '/cards', label: 'Cards', icon: Layers },
  { href: '/contests', label: 'Contests', icon: Calendar },
  { href: '/progress', label: 'Progress', icon: ChartNoAxesColumn },
]

function TrialBar({ kind }: { kind?: string }) {
  const refresh = useRefresh()
  const sample = kind === 'sample'
  return (
    <div className="bg-steel">
      <div className="wrap flex flex-wrap items-center gap-x-5 leading-snug">
        <p className="py-2">
          {sample ? (
            <>
              <b>This is sample data.</b> Press anything you like.
            </>
          ) : (
            <>
              <b>Saved in this browser only.</b> Sign in to use it on your other devices.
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
                toast('Your own plan is ready to set up.')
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

export function Shell({ trial, children }: { trial: boolean; children: React.ReactNode }) {
  const pathname = usePathname()
  const { data: me } = useMe()
  const { mutate: savePlan } = useSend<{ timezone: string }>('PATCH', 'me')

  // UTC is only the starting value. Without this, the day would change at the wrong hour.
  const guess = me?.timezone === 'UTC'
  useEffect(() => {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
    if (guess && timeZone && timeZone !== 'UTC') savePlan({ timezone: timeZone })
  }, [guess, savePlan])

  return (
    <div className="flex min-h-screen flex-col pb-16 md:pb-0">
      <header className="bg-ink text-page on-ink">
        <div className="wrap flex h-16 items-center">
          <Logo href="/today" />
          <nav aria-label="Pages" className="ml-8 hidden gap-1 md:flex">
            {PAGES.map((page) => (
              <Link
                key={page.href}
                href={page.href}
                aria-current={pathname === page.href ? 'page' : undefined}
                className="hover:bg-soot aria-[current]:bg-page aria-[current]:text-ink flex min-h-11 items-center rounded-md px-4 font-bold"
              >
                {page.label}
              </Link>
            ))}
          </nav>
          <Link
            href="/settings"
            aria-label="Settings"
            aria-current={pathname === '/settings' ? 'page' : undefined}
            className="hover:bg-soot aria-[current]:bg-page aria-[current]:text-ink -mr-2 ml-auto grid size-11 place-items-center rounded-md"
          >
            <Settings className="size-6" aria-hidden />
          </Link>
        </div>
      </header>
      {trial && <TrialBar kind={me?.kind} />}
      <main className="flex-1 pb-14">{children}</main>
      <nav
        aria-label="Pages"
        className="bg-ink text-page on-ink fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-4 md:hidden"
      >
        {PAGES.map((page) => (
          <Link
            key={page.href}
            href={page.href}
            aria-current={pathname === page.href ? 'page' : undefined}
            className="aria-[current]:bg-page aria-[current]:text-ink flex flex-col items-center justify-center text-sm font-bold leading-tight"
          >
            <page.icon className="mb-0.5 size-5" aria-hidden />
            {page.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
