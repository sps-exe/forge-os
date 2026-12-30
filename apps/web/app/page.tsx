import Link from 'next/link'
import { ArrowUpRight, Calendar, GitPullRequest, MessageCircle, Trophy } from 'lucide-react'
import { PROBLEMS } from '@forge/shared'
import { FollowACard } from '@/components/follow-a-card'
import { Logo } from '@/components/logo'
import { TryADate } from '@/components/try-a-date'
import { TryADay } from '@/components/try-a-day'

const MORE = [
  {
    icon: Trophy,
    color: 'bg-red text-chalk',
    title: 'Goals for the week',
    text: 'Points, levels and 13 badges. All counted from what you really did.',
  },
  {
    icon: Calendar,
    color: 'bg-blue text-chalk',
    title: 'Contests',
    text: 'The next LeetCode and Codeforces rounds, with one tap into your calendar.',
  },
  {
    icon: GitPullRequest,
    color: 'bg-flame text-ink',
    title: 'Open source',
    text: 'Small jobs in big projects that are free to take right now.',
  },
  {
    icon: MessageCircle,
    color: 'bg-ink text-chalk',
    title: 'Interview questions',
    text: 'One a day to answer out loud, because interviews are spoken.',
  },
]

const TOPICS = [...new Set(PROBLEMS.map((p) => p.topic))]
const LEVEL = { Easy: 'bg-straw', Medium: 'bg-flame', Hard: 'bg-red' }

export default function Home() {
  return (
    <div className="bg-chalk">
      <header className="bg-ink text-chalk on-dark">
        <div className="wrap flex h-[4.25rem] items-center justify-between">
          <Logo />
          <Link href="/sign-in" className="link">
            Sign in
          </Link>
        </div>
      </header>
      <main>
        <TryADay>
          <div className="lg:max-w-[33rem]">
            <h1 className="text-[3.4rem] sm:text-7xl lg:text-[5.6rem] lg:leading-[0.92]">
              Strike while the iron is hot
            </h1>
            <p className="mt-4 max-w-xl text-lg sm:text-xl sm:leading-relaxed">
              Getting ready for coding interviews? Forge OS gives you one problem to solve today,
              and brings it back just before you forget it.
            </p>
            <div className="pointer-events-auto mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
              {/* A full page load, because /try sets a cookie */}
              <a href="/try" className="button-straw text-lg">
                Try it now
              </a>
              <p>No account needed.</p>
            </div>
          </div>
        </TryADay>

        <section className="bg-flame py-14 sm:py-20">
          <div className="wrap">
            <h2 className="title max-w-3xl">What you learn cools down</h2>
            <p className="mb-8 mt-3 max-w-2xl text-lg">
              Every solved problem becomes a card. It is hot at first, and cools every day. When it
              is cold it comes back. Each time you remember it, it stays warm longer.
            </p>
            <FollowACard />
          </div>
        </section>

        <section className="bg-straw py-14 sm:py-20">
          <div className="wrap">
            <TryADate />
          </div>
        </section>

        <section className="bg-sky py-14 sm:py-20">
          <div className="wrap">
            <h2 className="title">12 topics, 6 problems each</h2>
            <p className="mb-8 mt-3 max-w-2xl text-lg">
              You meet every topic early, and again later with harder problems. So you never spend
              weeks on the one you already like.
            </p>
            <ul className="grid gap-x-10 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {TOPICS.map((topic) => (
                <li key={topic} className="flex items-center justify-between gap-3 font-bold">
                  {topic}
                  <span className="flex gap-1" aria-hidden>
                    {PROBLEMS.filter((p) => p.topic === topic).map((p) => (
                      <span
                        key={p.slug}
                        className={`border-ink h-8 w-4 rounded-md border-[3px] ${LEVEL[p.level]}`}
                      />
                    ))}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-6 flex flex-wrap gap-x-5" aria-hidden>
              {Object.entries(LEVEL).map(([level, color]) => (
                <span key={level} className="flex items-center gap-2">
                  <span className={`border-ink h-5 w-3.5 rounded border-2 ${color}`} /> {level}
                </span>
              ))}
            </p>
          </div>
        </section>

        <section className="py-14 sm:py-20">
          <div className="wrap">
            <h2 className="title">Also on the workbench</h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {MORE.map((part) => (
                <li
                  key={part.title}
                  className={`rounded-3xl p-6 transition-transform duration-300 hover:-translate-y-2 ${part.color}`}
                >
                  <part.icon className="size-12" strokeWidth={2.25} aria-hidden />
                  <h3 className="mt-10 text-3xl">{part.title}</h3>
                  <p className="mt-2 leading-snug">{part.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-red text-chalk on-dark py-16 text-center sm:py-24">
          <div className="wrap">
            <h2 className="title">Make your first link today</h2>
            <p className="mx-auto mb-6 mt-3 max-w-xl text-lg">
              It opens with sample data, so there is something to press right away.
            </p>
            <a href="/try" className="button-straw text-lg">
              Try it now
            </a>
          </div>
        </section>
      </main>
      <footer className="bg-ink text-chalk on-dark">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-6 py-4">
          <p>Made by Shaurya Pratap Singh</p>
          <a className="link" href="https://github.com/sps-exe/forge-os">
            Code on GitHub <ArrowUpRight className="size-5" aria-hidden />
          </a>
        </div>
      </footer>
    </div>
  )
}
