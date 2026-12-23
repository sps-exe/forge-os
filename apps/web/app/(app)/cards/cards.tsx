'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowUpRight, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { nextInterval, REVIEW_STEPS } from '@forge/shared'
import { Loaded } from '@/components/loaded'
import { useCards, useSend } from '@/lib/api'
import { dateOf } from '@/lib/format'

type Card = NonNullable<ReturnType<typeof useCards>['data']>['due'][number]

const inDays = (count: number) => (count === 1 ? 'tomorrow' : `in ${count} days`)

function Review({ card, left }: { card: Card; left: number }) {
  const [open, setOpen] = useState(false)
  const review = useSend<{ id: string; remembered: boolean }, { intervalDays: number }>(
    'PATCH',
    'cards',
  )
  const answer = (remembered: boolean) =>
    review.mutate(
      { id: card.id, remembered },
      {
        onSuccess: ({ intervalDays }) =>
          toast(`Saved. ${card.title} comes back ${inDays(intervalDays)}.`),
      },
    )

  return (
    <div className="bg-ink text-page on-ink rounded-md p-5 sm:p-8">
      <p className="font-bold">{left === 1 ? 'Last card for today' : `${left} cards for today`}</p>
      <h2 className="mt-1 break-words text-2xl sm:text-4xl">{card.title}</h2>
      <p className="mt-2 text-lg">
        {card.topic}, {card.difficulty.toLowerCase()}
      </p>
      {!open ? (
        <>
          <p className="mt-6 max-w-xl text-lg">
            How would you solve it? Say the steps, then check.
          </p>
          <button className="button-page mt-4" onClick={() => setOpen(true)}>
            Check my notes
          </button>
        </>
      ) : (
        <>
          <p className="border-page mt-6 max-w-2xl whitespace-pre-wrap break-words border-l-4 pl-4 text-lg">
            {card.notes || 'You did not write a note for this one. Open the problem to check.'}
          </p>
          {card.solutionUrl && (
            <a href={card.solutionUrl} target="_blank" rel="noreferrer" className="link mt-2">
              Open the problem <ArrowUpRight className="size-5" aria-hidden />
            </a>
          )}
          <p className="mt-4 text-lg font-bold">Did you remember it?</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              className="button-page"
              disabled={review.isPending}
              onClick={() => answer(true)}
            >
              Yes, show it {inDays(nextInterval(card.intervalDays, true))}
            </button>
            <button
              className="button-line"
              disabled={review.isPending}
              onClick={() => answer(false)}
            >
              No, show it tomorrow
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function NewCard({ onDone }: { onDone: () => void }) {
  const add = useSend<Record<string, FormDataEntryValue>>('POST', 'cards')
  return (
    <form
      className="max-w-2xl space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        add.mutate(Object.fromEntries(new FormData(event.currentTarget)), {
          onSuccess: () => {
            toast('Card saved. It comes back tomorrow.')
            onDone()
          },
        })
      }}
    >
      <p>Problems from your plan get a card by themselves. Use this for anything else.</p>
      <label className="block">
        <span className="label">Name</span>
        <input
          name="title"
          className="field"
          maxLength={120}
          placeholder="How a hash map works"
          required
          autoFocus
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">Topic</span>
          <input name="topic" className="field" maxLength={64} placeholder="Hash maps" required />
        </label>
        <label className="block">
          <span className="label">How hard is it?</span>
          <select name="difficulty" className="field" defaultValue="Medium">
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
        </label>
      </div>
      <label className="block">
        <span className="label">What you want to remember</span>
        <textarea name="notes" className="field" rows={4} maxLength={1000} />
      </label>
      <label className="block">
        <span className="label">Link, if there is one</span>
        <input
          name="solutionUrl"
          type="url"
          className="field"
          maxLength={500}
          placeholder="https://"
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <button className="button-ink" disabled={add.isPending}>
          Save card
        </button>
        <button type="button" className="button-line" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  )
}

function Later({ cards }: { cards: Card[] }) {
  const remove = useSend<{ id: string }>('DELETE', 'cards')
  const [all, setAll] = useState(false)
  return (
    <>
      <ul className="rows mt-3">
        {(all ? cards : cards.slice(0, 5)).map((card) => (
          <li key={card.id} className="flex items-center gap-4">
            <div className="min-w-0 flex-1 leading-snug">
              <p className="break-words font-bold">{card.title}</p>
              <p>Comes back on {dateOf(card.dueDay)}</p>
            </div>
            <button
              className="link shrink-0"
              aria-label={`Remove ${card.title}`}
              disabled={remove.isPending}
              onClick={() => {
                if (confirm(`Remove the card "${card.title}"? This cannot be undone.`))
                  remove.mutate({ id: card.id })
              }}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      {!all && cards.length > 5 && (
        <button className="link mt-2" onClick={() => setAll(true)}>
          Show all {cards.length} cards
        </button>
      )}
    </>
  )
}

function Steps() {
  return (
    <section className="mt-12 max-w-2xl">
      <h2 className="text-xl">When a card comes back</h2>
      <ol className="mt-4 grid grid-cols-5 gap-1 text-center">
        {REVIEW_STEPS.map((step, i) => (
          <li key={step} className="flex flex-col justify-end">
            <span className="bg-brick rounded-t-md" style={{ height: 12 + i * 16 }} />
            <span className="bg-ink text-page font-poster rounded-b-md py-2 text-lg leading-tight">
              {step}
            </span>
            <span className="mt-1">{step === 1 ? 'day' : 'days'}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3">
        Each time you remember a card, it waits longer. If you forget it, it starts again from one
        day.
      </p>
    </section>
  )
}

export function Cards() {
  const query = useCards()
  const [adding, setAdding] = useState(false)

  return (
    <div className="wrap pt-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl sm:text-4xl">{adding ? 'New card' : 'Remember what you solved'}</h1>
        {!adding && (
          <button className="button-line" onClick={() => setAdding(true)}>
            <Plus className="size-5" aria-hidden /> New card
          </button>
        )}
      </div>
      {adding ? (
        <NewCard onDone={() => setAdding(false)} />
      ) : (
        <Loaded query={query}>
          {({ due, later }) => (
            <>
              {due[0] && (
                <Review
                  key={`${due[0].id}-${due[0].reviewCount}`}
                  card={due[0]}
                  left={due.length}
                />
              )}
              {!due.length && (
                <>
                  <p className="mb-4 max-w-xl text-lg">
                    {later.length
                      ? 'No cards to review today. The next ones are below.'
                      : 'You have no cards yet. Finish a problem and it turns into a card.'}
                  </p>
                  <Link href="/today" className="button-ink">
                    Back to today
                  </Link>
                </>
              )}
              {later.length > 0 && (
                <>
                  <h2 className="mt-10 text-xl">Coming later</h2>
                  <Later cards={later} />
                </>
              )}
              <Steps />
            </>
          )}
        </Loaded>
      )}
    </div>
  )
}
