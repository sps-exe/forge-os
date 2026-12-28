'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { PLATFORM_NAMES, PLATFORMS, type Platform } from '@forge/shared'
import { leave } from '@/app/actions'
import { Loaded } from '@/components/loaded'
import { PlanForm } from '@/components/plan-form'
import { useAccounts, useMe, useProgress, useRefresh, useSend } from '@/lib/api'
import { exportState, importState, showSample } from '@/lib/trial-store'

const ADDRESS: Record<Platform, string> = {
  LEETCODE: 'leetcode.com/u/',
  CODEFORCES: 'codeforces.com/profile/',
  GITHUB: 'github.com/',
}

function Site({ platform, handle }: { platform: Platform; handle?: string }) {
  const name = PLATFORM_NAMES[platform]
  const [text, setText] = useState('')
  const connect = useSend<{ platform: Platform; handle: string }>('POST', 'accounts')
  const disconnect = useSend<{ platform: Platform }>('DELETE', 'accounts')

  if (handle)
    return (
      <li className="flex items-center justify-between gap-4">
        <p className="min-w-0 break-words leading-snug">
          <b>{name}</b>
          <br />
          {handle === 'sample' ? 'Sample numbers. Remove them to add your own name.' : handle}
        </p>
        <button
          className="link shrink-0"
          disabled={disconnect.isPending}
          onClick={() => disconnect.mutate({ platform })}
        >
          Remove<span className="sr-only"> {name}</span>
        </button>
      </li>
    )
  return (
    <li>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          connect.mutate({ platform, handle: text }, { onSuccess: () => toast(`${name} added.`) })
        }}
      >
        <label htmlFor={platform} className="label">
          Your {name} name
        </label>
        <div className="flex gap-3">
          <input
            id={platform}
            className="field min-w-0 flex-1"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={40}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            aria-describedby={`${platform}-help`}
            required
          />
          <button className="button-ink shrink-0" disabled={connect.isPending}>
            {connect.isPending ? 'Looking...' : 'Add'}
          </button>
        </div>
        <p id={`${platform}-help`} className="mt-1 break-words">
          The last part of {ADDRESS[platform]}
          <b>name</b>
        </p>
      </form>
    </li>
  )
}

function Person({ name, goal }: { name: string | null; goal: string | null }) {
  const save = useSend<Record<string, FormDataEntryValue>>('PATCH', 'me')
  return (
    <section className="tile">
      <h2 className="text-4xl">You</h2>
      <form
        className="mt-3 space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          save.mutate(Object.fromEntries(new FormData(event.currentTarget)), {
            onSuccess: () => toast('Saved. You see it on the Today page.'),
          })
        }}
      >
        <label className="block">
          <span className="label">Your name</span>
          <input
            name="displayName"
            className="field"
            maxLength={40}
            defaultValue={name ?? ''}
            autoComplete="given-name"
          />
        </label>
        <label className="block">
          <span className="label">What are you working towards?</span>
          <textarea
            name="bio"
            className="field"
            rows={2}
            maxLength={280}
            defaultValue={goal ?? ''}
            placeholder="A summer internship as a backend developer"
          />
        </label>
        <button className="button-ink" disabled={save.isPending}>
          Save
        </button>
      </form>
    </section>
  )
}

function saveCopy() {
  const url = URL.createObjectURL(new Blob([exportState()], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'forge-os.json'
  link.click()
  URL.revokeObjectURL(url)
}

/** Browser data goes away with the site data, so it can be kept in a file and loaded again. */
function Copy() {
  const refresh = useRefresh()
  return (
    <div className="mt-4">
      <p>Keep a copy, or move it to another device.</p>
      <div className="mt-2 flex flex-wrap gap-3">
        <button className="button-line" onClick={saveCopy}>
          Download a copy
        </button>
        <label className="button-line cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px]">
          Load a copy
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={async (event) => {
              const input = event.currentTarget
              const file = input.files?.[0]
              input.value = ''
              if (!file || !confirm('Replace what is in this browser with the copy?')) return
              if (!importState(await file.text()))
                return void toast.error('This file is not a Forge OS copy.')
              void refresh()
              toast('Copy loaded.')
            }}
          />
        </label>
      </div>
    </div>
  )
}

function Data({ kind, email }: { kind: string; email: string | null }) {
  const removeAll = useSend<void>('DELETE', 'me')
  const refresh = useRefresh()
  const account = kind === 'account'
  return (
    <section className="tile">
      <h2 className="text-4xl">{account ? 'Your account' : 'Your data'}</h2>
      <p className="mb-4 mt-2 break-words">
        {account
          ? `Signed in as ${email}`
          : 'Everything is saved in this browser. Only names you add under coding sites are sent, to look up their public numbers.'}
      </p>
      <div className="flex flex-wrap gap-3">
        {account && (
          <form action={leave}>
            <button className="button-ink">Sign out</button>
          </form>
        )}
        {kind === 'browser' && (
          <button
            className="button-line"
            onClick={() => {
              if (!confirm('Show the sample again? Your own plan, cards and streak will be lost.'))
                return
              showSample()
              void refresh()
            }}
          >
            Show the sample
          </button>
        )}
        <button
          className="button-line"
          disabled={removeAll.isPending}
          onClick={() => {
            const what = account
              ? 'your account, plan, cards and streak'
              : 'the plan, cards and streak'
            if (!confirm(`Delete ${what}? This cannot be undone.`)) return
            removeAll.mutate(undefined, {
              onSuccess: () => {
                if (account) return void leave()
                void refresh()
                toast('Deleted. You can start again.')
              },
            })
          }}
        >
          {account ? 'Delete my account' : 'Delete everything'}
        </button>
      </div>
      {!account && <Copy />}
    </section>
  )
}

export function Settings() {
  const me = useMe()
  const accounts = useAccounts()
  const { data: progress } = useProgress()
  const savePlan = useSend<{ timezone: string }>('PATCH', 'me')

  return (
    <div className="wrap pt-8">
      <h1 className="title">Settings</h1>
      <Loaded query={me}>
        {({ kind, email, ...plan }) => (
          <div className="mt-7 grid items-start gap-6 lg:grid-cols-2">
            <section className="tile min-w-0">
              <h2 className="mb-4 text-4xl">Your plan</h2>
              <PlanForm
                key={`${plan.interviewOn}-${plan.startRound}`}
                plan={plan}
                solved={progress?.topics
                  .flatMap((t) => t.problems)
                  .filter((p) => p.state !== 'new')
                  .map((p) => p.slug)}
                button="Save my plan"
                onSaved={() => toast('Plan saved.')}
              />
              <label className="mt-10 block max-w-2xl">
                <span className="label text-lg">Time zone</span>
                <select
                  className="field"
                  value={plan.timezone}
                  onChange={(e) =>
                    savePlan.mutate(
                      { timezone: e.target.value },
                      { onSuccess: () => toast('Time zone saved.') },
                    )
                  }
                >
                  {[...new Set([plan.timezone, ...Intl.supportedValuesOf('timeZone')])].map(
                    (zone) => (
                      <option key={zone} value={zone}>
                        {zone.replaceAll('_', ' ')}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <p className="mt-1">Your new list starts at midnight in this time zone.</p>
            </section>
            <div className="grid min-w-0 gap-6">
              <Person name={plan.displayName} goal={plan.bio} />
              <section className="tile">
                <h2 className="text-4xl">Your coding sites</h2>
                <p className="mb-4 mt-2">
                  Forge OS reads your public page. It never needs a password.
                </p>
                <Loaded query={accounts}>
                  {(list) => (
                    <ul className="rows">
                      {PLATFORMS.map((platform) => {
                        const handle = list.find((a) => a.platform === platform)?.handle
                        return (
                          <Site key={`${platform}-${handle}`} platform={platform} handle={handle} />
                        )
                      })}
                    </ul>
                  )}
                </Loaded>
              </section>
              <Data kind={kind} email={email} />
            </div>
          </div>
        )}
      </Loaded>
    </div>
  )
}
