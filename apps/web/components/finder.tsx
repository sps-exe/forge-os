'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { PAGES, SETTINGS } from '@/lib/pages'

const ALL = [...PAGES, SETTINGS]

/** The menu with every page. Ctrl+K opens it, and typing narrows it down. */
export function useFinder() {
  const box = useRef<HTMLDialogElement>(null)
  const open = () => box.current?.open || box.current?.showModal()

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey)) return
      event.preventDefault()
      if (box.current?.open) box.current.close()
      else box.current?.showModal()
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [])
  return { box, open }
}

export function Finder({ box }: { box: React.RefObject<HTMLDialogElement | null> }) {
  const router = useRouter()
  const [text, setText] = useState('')
  const [at, setAt] = useState(0)
  const words = text.toLowerCase().trim()
  const found = ALL.filter((p) => `${p.label} ${p.words}`.toLowerCase().includes(words))
  const go = (href: string) => {
    box.current?.close()
    router.push(href)
  }

  return (
    <dialog
      ref={box}
      aria-label="Go to a page"
      className="on-light text-ink bg-chalk m-auto w-[calc(100%-2rem)] max-w-lg rounded-3xl p-0 sm:mt-28"
      onClose={() => {
        setText('')
        setAt(0)
      }}
      onClick={(event) => event.target === event.currentTarget && box.current?.close()}
    >
      <form
        className="p-4 sm:p-5"
        onSubmit={(event) => {
          event.preventDefault()
          if (found[at]) go(found[at].href)
        }}
        onKeyDown={(event) => {
          const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
          if (!step || !found.length) return
          event.preventDefault()
          setAt((at + step + found.length) % found.length)
        }}
      >
        <label className="relative block">
          <span className="sr-only">Where do you want to go?</span>
          <Search className="absolute left-3.5 top-3.5 size-5" aria-hidden />
          <input
            className="field pl-11"
            placeholder="Where do you want to go?"
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setAt(0)
            }}
          />
        </label>
        <ul className="mt-3 grid gap-1.5">
          {found.map((page, i) => (
            <li key={page.href}>
              <button
                type="button"
                onClick={() => go(page.href)}
                onMouseEnter={() => setAt(i)}
                className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left font-bold ${i === at ? 'bg-ink text-chalk' : ''}`}
              >
                <span className={`grid size-9 place-items-center rounded-lg ${page.color}`}>
                  <page.icon className="size-5" aria-hidden />
                </span>
                {page.label}
              </button>
            </li>
          ))}
          {!found.length && <li className="py-3">There is no page like that.</li>}
        </ul>
      </form>
    </dialog>
  )
}
