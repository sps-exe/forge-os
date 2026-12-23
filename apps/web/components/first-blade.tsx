'use client'

import { useState } from 'react'
import { Workshop } from './workshop'

const HITS = 3

/** One day in three presses, so that visitors see the idea before reading about it. */
export function FirstBlade() {
  const [hits, setHits] = useState(0)
  const finished = hits === HITS
  return (
    <>
      <Workshop done={hits} total={HITS} streak={1 + hits * 2} />
      <div className="bg-ink text-page on-ink">
        <div className="wrap flex flex-wrap items-center gap-x-5 gap-y-2 pb-4">
          <button className="button-page" onClick={() => setHits(finished ? 0 : hits + 1)}>
            {finished ? 'Start again' : 'Hit the iron'}
          </button>
          <p aria-live="polite" className="min-w-0 flex-1 basis-56 leading-snug">
            {finished
              ? 'That is one good day. Come back tomorrow and the fire keeps burning.'
              : hits
                ? `${hits} of ${HITS} tasks done.`
                : 'Each task you finish is one hit. Three hits make a blade.'}
          </p>
        </div>
      </div>
    </>
  )
}
