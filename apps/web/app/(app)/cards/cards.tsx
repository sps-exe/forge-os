'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowUpRight, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { daysBetween, heatOf, nextInterval, type Day } from '@forge/shared'
import { FollowACard } from '@/components/follow-a-card'
import { HeatBar } from '@/components/heat'
import { Loaded } from '@/components/loaded'
import { useCards, useSend } from '@/lib/api'
import { useDraft } from '@/lib/draft'
import { show, useKeepFocus } from '@/lib/focus'
import { dateOf, plural } from '@/lib/format'
import { ReviewTrack } from './review-track'

type Card = NonNullable<ReturnType<typeof useCards>['data']>['due'][number]

const inDays = (count: number) => (count === 1 ? 'tomorrow' : `in ${count} days`)

interface Answered {
  card: Card
  remembered: boolean
  intervalDays: number
}

function RemoveCard({ card }: { card: Card }) {
  const remove = useSend<{ id: string }>('DELETE', 'cards')
  return (
    <button
      className="link shrink-0"
      aria-label={`Remove ${card.title}`}
      disabled={remove.isPending}
      onClick={() => {
        if (confirm(`Remove the card "${card.title}"? This cannot be undone.`))
          remove.mutate({ id: card.id })
      }}
    >
      Remove this card
    </button>
  )
}

function Review({
  card,
  left,
  onAnswer,
}: {
  card: Card
  left: number
  onAnswer: (answered: Answered) => void
}) {
  const [open, setOpen] = useState(false)
  const box = useKeepFocus<HTMLDivElement>(open)
  const review = useSend<{ id: string; remembered: boolean }, { intervalDays: number }>(
    'PATCH',
    'cards',
  )
  const answer = (remembered: boolean) =>
    review.mutate(
      { id: card.id, remembered },
      { onSuccess: ({ intervalDays }) => onAnswer({ card, remembered, intervalDays }) },
    )

  const face = 'face col-start-1 row-start-1 rounded-3xl p-5 sm:p-9'
  return (
    <div ref={box} tabIndex={-1} className="turn rise mx-auto max-w-2xl outline-none">
      <div className="grid" style={{ transform: open ? 'rotateY(180deg)' : 'none' }}>
        <div
          className={`${face} bg-ink text-chalk on-dark border-sky flex flex-col items-center border-[6px] text-center`}
          inert={open}
        >
          {/* Five cold blocks: this card has cooled down all the way. */}
          <span className="mb-4">
            <HeatBar heat={0} label="This card has gone cold" />
          </span>
          <p className="font-bold">
            {left === 1 ? 'Last card for today' : `${left} cards for today`}
          </p>
          <h2 className="mt-2 break-words text-4xl sm:text-6xl">{card.title}</h2>
          <p className="mt-2 text-lg">
            {card.topic}, {card.difficulty.toLowerCase()}
          </p>
          <p className="mt-5 max-w-xl text-lg">
            How would you solve it? Say the steps, then check.
          </p>
          <button className="button-straw mt-4" onClick={() => setOpen(true)}>
            Turn it over
          </button>
        </div>
        <div
          className={`${face} on-light bg-chalk text-ink`}
          style={{ transform: 'rotateY(180deg)' }}
          inert={!open}
        >
          <h2 className="break-words text-3xl">{card.title}</h2>
          <p className="border-red mt-4 max-w-2xl whitespace-pre-wrap break-words border-l-[6px] pl-4 text-lg">
            {card.notes || 'You did not write a note for this one. Open the problem to check.'}
          </p>
          {card.solutionUrl && (
            <a href={card.solutionUrl} target="_blank" rel="noreferrer" className="link mt-2">
              Open the problem <ArrowUpRight className="size-5" aria-hidden />
            </a>
          )}
          <p className="mt-4 text-lg font-bold">Did you remember it?</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button className="button-red" disabled={review.isPending} onClick={() => answer(true)}>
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
          <div className="mt-2">
            <RemoveCard card={card} />
          </div>
        </div>
      </div>
    </div>
  )
}

/** Shows what the answer did to the card before the next one comes. */
function Result({
  answered: { card, remembered, intervalDays },
  left,
  onNext,
}: {
  answered: Answered
  left: number
  onNext: () => void
}) {
  const same = card.intervalDays === intervalDays
  return (
    <div role="status" className="bg-ink text-chalk on-dark rounded-3xl p-5 sm:p-9">
      <p className="font-bold">{card.title}</p>
      <h2 className="mb-5 mt-1 text-4xl sm:text-6xl">
        {remembered ? 'You remembered it' : 'You forgot it, that is fine'}
      </h2>
      <ReviewTrack from={card.intervalDays} to={intervalDays} />
      <p className="mt-5 max-w-xl text-lg">
        {same
          ? `The card stays at ${plural(intervalDays, 'day')}.`
          : `The card moved ${remembered ? 'up' : 'back'} from ${plural(card.intervalDays, 'day')} to ${plural(intervalDays, 'day')}.`}{' '}
        You see it again {inDays(intervalDays)}.
      </p>
      <dl className="mt-4 grid max-w-3xl gap-4 leading-snug sm:grid-cols-2">
        <div>
          <dt className="font-bold">Why</dt>
          <dd>
            {remembered
              ? 'Each time you remember something, it fades more slowly. So the next look can wait longer.'
              : 'Something you forgot fades fast. A look tomorrow brings it back with little work.'}
          </dd>
        </div>
        <div>
          <dt className="font-bold">Without this</dt>
          <dd>
            {remembered
              ? 'You would review everything every day, and have no time left for new problems.'
              : 'You would find out in the interview that it is gone.'}
          </dd>
        </div>
      </dl>
      {left ? (
        <button className="button-straw mt-5" onClick={onNext} autoFocus>
          Next card
        </button>
      ) : (
        <Link href="/today" className="button-straw mt-5">
          All cards done, back to today
        </Link>
      )}
    </div>
  )
}

const DRAFT = 'forge-new-card'

function NewCard({ onDone }: { onDone: () => void }) {
  const add = useSend<Record<string, FormDataEntryValue>>('POST', 'cards')
  const [draft, keep] = useDraft(DRAFT)
  const typed: Record<string, string> = draft ? JSON.parse(draft) : {}
  const done = () => {
    keep('')
    onDone()
  }
  return (
    <form
      className="max-w-2xl space-y-4"
      onInput={(event) =>
        keep(JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))))
      }
      onSubmit={(event) => {
        event.preventDefault()
        add.mutate(Object.fromEntries(new FormData(event.currentTarget)), {
          onSuccess: () => {
            toast('Card saved. It comes back tomorrow.')
            done()
          },
        })
      }}
    >
      <p>Problems from your plan get a card by themselves. Use this for anything else.</p>
      <label className="block">
        <span className="label">Name</span>
        <input
          name="title"
          defaultValue={typed.title}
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
          <input
            name="topic"
            defaultValue={typed.topic}
            className="field"
            maxLength={64}
            placeholder="Hash maps"
            required
          />
        </label>
        <label className="block">
          <span className="label">How hard is it?</span>
          <select name="difficulty" className="field" defaultValue={typed.difficulty || 'Medium'}>
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
        </label>
      </div>
      <label className="block">
        <span className="label">What you want to remember</span>
        <textarea
          name="notes"
          defaultValue={typed.notes}
          className="field"
          rows={4}
          maxLength={1000}
        />
      </label>
      <label className="block">
        <span className="label">Link, if there is one</span>
        <input
          name="solutionUrl"
          defaultValue={typed.solutionUrl}
          type="url"
          className="field"
          maxLength={500}
          placeholder="https://"
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <button className="button-red" disabled={add.isPending}>
          Save card
        </button>
        <button type="button" className="button-line" onClick={done}>
          Cancel
        </button>
      </div>
    </form>
  )
}

function Later({ cards, today }: { cards: Card[]; today: Day }) {
  const [all, setAll] = useState(false)
  const list = useKeepFocus<HTMLUListElement>(`${cards.length} ${all}`)
  return (
    <>
      <ul ref={list} tabIndex={-1} className="rows outline-none">
        {(all ? cards : cards.slice(0, 5)).map((card) => (
          <li key={card.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:flex-nowrap">
            <HeatBar
              heat={heatOf(daysBetween(today, card.dueDay), card.intervalDays)}
              label={`${plural(daysBetween(today, card.dueDay), 'day')} of ${card.intervalDays} left`}
            />
            <div className="min-w-40 flex-1 leading-snug">
              <p className="break-words font-bold">{card.title}</p>
              <p>
                Comes back {inDays(daysBetween(today, card.dueDay))}, on {dateOf(card.dueDay)}
              </p>
              {(card.notes || card.solutionUrl) && (
                <details>
                  <summary className="link cursor-pointer">Read the card</summary>
                  <p className="whitespace-pre-wrap break-words">{card.notes}</p>
                  {card.solutionUrl && (
                    <a href={card.solutionUrl} target="_blank" rel="noreferrer" className="link">
                      Open the problem <ArrowUpRight className="size-5" aria-hidden />
                    </a>
                  )}
                </details>
              )}
            </div>
            <RemoveCard card={card} />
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

export function Cards() {
  const query = useCards()
  const [adding, setAdding] = useState(false)
  // A half-written card opens its form again.
  const [draft] = useDraft(DRAFT)
  useEffect(() => {
    if (draft) setAdding(true)
  }, [draft])
  const [answered, setAnswered] = useState<Answered | null>(null)
  const opener = useKeepFocus<HTMLButtonElement>(adding)
  const box = useKeepFocus<HTMLDivElement>(`${answered?.card.id} ${query.data?.due[0]?.id}`)
  // On a small screen the next part can start above the pressed button.
  useEffect(() => {
    if (box.current && box.current.getBoundingClientRect().top < 0) show(box.current, 'start')
  }, [answered, box])

  return (
    <div className="wrap pt-8">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <h1 className="title">{adding ? 'New card' : 'Look again before it goes cold'}</h1>
        {!adding && (
          <button ref={opener} className="button-line" onClick={() => setAdding(true)}>
            <Plus className="size-5" aria-hidden /> New card
          </button>
        )}
      </div>
      {adding ? (
        <div className="tile max-w-3xl">
          <NewCard onDone={() => setAdding(false)} />
        </div>
      ) : (
        <Loaded query={query}>
          {({ due, later, day }) => (
            <>
              {(answered || due[0]) && (
                <div ref={box} tabIndex={-1} className="scroll-mt-4 outline-none">
                  {answered ? (
                    <Result
                      answered={answered}
                      left={due.length}
                      onNext={() => setAnswered(null)}
                    />
                  ) : (
                    due[0] && (
                      <Review
                        key={due[0].id}
                        card={due[0]}
                        left={due.length}
                        onAnswer={setAnswered}
                      />
                    )
                  )}
                </div>
              )}
              {!due.length && !answered && (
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
                <section className="tile mt-8">
                  <h2 className="text-4xl">Still warm</h2>
                  <p className="mb-3 mt-1">
                    A card is hot right after you look at it, and cools a little every day. When it
                    is blue, it comes back.
                  </p>
                  <Later cards={later} today={day} />
                </section>
              )}
              <section className="tile mt-8" aria-labelledby="follow">
                <h2 id="follow" className="text-4xl">
                  Play one card forward
                </h2>
                <p className="mb-6 mt-1 max-w-2xl">
                  Remember it, and it stays warm longer. Forget it once, and it starts again. Try
                  both: this does not change your own cards.
                </p>
                <FollowACard />
              </section>
            </>
          )}
        </Loaded>
      )}
    </div>
  )
}
