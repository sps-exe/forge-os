import { expect, it } from 'vitest'
import { bent } from './smithy'

it('bends a straight bar into a link whose ends meet', () => {
  const gap = (bend: number) => {
    const iron = bent(bend, 100)
    const [a, b] = [iron[0]!, iron.at(-1)!]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  expect(new Set(bent(0, 100).map((p) => Math.abs(p.y)))).toEqual(new Set([0]))
  expect(gap(0)).toBeGreaterThan(gap(0.5))
  // The bar is 14 thick at this size, so its round ends overlap.
  expect(gap(1)).toBeLessThan(14)
})
