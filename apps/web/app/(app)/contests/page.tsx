import type { Metadata } from 'next'
import { Contests } from './contests'

export const metadata: Metadata = { title: 'Contests' }

export default function Page() {
  return <Contests />
}
