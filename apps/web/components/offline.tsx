'use client'

import { useSyncExternalStore } from 'react'

const watch = (changed: () => void) => {
  addEventListener('online', changed)
  addEventListener('offline', changed)
  return () => {
    removeEventListener('online', changed)
    removeEventListener('offline', changed)
  }
}

export function Offline() {
  const online = useSyncExternalStore(
    watch,
    () => navigator.onLine,
    () => true,
  )
  return (
    <p
      role="status"
      className={online ? 'sr-only' : 'bg-red text-chalk px-4 py-2 text-center font-bold'}
    >
      {online ? '' : 'You are offline. Stay on this page until the internet is back.'}
    </p>
  )
}
