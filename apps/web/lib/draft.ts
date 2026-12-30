import { useState } from 'react'

const read = (key: string) => {
  try {
    return sessionStorage.getItem(key) ?? ''
  } catch {
    return ''
  }
}

/** Typed text that is still there after a look at another page. An empty value forgets it. */
export function useDraft(key: string) {
  const [text, setText] = useState(() => read(key))
  const keep = (next: string) => {
    setText(next)
    try {
      if (next) sessionStorage.setItem(key, next)
      else sessionStorage.removeItem(key)
    } catch {
      // Storage is blocked. The text then lasts as long as this page.
    }
  }
  return [text, keep] as const
}
