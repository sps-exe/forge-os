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

export async function askCodeforces<T>(path: string, retry = true): Promise<T | null> {
  const res = await get(`https://codeforces.com/api/${path}`)
  const json = await res.json()
  if (json.status === 'OK') return json.result
  if (/not found/i.test(json.comment)) return null
  // Codeforces allows about one question every two seconds.
  if (retry && /limit/i.test(json.comment)) {
    await new Promise((done) => setTimeout(done, 2100))
    return askCodeforces<T>(path, false)
  }
  throw new Error(json.comment)
}

/** Contests shown in a rating chart. */
const HISTORY = 40

async function leetcode(username: string) {
  const { matchedUser, userContestRanking, userContestRankingHistory, recentAcSubmissionList } =
    await askLeetCode<{
      matchedUser: {
        username: string
        submitStatsGlobal: { acSubmissionNum: { difficulty: string; count: number }[] }
      } | null
      userContestRanking: { rating: number; globalRanking: number } | null
      userContestRankingHistory: { attended: boolean; rating: number }[] | null
      recentAcSubmissionList: { titleSlug: string }[] | null
    }>(
      `query ($username: String!) {
      matchedUser(username: $username) {
        username
        submitStatsGlobal { acSubmissionNum { difficulty count } }
      }
      userContestRanking(username: $username) { rating globalRanking }
      userContestRankingHistory(username: $username) { attended rating }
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
    rank: userContestRanking?.globalRanking
      ? `#${userContestRanking.globalRanking.toLocaleString('en')}`
      : null,
    details: {
      easy: solved('Easy'),
      medium: solved('Medium'),
      hard: solved('Hard'),
      recent: [...new Set(recentAcSubmissionList?.map((s) => s.titleSlug))],
      history: (userContestRankingHistory ?? [])
        .filter((c) => c.attended)
        .slice(-HISTORY)
        .map((c) => Math.round(c.rating)),
    },
  }
}

async function codeforces(handle: string) {
  type User = { handle: string; rating?: number; maxRating?: number; rank?: string }
  const name = encodeURIComponent(handle)
  type Sent = { verdict?: string; creationTimeSeconds: number; problem: { rating?: number } }
  // One after another: asked all at once, Codeforces refuses some of them.
  const users = await askCodeforces<User[]>(`user.info?handles=${name}`)
  // The chart and the submissions are extras. Without them, the numbers are still worth showing.
  const contests = users
    ? await askCodeforces<{ newRating: number }[]>(`user.rating?handle=${name}`).catch(() => null)
    : null
  const sent = users
    ? await askCodeforces<Sent[]>(`user.status?handle=${name}&from=1&count=40`).catch(() => null)
    : null
  const user = users?.[0]
  if (!user) return null
  return {
    handle: user.handle,
    rating: user.rating ?? null,
    maxRating: user.maxRating ?? null,
    rank: user.rank ?? null,
    details: {
      history: (contests ?? []).slice(-HISTORY).map((c) => c.newRating),
      accepted: sent
        ?.filter((s) => s.verdict === 'OK')
        .map((s) => ({
          at: new Date(s.creationTimeSeconds * 1000).toISOString(),
          rating: s.problem.rating ?? null,
        })),
    },
  }
}

export async function askGitHub<T>(path: string): Promise<T> {
  const res = await get(`https://api.github.com/${path}`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'forge-os' },
    next: { revalidate: 3600 },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

/** GitHub's API needs a token for contributions, so this reads the public profile calendar. */
async function github(handle: string) {
  const name = encodeURIComponent(handle)
  const [res, user, repos] = await Promise.all([
    get(`https://github.com/users/${name}/contributions`),
    // Without a token GitHub answers 60 of these an hour, so they are extras.
    askGitHub<{ followers: number }>(`users/${name}`).catch(() => null),
    askGitHub<{ stargazers_count: number; language: string | null; fork: boolean }[]>(
      `users/${name}/repos?per_page=100&sort=pushed`,
    ).catch(() => null),
  ])
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const { streak, details } = readContributions(await res.text())
  const own = repos?.filter((r) => !r.fork)
  const count = new Map<string, number>()
  for (const { language } of own ?? [])
    if (language) count.set(language, (count.get(language) ?? 0) + 1)
  return {
    streak,
    details: {
      ...details,
      followers: user?.followers,
      stars: own?.reduce((sum, r) => sum + r.stargazers_count, 0),
      languages: [...count]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([language]) => language),
    },
  }
}

export function readContributions(html: string) {
  const total = html.match(/([\d,]+)\s+contributions?\s+in the last year/)?.[1]
  const days = [...html.matchAll(/data-date="([\d-]+)"[^>]*data-level="(\d)"/g)]
    .map(([, day, level]) => ({ day: day!, level: level!, active: level !== '0' }))
    .sort((a, b) => a.day.localeCompare(b.day))
  if (!total || !days.length) throw new Error('The contributions page has changed')
  const calendar = days.map((d) => d.level).join('')
  const lastDay = days.filter((d) => d.active).at(-1)?.day
  // GitHub counts every day, so rest days end this streak. An empty last day is not over yet.
  const reversed = days.reverse()
  if (!reversed[0]!.active) reversed.shift()
  const end = reversed.findIndex((d) => !d.active)
  return {
    streak: end === -1 ? reversed.length : end,
    details: { year: Number(total.replaceAll(',', '')), calendar, lastDay },
  }
}
