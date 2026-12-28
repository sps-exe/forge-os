import { X } from 'lucide-react'

/** What an action did, why the app did that, and what it protects from. */
export interface Told {
  what: string
  why: string
  without: string
}

export function Note({ told, onClose }: { told: Told | null; onClose?: () => void }) {
  return (
    <div aria-live="polite" className="min-w-0">
      {told && (
        <div key={told.what} className="rise tile relative !p-4 sm:!p-5">
          {onClose && (
            <button
              onClick={onClose}
              aria-label="Close this note"
              className="absolute right-2 top-2 grid size-11 place-items-center rounded-xl"
            >
              <X className="size-5" aria-hidden />
            </button>
          )}
          <p className="min-w-0 break-words pr-10 text-lg font-bold leading-snug">{told.what}</p>
          <details>
            <summary className="link cursor-pointer">Why?</summary>
            <dl className="grid gap-3 leading-snug sm:grid-cols-2">
              <div className="min-w-0 break-words">
                <dt className="font-poster text-xl font-black">Why</dt>
                <dd>{told.why}</dd>
              </div>
              <div className="min-w-0 break-words">
                <dt className="font-poster text-xl font-black">Without this</dt>
                <dd>{told.without}</dd>
              </div>
            </dl>
          </details>
        </div>
      )}
    </div>
  )
}
