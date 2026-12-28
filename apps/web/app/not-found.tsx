import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="bg-straw text-ink min-h-screen px-4 py-20">
      <div className="mx-auto max-w-md">
        <h1 className="title">Nothing here</h1>
        <p className="mt-4 text-lg">This address does not lead to a page.</p>
        <Link href="/" className="button-red mt-6">
          Go to the start
        </Link>
      </div>
    </main>
  )
}
