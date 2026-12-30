import type { Metadata } from 'next'
import { OpenSource } from './open-source'

export const metadata: Metadata = { title: 'Open source' }

export default function Page() {
  return <OpenSource />
}
