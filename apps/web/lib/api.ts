'use client'

import { useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Forge, handle, type Lookup } from '@forge/shared'
import type { Contest } from './contests'
import type { Issue, Language } from './issues'
import { TRIAL_COOKIE } from './trial'
import { touchSample, trialLookup, trialStore } from './trial-store'

async function fetchData(method: string, path: string, body?: unknown) {
  const res = await fetch(`/api/v1/${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw new Error('You seem to be offline. Check your internet and try again.')
  })
  // The account behind this cookie is gone, so only signing in again can help.
  if (res.status === 401) location.assign('/sign-in?error=SessionRequired')
  const json = await res.json().catch(() => null)
  if (!res.ok || !json) throw new Error(json?.error ?? 'Something went wrong. Try again.')
  return json.data
}

const realLookup: Lookup = (platform, handle) =>
  fetchData('GET', `lookup?${new URLSearchParams({ platform, handle })}`)

const trial = new Forge(trialStore, trialLookup(realLookup))

const inTrial = () => document.cookie.split('; ').includes(`${TRIAL_COOKIE}=1`)

async function inBrowser(method: string, path: string, body?: unknown) {
  try {
    const answer = await handle(trial, method, path, body)
    // Reading a site again changes nothing the visitor wrote.
    if (method !== 'GET' && !path.startsWith('stats/')) touchSample()
    return answer
  } catch (error) {
    // A programming error has no words a person can use.
    if (error instanceof TypeError || error instanceof RangeError)
      throw new Error('Something went wrong. Reload the page.')
    throw error
  }
}

const send = async (method: string, path: string, body?: unknown) =>
  (await (inTrial() ? inBrowser(method, path, body) : fetchData(method, path, body))) ?? null

export type Answer<K extends keyof Forge> = Awaited<ReturnType<Forge[K]>>

/** `of` tells apart answers from the same address, such as numbers for a changed username. */
const useGet = <T>(path: string, enabled = true, of = '') =>
  useQuery({ queryKey: [path, of], queryFn: () => send('GET', path) as Promise<T>, enabled })

export const useMe = () => useGet<Answer<'me'>>('me')
export const useTasks = () => useGet<Answer<'tasks'>>('tasks')
export const useCards = () => useGet<Answer<'cards'>>('cards')
export const useAccounts = () => useGet<Answer<'accounts'>>('accounts')
export const useGoals = () => useGet<Answer<'goals'>>('goals')
export const useProgress = () => useGet<Answer<'progress'>>('progress')
export const useStats = (platform: string, handle: string | undefined) =>
  useGet<Answer<'stats'>>(`stats/${platform}`, Boolean(handle), handle)

export const useContests = () =>
  useQuery({
    queryKey: ['contests'],
    queryFn: () =>
      fetchData('GET', 'contests') as Promise<{ contests: Contest[]; missing: string[] }>,
    staleTime: 10 * 60 * 1000,
  })

export const useIssues = (language: Language) =>
  useQuery({
    queryKey: ['issues', language],
    queryFn: () => fetchData('GET', `issues?language=${language}`) as Promise<Issue[]>,
    staleTime: 30 * 60 * 1000,
  })

const refreshed = ['me', 'tasks', 'cards', 'accounts', 'progress', 'goals']

export function useRefresh() {
  const queries = useQueryClient()
  return useCallback(
    () => queries.invalidateQueries({ predicate: (q) => refreshed.includes(`${q.queryKey[0]}`) }),
    [queries],
  )
}

export function useSend<Body, T = null>(method: string, path: string) {
  const refresh = useRefresh()
  const mutation = useMutation({
    mutationFn: (body: Body) => send(method, path, body) as Promise<T>,
    onError: (error) => toast.error(error.message),
    // After deleting an account there is nothing left to read.
    onSettled: method === 'DELETE' && path === 'me' ? undefined : refresh,
  })
  const { mutateAsync, isPending } = mutation
  /** `onSuccess` also runs when the pressed button is gone by then, unlike the library's own one. */
  const mutate = useCallback(
    (body: Body, { onSuccess }: { onSuccess?: (answer: T) => void } = {}) =>
      void mutateAsync(body).then(onSuccess, () => {}),
    [mutateAsync],
  )
  return { mutate, isPending }
}
