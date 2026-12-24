import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-20">
      <h1 className="text-4xl">Nothing here</h1>
      <p className="mt-4 text-lg">This address does not lead to a page.</p>
      <Link href="/" className="button-ink mt-6">
        Go to the start
      </Link>
    </main>
  )
}
