'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { Toaster } from 'sonner'

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 60 * 1000, retry: 1 } } }),
  )
  return (
    <QueryClientProvider client={client}>
      {children}
      <Toaster
        position="bottom-center"
        visibleToasts={1}
        duration={3500}
        mobileOffset={{ bottom: 80 }}
        toastOptions={{
          style: {
            background: '#23161a',
            color: '#ffc93c',
            border: '2px solid #ffc93c',
            fontSize: 16,
            fontFamily: 'inherit',
          },
        }}
      />
    </QueryClientProvider>
  )
}
