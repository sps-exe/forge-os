'use client'

import { useState } from 'react'
import { addDays, dayIn, paceOf, problemsLeft, type Day, type Plan } from '@forge/shared'
import { useSend } from '@/lib/api'
import { plural } from '@/lib/format'

const LEVELS = [
  { round: 1, title: 'I am new to this', text: 'Start with the easiest problems.' },
  { round: 2, title: 'I have solved about 50', text: 'Skip the first easy ones.' },
  { round: 3, title: 'I have solved 150 or more', text: 'Go straight to the harder ones.' },
]

export function PlanForm({
  plan,
  solved = [],
  button,
  onSaved,
}: {
  plan: Plan
  solved?: string[]
  button: string
  onSaved?: () => void
}) {
  const today = dayIn(plan.timezone, new Date())
  const upcoming = plan.interviewOn && plan.interviewOn > today ? plan.interviewOn : null
  const [date, setDate] = useState<Day>(upcoming ?? '')
  const [round, setRound] = useState(plan.startRound ?? 1)
  const save = useSend<Partial<Plan>>('PATCH', 'me')

  const pace = paceOf(problemsLeft(new Set(solved), round).length, date || null, today)
  return (
    <form
      className="max-w-2xl"
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate({ interviewOn: date || null, startRound: round }, { onSuccess: onSaved })
      }}
    >
      <fieldset>
        <legend className="label text-lg">How much have you practised?</legend>
        <div className="space-y-2">
          {LEVELS.map((level) => (
            <label
              key={level.round}
              className="border-ink has-[:checked]:bg-ink has-[:checked]:text-page flex cursor-pointer items-center gap-3 rounded-md border-2 px-4 py-3 leading-snug has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2"
            >
              <input
                type="radio"
                name="round"
                className="accent-ember size-5 shrink-0"
                checked={round === level.round}
                onChange={() => setRound(level.round)}
              />
              <span>
                <b>{level.title}</b>
                <br />
                {level.text}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="mt-6 block">
        <span className="label text-lg">When is your interview?</span>
        <input
          type="date"
          className="field max-w-xs"
          value={date}
          min={addDays(today, 1)}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      <p className="mt-1">No date yet? Leave it empty.</p>
      <p className="mt-6 text-lg" aria-live="polite">
        That is <b>{plural(pace.perDay, 'problem')} a day</b>
        {pace.daysLeft && pace.fits < pace.left
          ? `. There is time for ${pace.fits} of the ${pace.left} problems, so you will see every topic, starting with the basics.`
          : `, ${pace.left} to go.`}
      </p>
      <button className="button-ink mt-4 w-full text-lg sm:w-auto" disabled={save.isPending}>
        {button}
      </button>
    </form>
  )
}
