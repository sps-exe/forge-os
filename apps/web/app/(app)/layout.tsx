import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { Shell } from '@/components/shell'
import { currentUserId } from '@/lib/auth'
import { TRIAL_COOKIE } from '@/lib/trial'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const trial = (await cookies()).get(TRIAL_COOKIE)?.value === '1'
  if (!trial && !(await currentUserId())) redirect('/sign-in')
  return <Shell trial={trial}>{children}</Shell>
}
