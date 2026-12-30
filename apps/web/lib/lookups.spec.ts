import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Contest } from './contests'
import { calendarFile, googleCalendarUrl } from './calendar'
import { upcomingContests } from './contests'
import { lookup, readContributions } from './sites'

type Reply = { status?: number; body: unknown }

/** Answers each request from the first entry whose key is part of the address. */
function answer(replies: Record<string, Reply | Error>) {
  vi.stubGlobal('fetch', async (url: string) => {
    const reply = Object.entries(replies).find(([part]) => url.includes(part))?.[1]
    if (!reply || reply instanceof Error) throw reply ?? new Error(`No reply for ${url}`)
    const text = typeof reply.body === 'string' ? reply.body : JSON.stringify(reply.body)
    return new Response(text, { status: reply.status ?? 200 })
  })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('lookup', () => {
  it('reads a LeetCode profile and its last solved problems', async () => {
    answer({
      'leetcode.com': {
        body: {
          data: {
            matchedUser: {
              username: 'Asha',
              submitStatsGlobal: {
                acSubmissionNum: [
                  { difficulty: 'All', count: 9 },
                  { difficulty: 'Easy', count: 9 },
                ],
              },
            },
            userContestRanking: null,
            recentAcSubmissionList: [{ titleSlug: 'two-sum' }, { titleSlug: 'two-sum' }],
          },
        },
      },
    })
    expect(await lookup('LEETCODE', 'asha')).toMatchObject({
      handle: 'Asha',
      solvedCount: 9,
      rating: null,
      details: { easy: 9, medium: 0, hard: 0, recent: ['two-sum'] },
    })
  })

  it('tells an unknown name apart from a site that is down', async () => {
    answer({
      'leetcode.com': { body: { errors: [{}], data: { matchedUser: null } } },
      'codeforces.com': { status: 400, body: { status: 'FAILED', comment: 'User not found' } },
      'github.com': { status: 404, body: '' },
    })
    for (const site of ['LEETCODE', 'CODEFORCES', 'GITHUB'] as const)
      await expect(lookup(site, 'nobody')).rejects.toMatchObject({ status: 404 })

    answer({
      'leetcode.com': { status: 429, body: '' },
      'codeforces.com': { status: 503, body: '<html>' },
      'github.com': new Error('timeout'),
    })
    for (const site of ['LEETCODE', 'CODEFORCES', 'GITHUB'] as const)
      await expect(lookup(site, 'asha')).rejects.toMatchObject({ status: 503 })
  })
})

describe('GitHub calendar', () => {
  const page = (levels: number[]) =>
    levels.map((l, i) => `<td data-date="2026-12-0${i + 1}" id="d" data-level="${l}">`).join('') +
    '<h2>\n 1,204\n contributions\n in the last year</h2>'

  it('counts the current run, and an empty last day does not end it', () => {
    expect(readContributions(page([1, 0, 2, 1]))).toEqual({
      streak: 2,
      details: { year: 1204, calendar: '1021', lastDay: expect.any(String) },
    })
    expect(readContributions(page([1, 0, 2, 1, 0]))).toMatchObject({ streak: 2 })
    expect(readContributions(page([1, 1, 0, 0]))).toMatchObject({ streak: 0 })
  })

  it('fails loudly when the page has changed', () => {
    expect(() => readContributions('<html></html>')).toThrow()
  })
})

describe('contests', () => {
  const now = new Date('2026-12-23T00:00:00Z')
  const at = (iso: string) => Date.parse(iso) / 1000
  const codeforces = {
    body: {
      status: 'OK',
      result: [
        {
          id: 3,
          name: 'Far',
          phase: 'BEFORE',
          startTimeSeconds: at('2027-02-01T00:00:00Z'),
          durationSeconds: 7200,
        },
        {
          id: 2,
          name: 'Near',
          phase: 'BEFORE',
          startTimeSeconds: at('2026-12-24T14:35:00Z'),
          durationSeconds: 9000,
        },
        {
          id: 1,
          name: 'Over',
          phase: 'FINISHED',
          startTimeSeconds: at('2026-12-01T00:00:00Z'),
          durationSeconds: 1,
        },
      ],
    },
  }

  it('puts the nearest first', async () => {
    answer({
      'codeforces.com': codeforces,
      'leetcode.com': {
        body: {
          data: {
            topTwoContests: [
              {
                title: 'Weekly',
                titleSlug: 'weekly',
                startTime: at('2026-12-27T02:30:00Z'),
                duration: 5400,
              },
            ],
          },
        },
      },
    })
    const { contests, missing } = await upcomingContests(now)
    expect(contests.map((c) => c.name)).toEqual(['Near', 'Weekly', 'Far'])
    expect(missing).toEqual([])
  })

  it('names a site that did not answer', async () => {
    answer({ 'codeforces.com': codeforces, 'leetcode.com': new Error('down') })
    const { contests, missing } = await upcomingContests(now)
    expect(contests).toHaveLength(2)
    expect(missing).toEqual(['LeetCode'])
  })

  it('writes the right time into calendars', () => {
    const contest: Contest = {
      id: 'c1',
      site: 'Codeforces',
      name: 'Round 1; Div. 2, rated',
      url: 'https://codeforces.com/contests/1',
      startsAt: '2026-12-31T23:30:00.000Z',
      minutes: 90,
    }
    const file = calendarFile(contest, 0)
    expect(file).toContain('DTSTART:20261231T233000Z\r\nDTEND:20270101T010000Z')
    expect(file).toContain('SUMMARY:Codeforces: Round 1\\; Div. 2\\, rated')
    expect(new URL(googleCalendarUrl(contest)).searchParams.get('dates')).toBe(
      '20261231T233000Z/20270101T010000Z',
    )
  })
})
