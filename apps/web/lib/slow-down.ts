import { ForgeError } from '@forge/shared'

// shortcut: counts per server instance, move to a shared store if someone abuses the lookups
const recent = new Map<string, number[]>()

/** Protects the coding sites from us: 20 lookups a minute for each visitor. */
export function slowDown(visitor: string) {
  const minuteAgo = Date.now() - 60_000
  const calls = (recent.get(visitor) ?? []).filter((at) => at > minuteAgo)
  if (calls.length >= 20) throw new ForgeError(429, 'That was a lot of requests. Wait a minute.')
  if (recent.size > 5000) recent.clear()
  recent.set(visitor, [...calls, Date.now()])
}
