import Link from 'next/link'
import { FirstBlade } from '@/components/first-blade'
import { Logo } from '@/components/logo'

const PARTS = [
  {
    title: 'Know what to solve today',
    text: 'One named problem for your level, from the 12 topics interviews ask about. Tell it your interview date and it sets the pace.',
  },
  {
    title: 'Remember what you solved',
    text: 'Finish a problem and it turns into a card. It comes back after 1, 3, 7, 14 and 30 days, until you know it.',
  },
  {
    title: 'See where you are weak',
    text: 'Each topic shows what you solved, what needed help, and what is still open.',
  },
]

export default function Home() {
  return (
    <>
      <header className="bg-ink text-page on-ink">
        <div className="wrap flex h-16 items-center justify-between">
          <Logo />
          <Link href="/sign-in" className="link">
            Sign in
          </Link>
        </div>
      </header>
      <main>
        <div className="wrap grid gap-x-14 gap-y-6 py-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-center">
          <h1 className="text-4xl sm:text-5xl">
            Get ready for your coding interview, one hit a day.
          </h1>
          <div>
            <p className="text-lg">
              Forge OS tells you what to solve today, and brings it back before you forget it.
            </p>
            {/* A full page load, because /try sets a cookie */}
            <a href="/try" className="button-ink mt-4 w-full text-lg">
              Try it now
            </a>
            <p className="mt-2">No account needed. It opens with sample data.</p>
          </div>
        </div>
        <FirstBlade />
        <section className="wrap py-14">
          <h2 className="sr-only">What it does</h2>
          <ul className="grid gap-8 lg:grid-cols-3">
            {PARTS.map((part) => (
              <li key={part.title} className="border-ink border-t-4 pt-4">
                <h3 className="text-2xl">{part.title}</h3>
                <p className="mt-2">{part.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <footer className="bg-ink text-page on-ink">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-6 py-4">
          <p>Made by Shaurya Pratap Singh</p>
          <a className="link" href="https://github.com/sps-exe/forge-os">
            Code on GitHub
          </a>
        </div>
      </footer>
    </>
  )
}
