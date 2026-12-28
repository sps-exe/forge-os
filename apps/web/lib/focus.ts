import { useEffect, useRef } from 'react'

/**
 * When a pressed button disappears, the browser forgets where the keyboard was. This puts it on the
 * part that changed. Give the element tabIndex -1.
 */
export function useKeepFocus<T extends HTMLElement>(change: unknown) {
  const ref = useRef<T>(null)
  const before = useRef(change)
  useEffect(() => {
    if (before.current === change) return
    before.current = change
    if (document.activeElement === document.body) ref.current?.focus({ preventScroll: true })
  }, [change])
  return ref
}

/** Brings a part of the page into view, at once for people who asked for less motion. */
export function show(
  element: Element | null | undefined,
  block: ScrollLogicalPosition = 'nearest',
) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  element?.scrollIntoView({ block, behavior: calm ? 'auto' : 'smooth' })
}
