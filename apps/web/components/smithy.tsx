'use client'

import { useEffect, useRef } from 'react'
import { startSmithy, type SmithyState } from '@/lib/smithy'

/** Today's link on the anvil, under the chain of the last days. See lib/smithy.ts. */
export function Smithy({
  done,
  total,
  chain,
  anvilAt = 0.5,
  chainFrom = 0,
  days,
  ready = true,
  label,
  className = '',
}: {
  done: number
  total: number
  chain: SmithyState['chain']
  anvilAt?: number
  chainFrom?: number
  days?: number
  /** False while the data is loading, so that finished tasks do not look like new hits. */
  ready?: boolean
  label: string
  className?: string
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const smithy = useRef<ReturnType<typeof startSmithy> | null>(null)
  const wasReady = useRef(false)
  const state: SmithyState = { share: total ? done / total : 0, chain, anvilAt, chainFrom, days }
  const latest = useRef(state)
  latest.current = state

  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    const start = () => {
      smithy.current?.stop()
      smithy.current = startSmithy(canvas.current!, latest.current, calm.matches)
    }
    start()
    calm.addEventListener('change', start)
    return () => {
      calm.removeEventListener('change', start)
      smithy.current?.stop()
    }
  }, [])

  const key = JSON.stringify(state)
  useEffect(() => {
    if (ready && !wasReady.current) smithy.current?.jump(latest.current)
    else if (ready) smithy.current?.update(latest.current)
    wasReady.current = ready
  }, [key, ready])

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={label}
      className={`block w-full touch-pan-y select-none ${className}`}
    />
  )
}
