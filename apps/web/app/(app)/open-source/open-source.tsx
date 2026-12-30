'use client'

import { useState } from 'react'
import { ArrowUpRight, MessageSquare, Star } from 'lucide-react'
import { Loaded } from '@/components/loaded'
import { useIssues } from '@/lib/api'
import { dateOf, plural } from '@/lib/format'
import { LANGUAGES, searchUrl, type Issue, type Language } from '@/lib/issues'

const TILES = ['bg-straw', 'bg-sky', 'bg-flame']

function Row({ issue, i }: { issue: Issue; i: number }) {
  return (
    <li className="rise flex" style={{ '--i': i } as React.CSSProperties}>
      <a
        href={issue.url}
        target="_blank"
        rel="noreferrer"
        className={`on-light text-ink group flex w-full flex-col rounded-3xl p-5 transition-transform duration-200 hover:-translate-y-1 ${TILES[i % 3]}`}
      >
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1 font-bold">
          <span className="break-all">{issue.repo}</span>
          {issue.stars !== null && (
            <span className="flex items-center gap-1">
              <Star className="size-4 fill-current" aria-hidden />
              {issue.stars.toLocaleString('en-US')}
              <span className="sr-only"> stars</span>
            </span>
          )}
        </span>
        <span className="mt-2 break-words text-xl font-bold leading-snug underline-offset-4 group-hover:underline">
          {issue.title.replaceAll('`', '')}
        </span>
        <span className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-4">
          {issue.labels.map((label) => (
            <span key={label} className="border-ink rounded-lg border-2 px-2 leading-snug">
              {label}
            </span>
          ))}
        </span>
        <span className="mt-3 flex flex-wrap items-center gap-x-4">
          <span className="flex items-center gap-1.5">
            <MessageSquare className="size-4" aria-hidden /> {plural(issue.comments, 'comment')}
          </span>
          <span>
            Opened {dateOf(issue.openedOn, { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
          <ArrowUpRight className="ml-auto size-6" aria-hidden />
        </span>
      </a>
    </li>
  )
}

export function OpenSource() {
  const [language, setLanguage] = useState<Language>('TypeScript')
  const query = useIssues(language)
  return (
    <div className="wrap on-dark pt-8">
      <h1 className="title">Fix something real</h1>
      <p className="mt-3 max-w-2xl text-lg">
        Well-known projects mark small jobs for newcomers. A merged fix is something to talk about
        in the interview. These are open, and nobody has taken them yet.
      </p>
      <fieldset className="my-6">
        <legend className="label">Your language</legend>
        <div className="flex flex-wrap gap-2">
          {LANGUAGES.map((name) => (
            <button
              key={name}
              aria-pressed={name === language}
              className="border-chalk aria-pressed:bg-straw aria-pressed:border-straw aria-pressed:text-ink min-h-12 rounded-xl border-[3px] px-5 font-bold transition-colors"
              onClick={() => setLanguage(name)}
            >
              {name}
            </button>
          ))}
        </div>
      </fieldset>
      <Loaded query={query}>
        {(issues) =>
          issues.length ? (
            <ul className="grid gap-4 md:grid-cols-2">
              {issues.map((issue, i) => (
                <Row key={issue.id} issue={issue} i={i} />
              ))}
            </ul>
          ) : (
            <p>These projects have no open jobs for newcomers right now.</p>
          )
        }
      </Loaded>
      <div className="bg-ink text-chalk on-dark mt-8 grid gap-6 rounded-3xl p-5 sm:p-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <div>
          <h2 className="text-3xl">How to start</h2>
          <p className="mt-2 max-w-2xl">
            Read the comments first. Then write one line that you want to try it, wait for a yes,
            and only then start. Otherwise two people may do the same work.
          </p>
        </div>
        <a href={searchUrl(language)} target="_blank" rel="noreferrer" className="button-straw">
          More on GitHub <ArrowUpRight className="size-5" aria-hidden />
        </a>
      </div>
    </div>
  )
}
