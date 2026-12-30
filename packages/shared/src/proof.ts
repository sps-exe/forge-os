import { dayIn, type Day } from './days'
import type { Account, Task } from './types'

/** The next hundred above the person's rating, which is just hard enough. */
export const codeforcesTarget = (rating: number | null | undefined) =>
  rating ? Math.min(3400, Math.floor(rating / 100) * 100 + 100) : 800

/** One small task a day for each coding site that is connected. LeetCode has the plan problem. */
export function siteTasks(owner: string, day: Day, accounts: Account[]): Task[] {
  return accounts.flatMap(({ platform, handle, stats }): Task[] => {
    if (platform === 'CODEFORCES') {
      const target = codeforcesTarget(stats?.rating)
      return [
        {
          id: `${owner}-${day}-codeforces`,
          type: 'CODEFORCES_PRACTICE',
          title: `Solve a Codeforces problem rated ${target} or higher`,
          url: `https://codeforces.com/problemset?tags=${target}-${target + 100}`,
          status: 'PENDING',
        },
      ]
    }
    if (platform === 'GITHUB')
      return [
        {
          id: `${owner}-${day}-github`,
          type: 'GITHUB_CONTRIBUTION',
          title: 'Add one contribution on GitHub',
          url: `https://github.com/${encodeURIComponent(handle)}`,
          status: 'PENDING',
        },
      ]
    return []
  })
}

/** Whether the site itself shows that today's task was done. LeetCode is handled when it is read. */
export function isProven(task: Task, accounts: Account[], day: Day, timezone: string) {
  const details = (platform: string) =>
    accounts.find((a) => a.platform === platform)?.stats?.details
  if (task.type === 'GITHUB_CONTRIBUTION') return (details('GITHUB')?.lastDay ?? '') >= day
  if (task.type !== 'CODEFORCES_PRACTICE') return false
  const target = Number(task.url?.match(/tags=(\d+)-/)?.[1])
  return (details('CODEFORCES')?.accepted ?? []).some(
    (a) => (a.rating ?? 0) >= target && dayIn(timezone, new Date(a.at)) === day,
  )
}
