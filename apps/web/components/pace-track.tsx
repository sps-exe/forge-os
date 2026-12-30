import { daysBetween, MOST_A_DAY, type Day, type Pace } from '@forge/shared'
import { dateOf, plural } from '@/lib/format'

/** How the number of problems a day and the last day of the plan are worked out. */
export function PaceTrack({ pace, today }: { pace: Pace; today: Day }) {
  const { atStart, perDay, daysLeft, left, fits, finishOn } = pace
  if (!left || !perDay) return null

  const exact = daysLeft ? atStart / daysLeft : 0
  const work = daysBetween(today, finishOn) + 1
  const whole = Math.max(work, daysLeft ?? 0)
  const late = fits < left

  return (
    <div>
      <p className="font-poster flex flex-wrap items-baseline gap-x-2 text-3xl font-black leading-tight">
        {daysLeft ? (
          <>
            <span>{plural(atStart, 'problem')}</span>
            <span aria-hidden>÷</span>
            <span className="sr-only">divided by</span>
            <span>{plural(daysLeft, 'day')}</span>
            <span aria-hidden>=</span>
            <span className="sr-only">is</span>
            <span>{exact.toFixed(1)} a day</span>
          </>
        ) : (
          <span>{plural(atStart, 'problem')}, one a day</span>
        )}
      </p>
      <p className="mt-1">
        {!daysLeft
          ? 'You have not set an interview date, so the plan goes slowly.'
          : exact > MOST_A_DAY
            ? `That is too much, so it stops at ${MOST_A_DAY} a day.`
            : exact === perDay
              ? `So it gives you ${perDay} a day.`
              : `Rounded up, that is ${perDay} a day.`}
      </p>

      <div className="border-ink mt-4 flex h-9 overflow-hidden rounded-xl border-[3px]" aria-hidden>
        <span
          className="bg-flame transition-[width] duration-500"
          style={{ width: `${((daysLeft ? Math.min(work, daysLeft) : work) / whole) * 100}%` }}
        />
        {daysLeft && work > daysLeft && <span className="bg-red flex-1" />}
        {daysLeft && work < daysLeft && <span className="bg-sky flex-1" />}
      </div>
      <ul className="mt-2 space-y-1 leading-snug">
        <li>
          <Swatch className="bg-flame" />
          {late
            ? `${fits} problems before the interview`
            : `${plural(work, 'day')} of problems, until ${dateOf(finishOn)}`}
        </li>
        {late && (
          <li>
            <Swatch className="bg-red" />
            {left - fits} do not fit. You get the basics of each topic first.
          </li>
        )}
        {!late && daysLeft && daysLeft > work ? (
          <li>
            <Swatch className="bg-sky" />
            {plural(daysLeft - work, 'day')} left for your cards before the interview
          </li>
        ) : null}
      </ul>
    </div>
  )
}

const Swatch = ({ className }: { className: string }) => (
  <span
    aria-hidden
    className={`border-ink mr-2 inline-block size-3.5 translate-y-0.5 rounded-sm border-2 ${className}`}
  />
)
