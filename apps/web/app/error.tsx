'use client'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="bg-red text-chalk on-dark min-h-screen px-4 py-20">
      <div className="mx-auto max-w-md">
        <h1 className="title">This page broke</h1>
        <p className="mt-4 text-lg">It is our fault, not yours. Your saved work is safe.</p>
        <button className="button-straw mt-6" onClick={reset}>
          Try again
        </button>
      </div>
    </main>
  )
}
