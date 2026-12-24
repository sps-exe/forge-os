'use client'

interface Query<T> {
  data: T | undefined
  error: Error | null
  isFetching: boolean
  refetch: () => void
}

/** Shows a waiting line or what went wrong, until there is something to show. */
export function Loaded<T>({
  query,
  children,
}: {
  query: Query<T>
  children: (data: T) => React.ReactNode
}) {
  if (query.data !== undefined) return children(query.data)
  if (query.error && !query.isFetching)
    return (
      <div role="alert" className="py-6">
        <p className="mb-3">{query.error.message}</p>
        <button className="button-line" onClick={() => query.refetch()}>
          Try again
        </button>
      </div>
    )
  return (
    <p role="status" className="py-6">
      Getting this ready...
    </p>
  )
}
