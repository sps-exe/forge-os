'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ArrowUpRight, Check, Plus, Undo2 } from 'lucide-react'
import type { TaskStatus } from '@forge/shared'
import { Loaded } from '@/components/loaded'
import { PlanForm } from '@/components/plan-form'
import { Workshop } from '@/components/workshop'
import {
  useAccounts,
  useCards,
  useContests,
  useMe,
  useRefresh,
  useSend,
  useStats,
  useTasks,
  type Answer,
} from '@/lib/api'
import { useKeepFocus } from '@/lib/focus'
import { dateOf, plural, startsAt } from '@/lib/format'
import { Why } from './why'

type Data = Extract<Answer<'tasks'>, { ready: true }>
type Task = Data['tasks'][number]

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
  const [notes, setNotes] = useState('')
  const solve = useSend<{ id: string; confident: boolean; notes: string }>('POST', 'tasks/solve')
  const save = (confident: boolean) => solve.mutate({ id: task.id, confident, notes })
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
        <button className="button-page" disabled={solve.isPending} onClick={() => save(true)}>
          I solved it myself
        </button>
        <button className="button-page" disabled={solve.isPending} onClick={() => save(false)}>
          I needed help
        </button>
        {onCancel && (
          <button className="link px-1" onClick={onCancel}>
            Not yet
          </button>
        )}
      </div>
      <p className="mt-3">
        It becomes a card. It comes back in 3 days if you solved it yourself, or tomorrow if you
        needed help.
      </p>
    </div>
  )
}

function ProblemNow({ task }: { task: Task }) {
  const [finished, setFinished] = useState(false)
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
      onSuccess: () => {
        toast(`${problem.title} counts as solved.`, {
          duration: 8000,
          action: { label: 'Undo', onClick: () => undo.mutate(known) },
        })
      },
    })
  }

  return (
    <div ref={box} tabIndex={-1} className="outline-none">
      <p className="font-bold">Solve this now</p>
      <h2 className="mt-1 break-words text-2xl sm:text-4xl">{problem.title}</h2>
      <p className="mt-2 text-lg">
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
          <p className="mt-3 max-w-xl">
            Try for 30 minutes. Still stuck? Read a solution, close it, and write it yourself.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={task.url!} target="_blank" rel="noreferrer" className="button-page">
              Open on LeetCode <ArrowUpRight className="size-5" aria-hidden />
            </a>
            <button className="button-line" onClick={() => setFinished(true)}>
              <Check className="size-5" aria-hidden /> I finished it
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-6">
            <button className="link" disabled={know.isPending || !settled} onClick={skipKnown}>
              I know this one, show another
            </button>
            <button
              className="link"
              disabled={move.isPending || !settled}
              onClick={() => move.mutate({ id: task.id, status: 'SKIPPED' })}
            >
              Skip today
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function OtherNow({ task, due, then }: { task: Task; due: number; then?: string }) {
  const move = useMove()
  if (task.type === 'REVISION')
    return (
      <>
        <p className="font-bold">Start with this</p>
        <h2 className="mt-1 text-2xl sm:text-4xl">
          Review {due ? plural(due, 'card') : 'your cards'}
        </h2>
        <p className="mt-3 max-w-xl">
          Problems you solved before, back today so that you do not forget them.
        </p>
        {then && (
          <p className="mt-2 text-lg">
            Then solve: <b>{then}</b>
          </p>
        )}
        <Link href="/cards" className="button-page mt-5">
          Review now
        </Link>
      </>
    )
  const question = task.type === 'INTERVIEW_QUESTION'
  return (
    <>
      <p className="font-bold">{question ? 'Answer this out loud' : 'Do this now'}</p>
      <h2 className="mt-1 break-words text-2xl sm:text-4xl">{task.title}</h2>
      {question && (
        <p className="mt-3 max-w-xl">
          Take two minutes, as if someone asked you. For a story, say what happened, what you did,
          and how it ended.
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        {task.url && (
          <a href={task.url} target="_blank" rel="noreferrer" className="button-page">
            Open it <ArrowUpRight className="size-5" aria-hidden />
          </a>
        )}
        <button
          className={task.url ? 'button-line' : 'button-page'}
          disabled={move.isPending}
          onClick={() => move.mutate({ id: task.id, status: 'COMPLETED' })}
        >
          <Check className="size-5" aria-hidden /> {question ? 'I answered it' : 'I did it'}
        </button>
        <button
          className="link px-1"
          disabled={move.isPending}
          onClick={() => move.mutate({ id: task.id, status: 'SKIPPED' })}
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
}

function Row({ task, onPick }: { task: Task; onPick: () => void }) {
  const move = useMove()
  const { status } = task
  return (
    <li className="flex items-center gap-4">
      <span
        aria-hidden
        className={`border-ink grid size-7 shrink-0 place-items-center rounded border-2 ${status === 'COMPLETED' ? 'bg-ink text-page' : ''}`}
      >
        {status === 'COMPLETED' && <Check className="size-5" strokeWidth={3} />}
      </span>
      <div className="min-w-0 flex-1 leading-snug">
        <p className="break-words font-bold">{task.title}</p>
        <p>
          {KIND[task.type] ?? 'My own task'}
          {status === 'COMPLETED' && ', done'}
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
        task.type !== 'REVISION' && (
          <button
            className="link shrink-0"
            aria-label={`Undo: ${task.title}`}
            disabled={move.isPending}
            onClick={() => move.mutate({ id: task.id, status: 'PENDING' })}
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
        add.mutate(Object.fromEntries(new FormData(event.currentTarget)), {
          onSuccess: () => setOpen(false),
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
  if (left === 0) return done ? "Today's blade is finished" : 'Nothing left for today'
  if (done === 0) return "Let's start today's blade"
  return left === 1 ? 'One more to finish the blade' : `${left} more to finish the blade`
}

function List({ data, due }: { data: Data; due: number }) {
  const [picked, setPicked] = useState('')
  const another = useSend<void>('POST', 'tasks/another')
  const active = data.tasks.filter((t) => t.status !== 'SKIPPED')
  const waiting = active.filter((t) => t.status === 'PENDING')
  const now = waiting.find((t) => t.id === picked) ?? waiting[0]
  const others = data.tasks.filter((t) => t.id !== now?.id)
  const done = active.length - waiting.length
  const box = useKeepFocus<HTMLDivElement>(
    `${now?.id} ${data.tasks.map((t) => t.title + t.status).join()}`,
  )

  return (
    <div ref={box} tabIndex={-1} className="outline-none">
      <h1 className="text-3xl sm:text-4xl">{headline(waiting.length, done)}</h1>
      {data.streak.atRisk && (
        <p className="mt-3 max-w-xl text-lg">
          You missed yesterday. That was your rest day, so the fire is still burning. Do one thing
          today to keep it.
        </p>
      )}
      {now ? (
        <div className="bg-ink text-page on-ink mt-6 rounded-md p-5 sm:p-8">
          {now.problem ? (
            <ProblemNow key={now.url} task={now} />
          ) : (
            <OtherNow
              key={now.id}
              task={now}
              due={due}
              then={waiting.find((t) => t.problem)?.title}
            />
          )}
        </div>
      ) : (
        <p className="mt-3 max-w-xl text-lg">
          {done
            ? 'Rest now, and come back tomorrow.'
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
        {!now && data.pace.left > 0 && (
          <button className="link" disabled={another.isPending} onClick={() => another.mutate()}>
            <Plus className="size-5" aria-hidden /> One more problem
          </button>
        )}
        <AddTask />
      </div>
    </div>
  )
}

function Side({ data }: { data: Data }) {
  const { data: contests, isError } = useContests()
  const { data: me } = useMe()
  const contest = contests?.contests[0]
  const { pace, streak } = data
  const isToday = pace.daysLeft === 0
  const isOver = Boolean(me?.interviewOn && me.interviewOn < data.day)
  return (
    <aside className="grid content-start gap-8 sm:grid-cols-3 lg:grid-cols-1">
      <div>
        <h2 className="text-xl">Your fire</h2>
        <p className="mt-1">
          <span className="font-poster text-5xl leading-none">{streak.current}</span>{' '}
          {streak.current === 1 ? 'day' : 'days'}
        </p>
        <p className="mt-1 leading-snug">
          One task a day keeps it burning. You may miss one day a week.
        </p>
      </div>
      <div>
        <h2 className="text-xl">{pace.daysLeft === null ? 'Your plan' : 'Your interview'}</h2>
        <p className="mt-1">
          <span className="font-poster text-5xl leading-none">
            {isToday ? 'Today' : (pace.daysLeft ?? pace.left)}
          </span>{' '}
          {pace.daysLeft
            ? `${pace.daysLeft === 1 ? 'day' : 'days'} away`
            : !isToday && 'problems left'}
        </p>
        <p className="mt-1 leading-snug">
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
      <div>
        <h2 className="text-xl">Next contest</h2>
        <p className="mt-2 leading-snug">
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

/** Reads LeetCode again when the person comes back to this tab, to notice a solved problem. */
function useLeetCode() {
  const { data: accounts } = useAccounts()
  const { dataUpdatedAt } = useStats(
    'LEETCODE',
    accounts?.some((a) => a.platform === 'LEETCODE') ?? false,
  )
  const refresh = useRefresh()
  useEffect(() => {
    if (dataUpdatedAt) void refresh()
  }, [dataUpdatedAt, refresh])
}

export function Today() {
  const query = useTasks()
  const { data: me } = useMe()
  const { data: cards } = useCards()
  useLeetCode()

  if (query.data?.ready === false)
    return (
      <div className="wrap pt-10">
        <h1 className="mb-6 text-3xl sm:text-4xl">Two questions, then you start</h1>
        {me && <PlanForm plan={me} button="Make my plan" />}
      </div>
    )

  const data = query.data?.ready ? query.data : undefined
  const active = data?.tasks.filter((t) => t.status !== 'SKIPPED') ?? []
  const due = cards?.due.length ?? 0
  return (
    <>
      <Workshop
        done={active.filter((t) => t.status === 'COMPLETED').length}
        total={active.length}
        streak={data?.streak.current ?? 0}
        week={data?.week.map(({ day, active }) => ({
          active,
          today: day === data.day,
          label: dateOf(day, { weekday: 'narrow' }),
        }))}
      />
      <div className="wrap pt-8">
        <Loaded query={{ ...query, data }}>
          {(data) => (
            <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-14">
              <section>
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
