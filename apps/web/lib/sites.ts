import {
  ForgeError,
  PLATFORM_NAMES,
  type Lookup,
  type Platform,
  type PlatformStats,
} from '@forge/shared'

/** To support another coding site, add one function here. Null means there is no such user. */
const SITES: Record<Platform, (handle: string) => Promise<Partial<PlatformStats> | null>> = {
  LEETCODE: leetcode,
  CODEFORCES: codeforces,
  GITHUB: github,
}

export const lookup: Lookup = async (platform, handle) => {
  const site = PLATFORM_NAMES[platform]
  const found = await SITES[platform](handle).catch((error) => {
    console.warn(`${site} lookup failed:`, error)
    throw new ForgeError(503, `${site} is not answering right now. Try again in a few minutes.`)
  })
  if (!found)
    throw new ForgeError(404, `${site} has no user called "${handle}". Check the spelling.`)
  return {
    handle,
    solvedCount: null,
    rating: null,
    maxRating: null,
    rank: null,
    streak: null,
    details: {},
    ...found,
    capturedAt: new Date().toISOString(),
  }
}

const get = (url: string, init?: RequestInit) =>
  fetch(url, { signal: AbortSignal.timeout(8000), next: { revalidate: 60 }, ...init })

export async function askLeetCode<T>(query: string, variables = {}): Promise<T> {
  const res = await get('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com' },
    body: JSON.stringify({ query, variables }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const { data } = await res.json()
  if (!data) throw new Error('No data')
  return data
}

export async function askCodeforces<T>(path: string): Promise<T | null> {
  const res = await get(`https://codeforces.com/api/${path}`)
  const json = await res.json()
  if (json.status === 'OK') return json.result
  if (/not found/i.test(json.comment)) return null
  throw new Error(json.comment)
}

async function leetcode(username: string) {
  const { matchedUser, userContestRanking, recentAcSubmissionList } = await askLeetCode<{
    matchedUser: {
      username: string
      submitStatsGlobal: { acSubmissionNum: { difficulty: string; count: number }[] }
    } | null
    userContestRanking: { rating: number } | null
    recentAcSubmissionList: { titleSlug: string }[] | null
  }>(
    `query ($username: String!) {
      matchedUser(username: $username) {
        username
        submitStatsGlobal { acSubmissionNum { difficulty count } }
      }
      userContestRanking(username: $username) { rating }
      recentAcSubmissionList(username: $username, limit: 20) { titleSlug }
    }`,
    { username },
  )
  if (!matchedUser) return null
  const { acSubmissionNum } = matchedUser.submitStatsGlobal
  const solved = (level: string) => acSubmissionNum.find((c) => c.difficulty === level)?.count ?? 0
  return {
    handle: matchedUser.username,
    solvedCount: solved('All'),
    rating: userContestRanking ? Math.round(userContestRanking.rating) : null,
    details: {
      easy: solved('Easy'),
      medium: solved('Medium'),
      hard: solved('Hard'),
      recent: [...new Set(recentAcSubmissionList?.map((s) => s.titleSlug))],
    },
  }
}

async function codeforces(handle: string) {
  type User = { handle: string; rating?: number; maxRating?: number; rank?: string }
  const users = await askCodeforces<User[]>(`user.info?handles=${encodeURIComponent(handle)}`)
  const user = users?.[0]
  if (!user) return null
  return {
    handle: user.handle,
    rating: user.rating ?? null,
    maxRating: user.maxRating ?? null,
    rank: user.rank ?? null,
  }
}

/** GitHub's API needs a token for contributions, so this reads the public profile calendar. */
async function github(handle: string) {
  const res = await get(`https://github.com/users/${encodeURIComponent(handle)}/contributions`)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return readContributions(await res.text())
}

export function readContributions(html: string) {
  const total = html.match(/([\d,]+)\s+contributions?\s+in the last year/)?.[1]
  const days = [...html.matchAll(/data-date="([\d-]+)"[^>]*data-level="(\d)"/g)]
    .map(([, day, level]) => ({ day: day!, active: level !== '0' }))
    .sort((a, b) => a.day.localeCompare(b.day))
  if (!total || !days.length) throw new Error('The contributions page has changed')
  // GitHub counts every day, so rest days end this streak. An empty last day is not over yet.
  const reversed = days.reverse()
  if (!reversed[0]!.active) reversed.shift()
  const end = reversed.findIndex((d) => !d.active)
  return {
    streak: end === -1 ? reversed.length : end,
    details: { year: Number(total.replaceAll(',', '')) },
  }
}
