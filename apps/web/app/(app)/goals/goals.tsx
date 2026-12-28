'use client'

import {
  Award,
  Check,
  CircleCheckBig,
  Flame,
  GitBranch,
  Link2,
  Medal,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { daysBetween, STREAK_MARKS, XP, type Goal } from '@forge/shared'
import { Loaded } from '@/components/loaded'
import { useGoals } from '@/lib/api'
import { dateOf, plural } from '@/lib/format'

const ICONS: Record<string, LucideIcon> = {
  first: Target,
  sweep: CircleCheckBig,
  'run-3': Sparkles,
  'run-7': Flame,
  'xp-100': Award,
  'xp-500': Zap,
  'xp-1000': Trophy,
  'lc-10': Check,
  'lc-50': Medal,
  'cf-rated': Swords,
  'cf-pupil': Medal,
  'gh-streak': GitBranch,
  sites: Link2,
}
const place = (i: number) => ({ '--i': i }) as React.CSSProperties

function Bar({ part, className = 'bg-red' }: { part: number; className?: string }) {
  return (
    <span aria-hidden className="border-ink block h-5 overflow-hidden rounded-lg border-[3px]">
      <span
        className={`fill fill-in block h-full ${className}`}
        style={{ '--part': part } as React.CSSProperties}
      />
    </span>
  )
}

/** A round plate. Open badges are only an outline, won ones are struck into metal. */
function Badge({ goal, i }: { goal: Goal; i: number }) {
  const Icon = ICONS[goal.id] ?? Award
  return (
    <li className="flex flex-col items-center text-center leading-snug">
      <span
        className={`relative grid size-24 place-items-center ${goal.done ? 'stamp' : ''}`}
        style={place(i)}
      >
        <svg viewBox="0 0 100 100" className="absolute inset-0" aria-hidden>
          <circle
            cx="50"
            cy="50"
            r="45"
            fill={goal.done ? '#ffcb3d' : 'none'}
            stroke="#0e1c4d"
            strokeWidth="5"
            strokeDasharray={goal.done ? undefined : '9 8'}
          />
          {goal.done && (
            <circle cx="50" cy="50" r="34" fill="none" stroke="#ff8f2e" strokeWidth="5" />
          )}
        </svg>
        <Icon className={`relative size-9 ${goal.done ? '' : 'opacity-60'}`} aria-hidden />
      </span>
      <b className="mt-2">{goal.title}</b>
      <span>{goal.how}</span>
      <span className="mt-1 font-bold">
        {goal.done
          ? goal.on
            ? `Won on ${dateOf(goal.on)}`
            : 'Won on a coding site'
          : `${goal.value.toLocaleString()} of ${goal.target.toLocaleString()}`}
      </span>
    </li>
  )
}

export function Goals() {
  const query = useGoals()
  return (
    <div className="wrap pt-8">
      <Loaded query={query}>
        {({ day, xp, xpToday, level, rank, have, need, quests, badges, weekEnds, wins }) => {
          const won = badges.filter((b) => b.done).length
          const daysLeft = daysBetween(day, weekEnds) + 1
          return (
            <>
              <div className="on-dark grid items-end gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
                <p
                  key={level}
                  className="stamp bg-straw text-ink grid size-36 place-content-center rounded-3xl text-center"
                >
                  <span className="font-bold">Level</span>
                  <span className="font-poster text-8xl font-black leading-[0.8]">{level}</span>
                </p>
                <div>
                  <h1 className="title">{rank}</h1>
                  <p className="mb-3 mt-2 text-lg">
                    {xp.toLocaleString()} points, {xpToday} of them today. {need - have} more to
                    level {level + 1}.
                  </p>
                  <Bar part={have / need} className="bg-straw" />
                </div>
              </div>

              <section className="mt-12">
                <h2 className="text-4xl">This week</h2>
                <p className="mb-4 mt-1">
                  {plural(daysLeft, 'day')} left. The first three start again every Monday.
                </p>
                <ul className="grid gap-4 md:grid-cols-2">
                  {quests.map((quest, i) => (
                    <li
                      key={quest.id}
                      className={`rise on-light text-ink rounded-3xl p-5 ${quest.done ? 'bg-straw' : 'bg-chalk'}`}
                      style={place(i)}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-2xl">{quest.title}</h3>
                          <p className="mt-1 leading-snug">{quest.how}</p>
                        </div>
                        <span className="bg-ink text-chalk shrink-0 rounded-lg px-2.5 py-0.5 font-bold">
                          +{quest.xp}
                        </span>
                      </div>
                      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                        <Bar part={quest.value / quest.target} />
                        <b className="flex items-center gap-1.5">
                          {quest.done && <Check className="size-5" strokeWidth={4} aria-hidden />}
                          {quest.done ? 'Done' : `${quest.value} of ${quest.target}`}
                        </b>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="tile mt-10">
                <h2 className="text-4xl">
                  {won} of {badges.length} badges
                </h2>
                <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
                  {badges.map((goal, i) => (
                    <Badge key={goal.id} goal={goal} i={i} />
                  ))}
                </ul>
              </section>

              <div className="mt-10 grid gap-6 lg:grid-cols-2">
                <section className="tile">
                  <h2 className="text-4xl">Where points come from</h2>
                  <ul className="rows mt-3">
                    {[
                      ['A problem from your plan', XP.problem],
                      ['Any other task', XP.task],
                      [`${STREAK_MARKS.join(', ')} days in a row`, XP.streak],
                      ['A weekly goal', '80 to 150'],
                    ].map(([name, points]) => (
                      <li key={name} className="flex justify-between gap-4 !py-2.5">
                        <span>{name}</span>
                        <b>+{points}</b>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4">
                    Points are counted again from your finished tasks each time you look. Undo a
                    task and its points go too, so the number is always true.
                  </p>
                </section>
                <section className="tile">
                  <h2 className="text-4xl">What you won</h2>
                  {wins.length ? (
                    <ul className="rows mt-3">
                      {wins.slice(0, 7).map((win) => (
                        <li key={win.id} className="flex justify-between gap-4 !py-2.5">
                          <span className="min-w-0">
                            <b>{win.title}</b>
                            {win.xp > 0 && `, +${win.xp}`}
                          </span>
                          <span className="shrink-0">
                            {dateOf(win.day, { day: 'numeric', month: 'short' })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3">Nothing yet. Your first finished task is the first win.</p>
                  )}
                </section>
              </div>
            </>
          )
        }}
      </Loaded>
    </div>
  )
}
