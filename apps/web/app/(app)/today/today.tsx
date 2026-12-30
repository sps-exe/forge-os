'use client'

import Link from 'next/link'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Check, Plus, Undo2 } from 'lucide-react'
import { firstInterval, XP, type TaskStatus } from '@forge/shared'
import { Loaded } from '@/components/loaded'
import { Note, type Told } from '@/components/note'
import { PlanForm } from '@/components/plan-form'
import { Smithy } from '@/components/smithy'
import { Stations } from '@/components/stations'
import { useCards, useContests, useMe, useSend, useTasks, type Answer } from '@/lib/api'
import { useDraft } from '@/lib/draft'
import { explain } from '@/lib/explain'
import { show, useKeepFocus } from '@/lib/focus'
import { dateOf, plural, startsAt } from '@/lib/format'
import { Why } from './why'

type Data = Extract<Answer<'tasks'>, { ready: true }>
type Task = Data['tasks'][number]

/** Says what the last action did. `undo` takes back "I know this one". */
type Tell = (told: Told | null, undo?: () => void) => void
const TellContext = createContext<Tell>(() => {})
const useTell = () => useContext(TellContext)

/** A new problem lands under the finger that asked for it, so its buttons wait for a moment. */
function useSettled() {
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), 500)
    return () => clearTimeout(timer)
  }, [])
  return settled
}

const useMove = () => useSend<{ id: string; status: TaskStatus }>('PATCH', 'tasks')

function HowDidItGo({ task, onCancel }: { task: Task; onCancel?: () => void }) {
  const [notes, setNotes] = useDraft(`forge-note-${task.id}`)
  const tell = useTell()
  const { data: tasks } = useTasks()
  const { data: cards } = useCards()
  const solve = useSend<{ id: string; confident: boolean; notes: string }>('POST', 'tasks/solve')
  const save = (confident: boolean) =>
    solve.mutate(
      { id: task.id, confident, notes },
      {
        onSuccess: () => {
          setNotes('')
          if (!tasks) return
          const old = [...(cards?.due ?? []), ...(cards?.later ?? [])]
          const hadCard = old.some((c) => c.solutionUrl === task.url)
          const wait = firstInterval(confident)
          tell(explain.solved(task.title, confident, tasks.day, wait, hadCard))
        },
      },
    )
  return (
    <div className="mt-5 max-w-xl">
      <label className="block">
        <span className="label">What was the trick? One line is enough.</span>
        <textarea
          className="field"
          rows={2}
          maxLength={1000}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="You can leave this empty."
        />
      </label>
      <p className="mt-4 font-bold">How did it go?</p>
      <div className="mt-2 flex flex-wrap gap-3">
        <button className="button-straw" disabled={solve.isPending} onClick={() => save(true)}>
          I solved it myself
        </button>
        <button className="button-straw" disabled={solve.isPending} onClick={() => save(false)}>
          I needed help
        </button>
        {onCancel && (
          <button className="link px-1" onClick={onCancel}>
            Not yet
          </button>
        )}
      </div>
      <p className="mt-4">
        It becomes a card. It comes back in {firstInterval(true)} days if you solved it yourself, or
        tomorrow if you needed help.
      </p>
    </div>
  )
}

function ProblemNow({ task }: { task: Task }) {
  const [finished, setFinished] = useState(false)
  const tell = useTell()
  const know = useSend<{ id: string; slug: string }>('POST', 'tasks/know')
  const undo = useSend<{ id: string; slug: string }>('DELETE', 'tasks/know')
  const move = useMove()
  const settled = useSettled()
  const box = useKeepFocus<HTMLDivElement>(finished)
  const { problem, reason } = task
  if (!problem) return null

  const skipKnown = () => {
    const known = { id: task.id, slug: problem.slug }
    know.mutate(known, {
      onSuccess: () =>
        tell(explain.known(problem.title), () =>
          undo.mutate(known, { onSuccess: () => tell(explain.unknown(problem.title)) }),
        ),
    })
  }

  return (
    <div ref={box} tabIndex={-1} className="outline-none">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-bold">
        Solve this now <Reward points={XP.problem} />
      </p>
      <h2 className="mt-1 break-words text-3xl sm:mt-2 sm:text-6xl">{problem.title}</h2>
      <p className="mt-1 sm:mt-2 sm:text-lg">
        {problem.level}. Problem {reason?.number} of 6 in {problem.topic.toLowerCase()}.
      </p>
      {task.seenOnLeetCode && (
        <p className="mt-4 text-lg font-bold">
          LeetCode shows that you solved this one. Well done.
        </p>
      )}
      {finished || task.seenOnLeetCode ? (
        <HowDidItGo
          task={task}
          onCancel={task.seenOnLeetCode ? undefined : () => setFinished(false)}
        />
      ) : (
        <>
          <div className="mt-3 flex flex-wrap gap-3 sm:mt-5">
            <a href={task.url!} target="_blank" rel="noreferrer" className="button-straw">
              Open on LeetCode <ArrowUpRight className="size-5" aria-hidden />
            </a>
            <button className="button-line" onClick={() => setFinished(true)}>
              <Check className="size-5" aria-hidden /> I finished it
            </button>
          </div>
          <ol className="mt-5 grid max-w-2xl gap-2 leading-snug sm:grid-cols-3 sm:gap-4">
            {[
              'Open it and try for 30 minutes.',
              'Stuck? Read a solution, close it, write it yourself.',
              'Come back here and press "I finished it".',
            ].map((step, i) => (
              <li key={step} className="flex gap-2.5 sm:block">
                <span className="font-poster text-straw text-2xl font-black leading-none">
                  {i + 1}
                </span>
                <span className="sm:mt-1 sm:block">{step}</span>
              </li>
            ))}
          </ol>
          <div className="mt-3 flex flex-wrap gap-x-6">
            <button className="link" disabled={know.isPending || !settled} onClick={skipKnown}>
              I know this one, show another
            </button>
            <button
              className="link"
              disabled={move.isPending || !settled}
              onClick={() =>
                move.mutate(
                  { id: task.id, status: 'SKIPPED' },
                  { onSuccess: () => tell(explain.skipped(task.title)) },
                )
              }
            >
              Skip today
            </button>
          </div>
        </>
      )}
    </div>
  )
}

const Reward = ({ points }: { points: number }) => (
  <span className="bg-blue rounded-lg px-2.5 py-0.5">+{points} points</span>
)

function OtherNow({ task, due, then }: { task: Task; due: number; then?: string }) {
  const move = useMove()
  const tell = useTell()
  if (task.type === 'REVISION')
    return (
      <>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-bold">
          Start with this <Reward points={XP.task} />
        </p>
        <h2 className="mt-1 text-3xl sm:mt-2 sm:text-6xl">
          Review {due ? plural(due, 'card') : 'your cards'}
        </h2>
        <Link href="/cards" className="button-straw mt-3 sm:mt-5">
          Review now
        </Link>
        <p className="mt-4 max-w-xl">Old problems, so you do not forget them.</p>
        {then && (
          <p className="mt-2 break-words text-lg">
            Then solve: <b>{then}</b>
          </p>
        )}
      </>
    )
  const question = task.type === 'INTERVIEW_QUESTION'
  const site = SITE[task.type]
  return (
    <>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-bold">
        {question ? 'Answer this out loud' : site ? `Do this on ${site}` : 'Do this now'}{' '}
        <Reward points={XP.task} />
      </p>
      <h2 className="mt-2 break-words text-3xl sm:text-5xl">{task.title}</h2>
      {question && (
        <p className="mt-3 max-w-xl">
          Take two minutes, as if someone asked you. For a story, say what happened, what you did,
          and how it ended.
        </p>
      )}
      {site && (
        <p className="mt-3 max-w-xl">
          It ticks itself once {site} shows the work. That can take a few minutes. You can also tick
          it by hand.
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        {task.url && (
          <a href={task.url} target="_blank" rel="noreferrer" className="button-straw">
            Open it <ArrowUpRight className="size-5" aria-hidden />
          </a>
        )}
        <button
          className={task.url ? 'button-line' : 'button-straw'}
          disabled={move.isPending}
          onClick={() =>
            move.mutate(
              { id: task.id, status: 'COMPLETED' },
              { onSuccess: () => tell(explain.done(task.type)) },
            )
          }
        >
          <Check className="size-5" aria-hidden /> {question ? 'I answered it' : 'I did it'}
        </button>
        <button
          className="link px-1"
          disabled={move.isPending}
          onClick={() =>
            move.mutate(
              { id: task.id, status: 'SKIPPED' },
              { onSuccess: () => tell(explain.skipped(task.title)) },
            )
          }
        >
          Skip today
        </button>
      </div>
    </>
  )
}

const KIND: Record<string, string> = {
  LEETCODE_DAILY: 'LeetCode problem',
  REVISION: 'Cards',
  INTERVIEW_QUESTION: 'Interview question',
  CODEFORCES_PRACTICE: 'Codeforces problem',
  GITHUB_CONTRIBUTION: 'GitHub contribution',
}

/** The tasks a coding site can prove by itself. */
const SITE: Record<string, string> = {
  CODEFORCES_PRACTICE: 'Codeforces',
  GITHUB_CONTRIBUTION: 'GitHub',
}

function Row({ task, onPick }: { task: Task; onPick: () => void }) {
  const move = useMove()
  const tell = useTell()
  const { status } = task
  return (
    <li className="flex items-center gap-4">
      <span
        aria-hidden
        className={`border-ink grid size-8 shrink-0 place-items-center rounded-lg border-[3px] ${status === 'COMPLETED' ? 'bg-ink text-straw' : ''}`}
      >
        {status === 'COMPLETED' && <Check className="stamp size-5" strokeWidth={4} />}
      </span>
      <div className="min-w-0 flex-1 leading-snug">
        <p className="break-words font-bold">{task.title}</p>
        <p>
          {KIND[task.type] ?? 'My own task'}
          {status === 'COMPLETED' && (task.proven ? `, seen on ${SITE[task.type]}` : ', done')}
          {status === 'SKIPPED' && ', skipped'}
        </p>
      </div>
      {status === 'PENDING' ? (
        <button
          className="link shrink-0"
          onClick={onPick}
          aria-label={`Do this now: ${task.title}`}
        >
          Do it now
        </button>
      ) : (
        task.type !== 'REVISION' &&
        !(task.proven && status === 'COMPLETED') && (
          <button
            className="link shrink-0"
            aria-label={`Undo: ${task.title}`}
            disabled={move.isPending}
            onClick={() =>
              move.mutate(
                { id: task.id, status: 'PENDING' },
                { onSuccess: () => tell(explain.undone(task.title)) },
              )
            }
          >
            <Undo2 className="size-5" aria-hidden /> Undo
          </button>
        )
      )}
    </li>
  )
}

function AddTask() {
  const [open, setOpen] = useState(false)
  const opener = useKeepFocus<HTMLButtonElement>(open)
  const add = useSend<Record<string, FormDataEntryValue>>('POST', 'tasks')
  const tell = useTell()

  if (!open)
    return (
      <button ref={opener} className="link" onClick={() => setOpen(true)}>
        <Plus className="size-5" aria-hidden /> Add my own task
      </button>
    )
  return (
    <form
      className="mt-3 w-full max-w-xl space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        const values = Object.fromEntries(new FormData(event.currentTarget))
        add.mutate(values, {
          onSuccess: () => {
            setOpen(false)
            tell(explain.added(String(values.title).trim()))
          },
        })
      }}
    >
      <label className="block">
        <span className="label">What else do you want to do today?</span>
        <input
          name="title"
          className="field"
          maxLength={120}
          placeholder="Read about binary search"
          required
          autoFocus
        />
      </label>
      <label className="block">
        <span className="label">Link, if there is one</span>
        <input name="url" type="url" className="field" maxLength={500} placeholder="https://" />
      </label>
      <div className="flex flex-wrap gap-3">
        <button className="button-ink" disabled={add.isPending}>
          Add task
        </button>
        <button type="button" className="button-line" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  )
}

function headline(left: number, done: number) {
  if (left === 0) return done ? "Today's link is on the chain" : 'Nothing left for today'
  if (done === 0) return "Let's make today's link"
  return left === 1 ? 'One more to close the link' : `${left} more to close the link`
}

function List({ data, due }: { data: Data; due: number }) {
  const [picked, setPicked] = useState('')
  const [note, setNote] = useState<{ told: Told; undo?: () => void } | null>(null)
  const tell: Tell = (told, undo) => setNote(told && { told, undo })
  const another = useSend<void>('POST', 'tasks/another')
  const active = data.tasks.filter((t) => t.status !== 'SKIPPED')
  const waiting = active.filter((t) => t.status === 'PENDING')
  const now = waiting.find((t) => t.id === picked) ?? waiting[0]
  const others = data.tasks.filter((t) => t.id !== now?.id)
  const done = active.length - waiting.length
  const noteBox = useRef<HTMLDivElement>(null)
  const doneBefore = useRef(done)
  // A finished task is a hammer blow, so the anvil has to be in view. Other notes only need reading.
  useEffect(() => {
    if (done > doneBefore.current) show(document.getElementById('forge'), 'start')
    else if (note) show(noteBox.current)
    doneBefore.current = done
  }, [done, note])
  const box = useKeepFocus<HTMLDivElement>(
    `${now?.id} ${data.tasks.map((t) => t.title + t.status).join()}`,
  )

  return (
    <TellContext.Provider value={tell}>
      <div ref={box} tabIndex={-1} className="outline-none">
        <h1 className="text-3xl sm:text-6xl">{headline(waiting.length, done)}</h1>
        {data.streak.atRisk && (
          <p className="mt-3 max-w-xl text-lg">
            You missed yesterday. That was your rest day, so your chain still holds. Do one thing
            today to keep it.
          </p>
        )}
        <div ref={noteBox} className={note ? 'mt-6 scroll-my-24' : ''}>
          <Note told={note?.told ?? null} onClose={() => setNote(null)} />
          {note?.undo && (
            <button className="link" onClick={note.undo}>
              <Undo2 className="size-5" aria-hidden /> I do not know it, bring it back
            </button>
          )}
        </div>
        {now ? (
          <div
            key={`${now.id} ${now.url}`}
            className="rise bg-ink text-chalk on-dark mt-3 rounded-3xl p-4 sm:mt-6 sm:p-9"
          >
            {now.problem ? (
              <ProblemNow task={now} />
            ) : (
              <OtherNow task={now} due={due} then={waiting.find((t) => t.problem)?.title} />
            )}
          </div>
        ) : (
          <p className="mt-3 max-w-xl text-lg">
            {done
              ? 'Rest now, and come back tomorrow. Tomorrow has its own link.'
              : 'You skipped everything. You can still undo that below.'}
          </p>
        )}
        {others.length > 0 && (
          <ul className="rows mt-8">
            {others.map((task) => (
              <Row key={task.id} task={task} onPick={() => setPicked(task.id)} />
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap gap-x-8">
          {!now && data.pace.left > 0 && data.pace.daysLeft !== 0 && (
            <button
              className="link"
              disabled={another.isPending}
              onClick={() =>
                another.mutate(undefined, {
                  onSuccess: () => tell(explain.another(data.pace.left)),
                })
              }
            >
              <Plus className="size-5" aria-hidden /> One more problem
            </button>
          )}
          <AddTask />
        </div>
      </div>
    </TellContext.Provider>
  )
}

const Big = ({ children }: { children: React.ReactNode }) => (
  <span className="font-poster block text-7xl font-black leading-[0.85]">{children}</span>
)

function Side({ data }: { data: Data }) {
  const { data: contests, isError } = useContests()
  const { data: me } = useMe()
  const contest = contests?.contests[0]
  const { pace, streak } = data
  const isToday = pace.daysLeft === 0
  const isOver = Boolean(me?.interviewOn && me.interviewOn < data.day)
  return (
    <aside className="grid content-start gap-4 sm:grid-cols-3 lg:grid-cols-1">
      <div
        className="rise bg-red text-chalk on-dark rounded-3xl p-5"
        style={{ '--i': 1 } as React.CSSProperties}
      >
        <h2 className="text-2xl">Your chain</h2>
        <p className="mt-2 text-lg font-bold">
          <Big>{streak.current}</Big> {streak.current === 1 ? 'day' : 'days'} long
        </p>
        <p className="mt-2 leading-snug">
          One task a day adds a link. You may miss one day a week.
        </p>
      </div>
      <div
        className="rise bg-blue text-chalk on-dark rounded-3xl p-5"
        style={{ '--i': 2 } as React.CSSProperties}
      >
        <h2 className="text-2xl">{pace.daysLeft === null ? 'Your plan' : 'Your interview'}</h2>
        <p className="mt-2 text-lg font-bold">
          <Big>{isToday ? 'Today' : (pace.daysLeft ?? pace.left)}</Big>{' '}
          {pace.daysLeft
            ? `${pace.daysLeft === 1 ? 'day' : 'days'} away`
            : !isToday && 'problems left'}
        </p>
        <p className="mt-2 leading-snug">
          {isToday
            ? 'Good luck! No new problems today. Look at your cards once and rest.'
            : pace.left === 0
              ? 'You have solved every problem in your plan. Keep reviewing your cards.'
              : pace.fits < pace.left
                ? `There is time for ${pace.fits} of the ${pace.left} problems left, at ${pace.perDay} a day.`
                : `At ${plural(pace.perDay, 'problem')} a day you finish on ${dateOf(pace.finishOn)}.`}
        </p>
        {isOver && (
          <Link href="/settings" className="link">
            Set a new interview date
          </Link>
        )}
      </div>
      <div className="rise tile !p-5" style={{ '--i': 3 } as React.CSSProperties}>
        <h2 className="text-2xl">Next contest</h2>
        <p className="mt-2 break-words leading-snug">
          {contest ? (
            <>
              <b>{contest.name}</b>
              <br />
              {startsAt(contest.startsAt)}
            </>
          ) : contests ? (
            contests.missing.length ? (
              `${contests.missing.join(' and ')} did not answer.`
            ) : (
              'None announced.'
            )
          ) : isError ? (
            'The contest list did not load.'
          ) : (
            'Looking it up...'
          )}
        </p>
        <Link href="/contests" className="link">
          See all contests
        </Link>
      </div>
    </aside>
  )
}

export function Today() {
  const query = useTasks()
  const { data: me } = useMe()
  const { data: cards } = useCards()

  if (query.data?.ready === false)
    return (
      <div className="wrap pt-10">
        <h1 className="title mb-7">Two questions, then you start</h1>
        <div className="tile max-w-3xl">{me && <PlanForm plan={me} button="Make my plan" />}</div>
      </div>
    )

  const data = query.data?.ready ? query.data : undefined
  const active = data?.tasks.filter((t) => t.status !== 'SKIPPED') ?? []
  const due = cards?.due.length ?? 0
  const done = active.filter((t) => t.status === 'COMPLETED').length
  const streak = data?.streak.current ?? 0
  return (
    <>
      <div id="forge" />
      <Smithy
        className="h-[13rem] sm:h-[clamp(18rem,24vw,22rem)]"
        days={streak}
        ready={Boolean(data)}
        done={done}
        total={active.length}
        chain={
          data?.chain.map(({ day, state }) => ({
            state,
            label: dateOf(day, { weekday: 'narrow' }),
          })) ?? WAITING
        }
        label={`Today's link is ${done} of ${active.length} parts finished. Your chain is ${plural(streak, 'day')} long.`}
      />
      <div className="bg-ink text-chalk on-dark">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-1 py-1.5 text-base leading-snug sm:pb-3">
          <p className="min-w-0 max-w-full break-words max-sm:hidden">
            {me?.displayName && <b>Hi {me.displayName}. </b>}
            {me?.bio
              ? `Working towards: ${me.bio}`
              : 'Finish a task, and the hammer bends the iron.'}
          </p>
          <ul
            className="flex flex-wrap gap-x-3 text-sm sm:gap-x-5 sm:text-base"
            aria-label="What the links mean"
          >
            {KEY.map(([look, name]) => (
              <li key={name} className="flex items-center gap-1.5 sm:gap-2">
                <span aria-hidden className={`h-3.5 w-5 rounded-full border-4 ${look}`} /> {name}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="wrap pt-4 sm:pt-8">
        {me && (me.displayName || me.bio) && (
          <p className="mb-2 min-w-0 break-words leading-snug sm:hidden">
            {me.displayName && <b>Hi {me.displayName}. </b>}
            {me.bio && `Working towards: ${me.bio}`}
          </p>
        )}
        <Loaded query={{ ...query, data }}>
          {(data) => (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
              <div className="-mb-8 lg:col-span-2">
                <Stations data={data} />
              </div>
              <section className="min-w-0">
                <List data={data} due={due} />
              </section>
              <Side data={data} />
              <div className="lg:col-span-2">
                <Why data={data} startRound={me?.startRound ?? 1} />
              </div>
            </div>
          )}
        </Loaded>
      </div>
    </>
  )
}

/** An empty chain of the same length, until the data is there. */
const WAITING = Array.from({ length: 14 }, () => ({ state: 'before' as const, label: '' }))

const KEY = [
  ['border-straw', 'today'],
  ['border-sky', 'practised'],
  ['border-straw border-dashed', 'rest'],
  ['border-red', 'missed'],
] as const
