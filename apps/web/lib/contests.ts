import { askCodeforces, askLeetCode } from './sites'

export interface Contest {
  id: string
  site: 'LeetCode' | 'Codeforces'
  name: string
  url: string
  startsAt: string
  minutes: number
}

async function fromLeetCode(): Promise<Contest[]> {
  const { topTwoContests } = await askLeetCode<{
    topTwoContests: { title: string; titleSlug: string; startTime: number; duration: number }[]
  }>('{ topTwoContests { title titleSlug startTime duration } }')
  return topTwoContests.map((c) => ({
    id: c.titleSlug,
    site: 'LeetCode',
    name: c.title,
    url: `https://leetcode.com/contest/${c.titleSlug}/`,
    startsAt: new Date(c.startTime * 1000).toISOString(),
    minutes: c.duration / 60,
  }))
}

async function fromCodeforces(): Promise<Contest[]> {
  type Row = {
    id: number
    name: string
    phase: string
    startTimeSeconds?: number
    durationSeconds: number
  }
  const rows = (await askCodeforces<Row[]>('contest.list?gym=false')) ?? []
  return rows
    .filter((c) => c.phase === 'BEFORE' && c.startTimeSeconds)
    .map((c) => ({
      id: `codeforces-${c.id}`,
      site: 'Codeforces',
      name: c.name,
      url: `https://codeforces.com/contests/${c.id}`,
      startsAt: new Date(c.startTimeSeconds! * 1000).toISOString(),
      minutes: c.durationSeconds / 60,
    }))
}

/** `missing` names the sites that did not answer, so an outage is not shown as "no contests". */
export async function upcomingContests(now = new Date()) {
  const [leetcode, codeforces] = await Promise.allSettled([fromLeetCode(), fromCodeforces()])
  const found = [leetcode, codeforces].flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
  return {
    contests: found
      .filter((c) => new Date(c.startsAt) > now)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .slice(0, 12),
    missing: [
      ...(leetcode.status === 'rejected' ? ['LeetCode'] : []),
      ...(codeforces.status === 'rejected' ? ['Codeforces'] : []),
    ],
  }
}
