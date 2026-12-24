'use client'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-4 py-20">
      <h1 className="text-4xl">This page broke</h1>
      <p className="mt-4 text-lg">It is our fault, not yours. Your saved work is safe.</p>
      <button className="button-ink mt-6" onClick={reset}>
        Try again
      </button>
    </main>
  )
}
