import { X } from 'lucide-react'

/** What an action did, why the app did that, and what it protects from. */
export interface Told {
  what: string
  why: string
  without: string
}

export function Note({ told, onClose }: { told: Told | null; onClose?: () => void }) {
  return (
    <div aria-live="polite">
      {told && (
        <div key={told.what} className="rise tile relative !p-0">
          {onClose && (
            <button
              onClick={onClose}
              aria-label="Close this note"
              className="absolute right-2 top-2 grid size-11 place-items-center rounded-xl"
            >
              <X className="size-5" aria-hidden />
            </button>
          )}
          <dl className="grid md:grid-cols-[1.25fr_1fr_1fr]">
            {(
              [
                ['What just happened', told.what],
                ['Why', told.why],
                ['Without this', told.without],
              ] as const
            ).map(([name, text], i) => (
              <div
                key={name}
                className={`border-ink p-4 sm:p-5 ${i ? 'border-t-[3px] md:border-l-[3px] md:border-t-0' : 'pr-14 md:pr-5'}`}
              >
                <dt className="font-poster text-xl font-black leading-none">{name}</dt>
                <dd className="mt-1.5 leading-snug">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  )
}
