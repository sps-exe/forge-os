import Link from 'next/link'

import { BrokenLink } from '@/components/broken-link'
import { Logo } from '@/components/logo'

export default function NotFound() {
  return (
    <main className="bg-straw text-ink min-h-screen">
      <header className="bg-ink text-chalk on-dark">
        <div className="wrap flex h-16 items-center">
          <Logo />
        </div>
      </header>
      <div className="mx-auto max-w-md px-4 py-14">
        <BrokenLink />
        <h1 className="title">Nothing here</h1>
        <p className="mt-4 text-lg">This address does not lead to a page.</p>
        <Link href="/" className="button-red mt-6">
          Go to the start
        </Link>
      </div>
    </main>
  )
}
