import { upcomingContests } from '@/lib/contests'
import { respond } from '@/lib/respond'

export const dynamic = 'force-dynamic'

export const GET = () => respond(() => upcomingContests())
