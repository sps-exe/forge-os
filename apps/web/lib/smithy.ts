import type { LinkState } from '@forge/shared'
import { COLORS, HEAT } from './colors'

export interface SmithyState {
  /** The finished part of today's link, from 0 to 1. */
  share: number
  /** The last days, oldest first. The last one is today. Never empty. */
  chain: { state: LinkState; label: string }[]
  /** Where the anvil stands, as a part of the width. */
  anvilAt: number
  /** Where the chain starts, as a part of the width. It always ends at the right edge. */
  chainFrom: number
  /** The number of the day, shown when today's link is closed. */
  days?: number
}

interface Point {
  x: number
  y: number
}
interface Knot extends Point {
  px: number
  py: number
}
interface Spark extends Point {
  vx: number
  vy: number
  life: number
  size: number
  color: string
}

const STEP = 1 / 60
/** The hooks are a little closer together than the chain is long, so it hangs down. */
const SLACK = 0.991
const ANVIL =
  'M842 290h262v28h-50c-28 6-34 20-26 36h34v26H890v-26h34c8-18 0-32-32-36-26-4-42-12-50-28z'
const MORTAR = '#8e1d0c'
const HEARTH = '#56110a'
const STEEL = '#4d63b5'
const WOOD = '#d9822b'
/** The floor is thin, because the dark bar under the canvas continues it. */
const FLOOR = 14
/** How high the anvil and the raised hammer reach above the floor, before scaling. */
const TALL = 490
const TAP_EVERY = 3.8
const FLIGHT = 1.9

/** The size of a link next to the distance between two links. */
const THICK = 0.14
const RADIUS = 0.24
const STRAIGHT = 1 + 1.15 * THICK - 2 * RADIUS
const ROUND = 2 * STRAIGHT + 2 * Math.PI * RADIUS

const ease = (t: number) => 1 - (1 - t) ** 3
const range = (t: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (t - from) / (to - from)))

/** The middle line of today's iron: a straight bar at 0, a closed link at 1. */
export function bent(bend: number, size: number): Point[] {
  const half = (side: 1 | -1) => {
    const points: Point[] = []
    const steps = 48
    const ds = ROUND / 2 / steps
    let x = 0
    let y = 0
    let angle = 0
    for (let i = 0; i < steps; i += 1) {
      const s = (i + 0.5) * ds
      const inCurve = s > STRAIGHT / 2 && s < STRAIGHT / 2 + Math.PI * RADIUS
      if (inCurve) angle += (ds / RADIUS) * bend
      x += Math.cos(angle) * ds
      y -= Math.sin(angle) * ds
      points.push({ x: side * x * size, y: y * size })
    }
    return points
  }
  return [...half(-1).reverse(), { x: 0, y: 0 }, ...half(1)]
}

/**
 * Draws the forge: a chain with one link for each day, and today's link on the anvil. The chain is a
 * row of knots that keep their distance (Verlet integration), so it swings when it is touched.
 */
export function startSmithy(canvas: HTMLCanvasElement, first: SmithyState, calm: boolean) {
  const ctx = canvas.getContext('2d')!
  const anvil = new Path2D(ANVIL)
  const font = getComputedStyle(canvas).fontFamily
  let state = first
  let width = 0
  let height = 0
  let unit = 1
  let pitch = 60
  let links = state.chain
  let knots: Knot[] = []
  let sparks: Spark[] = []

  let bend = state.share
  let bendSpeed = 0
  let warmth = 1
  let shown = state.share
  let hit = Infinity
  let landed = false
  let clock = 0
  let flash = 0
  let ember = 0
  let firework = 0
  let tapped = false
  let chainBottom = 0
  let embers: Spark[] = []
  const poster = getComputedStyle(canvas).getPropertyValue('--font-poster') || font
  let flight = state.share >= 1 ? 1 : 0
  let held: number | null = null
  let pointer: Point | null = null
  let frame = 0
  let last = 0
  let rest = 0

  const anvilX = () => width * state.anvilAt
  const floorY = () => height - FLOOR
  const faceY = () => floorY() - 153 * unit
  const room = () => width * (1 - state.chainFrom)
  const thick = () => pitch * THICK
  const piece = () => 132 * unit

  function layChain() {
    const start = width * state.chainFrom
    const small = height < 300
    links = state.chain.slice(room() < 700 ? -7 : -14)
    pitch = Math.min((room() - 56) / (links.length * SLACK), 104)
    const span = links.length * pitch * SLACK
    const left = start + (room() - span) / 2
    const top = small ? 22 : 34
    const sag = pitch * links.length * (small ? 0.035 : 0.052)
    // Under the chain is the letter of each day, and then air. The hammer never gets there.
    chainBottom = top + sag + pitch * 0.34
    unit = Math.max(0.3, Math.min(1.25, room() / 560, (floorY() - chainBottom - 14) / TALL))
    knots = Array.from({ length: links.length + 1 }, (_, i) => {
      const t = i / links.length
      const y = top + Math.sin(Math.PI * t) * sag
      return { x: left + span * t, y, px: left + span * t, py: y }
    })
    if (!calm) return
    for (let i = 0; i < 200; i += 1) moveChain()
  }

  function resize() {
    const box = canvas.getBoundingClientRect()
    if (!box.width || !box.height) return
    if (box.width === width && box.height === height) return
    width = box.width
    height = box.height
    const dense = Math.min(2, devicePixelRatio || 1)
    canvas.width = Math.round(width * dense)
    canvas.height = Math.round(height * dense)
    ctx.setTransform(dense, 0, 0, dense, 0, 0)
    layChain()
    draw()
  }

  function moveChain() {
    for (let i = 1; i < knots.length - 1; i += 1) {
      const k = knots[i]!
      const vx = (k.x - k.px) * 0.985
      const vy = (k.y - k.py) * 0.985
      k.px = k.x
      k.py = k.y
      k.x += vx
      k.y += vy + 0.32
    }
    for (let round = 0; round < 14; round += 1) {
      if (held !== null && pointer) Object.assign(knots[held]!, { x: pointer.x, y: pointer.y })
      for (let i = 0; i < knots.length - 1; i += 1) {
        const a = knots[i]!
        const b = knots[i + 1]!
        const dx = b.x - a.x
        const dy = b.y - a.y
        const gap = Math.hypot(dx, dy) || 1
        const off = (gap - pitch) / gap
        const [aMoves, bMoves] = [i !== 0, i + 1 !== knots.length - 1]
        const share = aMoves && bMoves ? 0.5 : 1
        if (aMoves) {
          a.x += dx * off * share
          a.y += dy * off * share
        }
        if (bMoves) {
          b.x -= dx * off * share
          b.y -= dy * off * share
        }
      }
    }
  }

  /** Where the hammer lands: inside the open iron, or on top once it is closed. */
  const contact = (): Point => {
    const size = piece()
    const base = faceY() - (size * THICK) / 2
    if (flight > 0) return { x: anvilX(), y: faceY() }
    return {
      x: anvilX(),
      y: base - (bend > 0.72 ? 2 * RADIUS * size : 0) - (size * THICK) / 2,
    }
  }

  function burst(at: Point, count: number, fast: number, up = true) {
    for (let i = 0; i < count; i += 1) {
      const angle = up ? -Math.PI * (0.06 + 0.88 * Math.random()) : Math.random() * Math.PI * 2
      const speed = (fast * 0.3 + Math.random() * fast * 0.7) * unit
      sparks.push({
        ...at,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.85,
        life: 0.4 + Math.random() * 0.6,
        size: (3 + Math.random() * 6) * unit,
        color: HEAT[Math.floor(Math.random() * 3)]!,
      })
    }
  }

  /** The blow shakes the wall, and the wall shakes the chain. */
  const shake = (hard: number) => {
    for (const k of knots.slice(1, -1)) k.py += (hard + Math.random() * 3) * unit
  }

  function impact() {
    warmth = Math.min(1, warmth + 0.6)
    burst(contact(), flight > 0 ? 8 : 34, 630)
    shake(2)
  }

  function strike() {
    if (calm) return
    if (hit > 0.2) {
      hit = 0
      landed = false
    }
  }

  function advance() {
    moveChain()
    clock += STEP
    hit += STEP
    if (!landed && hit >= 0.2) {
      landed = true
      impact()
    }
    warmth = Math.max(0.25, warmth - STEP / 26)
    flash = Math.max(0, flash - STEP * 1.4)
    // The iron only gives way once the hammer is down.
    const target = landed || hit === Infinity ? state.share : bend
    bendSpeed += (target - bend) * 150 * STEP
    bendSpeed *= 0.8
    bend = Math.min(1, Math.max(0, bend + bendSpeed * STEP * 6))
    if (state.share < 1) {
      shown += (state.share - shown) * 0.06
      flight = 0
      // A light tap now and then, so the forge never stands still.
      const phase = clock % TAP_EVERY
      if (phase > 0.55 && !tapped && hit > 0.7) {
        tapped = true
        warmth = Math.min(1, warmth + 0.25)
        burst(contact(), 7, 300)
      } else if (phase < 0.5) tapped = false
    } else if (flight < 1 && (flight > 0 || bend > 0.97)) {
      const before = flight
      flight = Math.min(1, flight + STEP / FLIGHT)
      shown += (1 - shown) * 0.06
      if (before < 0.34 && flight >= 0.34) burst(holdAt(), 26, 420, false)
      if (flight === 1) {
        flash = 1
        burst(slot(), 30, 380, false)
        shake(-9)
      }
    } else if (flight === 1) {
      firework -= STEP
      if (firework <= 0) {
        firework = 0.8
        const x = anvilX() + (Math.random() - 0.5) * 460 * unit
        burst({ x, y: chainBottom + Math.random() * 120 * unit }, 22, 330, false)
      }
    }
    ember -= STEP
    if (ember <= 0) {
      ember = 1 / (3 + shown * 14)
      embers.push({
        x: anvilX() + (Math.random() - 0.5) * 340 * unit,
        y: floorY() - 60 * unit,
        vx: (Math.random() - 0.5) * 30 * unit,
        vy: -(50 + Math.random() * 90 + shown * 80) * unit,
        life: 1.2 + Math.random() * 1.4,
        size: (3 + Math.random() * 4) * unit,
        color: HEAT[1 + Math.floor(Math.random() * 2)]!,
      })
    }
    for (const e of embers) {
      e.life -= STEP
      e.x += (e.vx + Math.sin(clock * 3 + e.size) * 14 * unit) * STEP
      e.y += e.vy * STEP
    }
    embers = embers.filter((e) => e.life > 0)
    for (const s of sparks) {
      s.life -= STEP
      s.vy += 900 * unit * STEP
      s.x += s.vx * STEP
      s.y += s.vy * STEP
      if (s.y > floorY() && s.vy > 0) {
        s.y = floorY()
        s.vy *= -0.4
        s.vx *= 0.6
      }
    }
    sparks = sparks.filter((s) => s.life > 0)
  }

  const slot = () => {
    const [a, b] = [knots.at(-2)!, knots.at(-1)!]
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, angle: Math.atan2(b.y - a.y, b.x - a.x) }
  }

  function linkPath(size: number) {
    const w = (STRAIGHT + 2 * RADIUS) * size
    const h = 2 * RADIUS * size
    const path = new Path2D()
    // From the top middle, clockwise, so that a part of it can be drawn.
    path.moveTo(0, -h / 2)
    path.lineTo(w / 2 - h / 2, -h / 2)
    path.arc(w / 2 - h / 2, 0, h / 2, -Math.PI / 2, Math.PI / 2)
    path.lineTo(-w / 2 + h / 2, h / 2)
    path.arc(-w / 2 + h / 2, 0, h / 2, Math.PI / 2, Math.PI * 1.5)
    path.closePath()
    return path
  }

  function drawLink(kind: LinkState) {
    const path = linkPath(pitch)
    const t = thick()
    ctx.lineCap = 'butt'
    ctx.setLineDash([])
    const stroke = (color: string, wide: number) => {
      ctx.strokeStyle = color
      ctx.lineWidth = wide
      ctx.stroke(path)
    }
    if (kind === 'today' || (kind === 'link' && shownToday)) {
      stroke(COLORS.ink, t)
      const part = Math.min(1, shown) * ROUND * pitch
      if (part > 1) {
        ctx.setLineDash([part, ROUND * pitch])
        stroke(HEAT[3]!, t)
        stroke(HEAT[1]!, t * 0.5)
        ctx.setLineDash([])
      }
    } else if (kind === 'link') {
      stroke('#8199dd', t)
      stroke('#dbe5ff', t * 0.5)
    } else if (kind === 'rest') {
      stroke(COLORS.ink, t)
      ctx.setLineDash([t * 0.8, t * 0.45])
      stroke(COLORS.straw, t * 0.72)
      ctx.setLineDash([])
    } else if (kind === 'gap') {
      const piece = ROUND * pitch
      ctx.setLineDash([piece * 0.3, piece * 0.2])
      stroke(COLORS.red, t * 0.9)
      ctx.setLineDash([])
    } else {
      // A day from before the first one: an empty link, still easy to see.
      stroke('#8199dd', t)
      stroke('#3154bb', t * 0.45)
    }
    if (kind === 'today' && shown < 0.02) {
      ctx.globalAlpha = 0.65 + 0.35 * Math.sin(clock * 3)
      ctx.setLineDash([t * 0.9, t * 0.7])
      stroke(COLORS.straw, t * 0.5)
      ctx.setLineDash([])
      ctx.globalAlpha = 1
    }
  }

  let shownToday = false

  function drawChain() {
    const place = (i: number) => {
      const a = knots[i]!
      const b = knots[i + 1]!
      return {
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        angle: Math.atan2(b.y - a.y, b.x - a.x),
      }
    }
    const at = (i: number, work: () => void) => {
      const { x, y, angle } = place(i)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)
      shownToday = i === links.length - 1
      work()
      ctx.restore()
    }
    links.forEach((link, i) => at(i, () => drawLink(link.state)))
    // Each link goes over its neighbour at the top and under it at the bottom.
    links.slice(0, -1).forEach((link, i) =>
      at(i, () => {
        ctx.beginPath()
        ctx.rect(pitch * 0.36, -pitch * 0.5, pitch * 0.4, pitch * 0.5)
        ctx.clip()
        drawLink(link.state)
      }),
    )
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `700 ${Math.max(13, Math.min(20, pitch * 0.23))}px ${font}`
    links.forEach((link, i) => {
      const { x, y } = place(i)
      ctx.fillStyle = i === links.length - 1 ? COLORS.straw : COLORS.chalk
      ctx.fillText(link.label, x, y + 1)
    })
    for (const end of [knots[0]!, knots.at(-1)!]) {
      ctx.fillStyle = COLORS.ink
      ctx.beginPath()
      ctx.arc(end.x, end.y, thick() * 1.25, 0, 7)
      ctx.fill()
      ctx.fillStyle = COLORS.straw
      ctx.beginPath()
      ctx.arc(end.x, end.y, thick() * 0.6, 0, 7)
      ctx.fill()
    }
  }

  function drawIron(points: Point[], size: number, warm: number) {
    const line = (from: number, to: number, color: string, wide: number) => {
      const part = points.slice(Math.floor(from * points.length), Math.ceil(to * points.length))
      if (part.length < 2) return
      ctx.strokeStyle = color
      ctx.lineWidth = wide
      ctx.beginPath()
      part.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
      ctx.stroke()
    }
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    const t = size * THICK
    line(0, 1, COLORS.ink, t + 8 * unit)
    line(0, 1, HEAT[3]!, t)
    ctx.lineCap = 'butt'
    line(0.5 - 0.42 * warm, 0.5 + 0.42 * warm, HEAT[2]!, t)
    line(0.5 - 0.3 * warm, 0.5 + 0.3 * warm, HEAT[1]!, t)
    if (warm > 0.5) line(0.5 - 0.16 * warm, 0.5 + 0.16 * warm, HEAT[0]!, t)
  }

  /** A smith's hammer: a wooden handle, a steel head with a flat face below and a peen above. */
  function drawHammer() {
    const at = contact()
    const phase = clock % TAP_EVERY
    let idle = 0.4
    if (!calm && flight === 0 && phase < 0.45) idle += 0.2 * Math.sin((Math.PI * phase) / 0.45)
    else if (!calm && flight === 0 && phase < 0.68)
      idle -= 0.24 * Math.sin((Math.PI * (phase - 0.45)) / 0.23)
    let angle = idle
    if (hit < 0.12) angle = idle + (0.9 - idle) * ease(hit / 0.12)
    else if (hit < 0.2) angle = 0.9 * (1 - ((hit - 0.12) / 0.08) ** 2)
    else if (hit < 0.62) angle = idle * ease(range(hit, 0.26, 0.62))
    // Once the link is closed the hammer is put down beside the anvil, out of the way.
    const aside = ease(range(flight, 0, 0.22))
    const stand = {
      x: Math.min(width - 40 * unit, anvilX() + 262 * unit),
      y: floorY() - 264 * unit,
    }
    ctx.save()
    ctx.translate(
      at.x + 210 * unit + (stand.x - at.x - 210 * unit) * aside,
      at.y - 22 * unit + (stand.y - at.y + 22 * unit) * aside,
    )
    ctx.rotate(angle + (-Math.PI / 2 + 0.16 - angle) * aside)
    ctx.scale(unit, unit)
    ctx.lineJoin = 'round'
    ctx.strokeStyle = COLORS.ink
    ctx.lineWidth = 6
    const shape = (color: string, points: [number, number][]) => {
      ctx.beginPath()
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.closePath()
      ctx.stroke()
      ctx.fillStyle = color
      ctx.fill()
    }
    shape(WOOD, [
      [-200, -20],
      [44, -26],
      [52, -12],
      [44, 2],
      [-200, -6],
    ])
    ctx.fillStyle = COLORS.ink
    for (const x of [-4, 12, 28]) ctx.fillRect(x, -24, 7, 25)
    shape(STEEL, [
      [-232, -70],
      [-208, -70],
      [-188, -40],
      [-188, 8],
      [-252, 8],
      [-252, -40],
    ])
    shape(COLORS.sky, [
      [-258, 8],
      [-182, 8],
      [-182, 22],
      [-258, 22],
    ])
    ctx.fillStyle = COLORS.chalk
    ctx.fillRect(-244, -36, 10, 38)
    ctx.restore()
  }

  /** A brick arch with three layers of flame. The fire is as big as today's work. */
  function drawFurnace() {
    const x = anvilX()
    const base = floorY()
    const wide = Math.min(720 * unit, room() - 8)
    const tall = base - chainBottom - 8
    const arch = (w: number, h: number) => {
      const path = new Path2D()
      const spring = base - h * 0.52
      path.moveTo(x - w / 2, base)
      path.lineTo(x - w / 2, spring)
      path.ellipse(x, spring, w / 2, h * 0.48, 0, Math.PI, 0)
      path.lineTo(x + w / 2, base)
      path.closePath()
      return path
    }
    const outer = arch(wide, tall)
    const mouth = arch(wide * 0.8, tall * 0.82)
    ctx.fillStyle = COLORS.red
    ctx.fill(outer)
    ctx.save()
    ctx.clip(outer)
    ctx.fillStyle = MORTAR
    const brick = Math.max(14, 34 * unit)
    for (let row = 0, y = base - brick; y > base - tall - brick; y -= brick, row += 1) {
      ctx.fillRect(x - wide / 2, y, wide, 3)
      for (let i = x - wide / 2 + (row % 2) * brick; i < x + wide / 2; i += brick * 2)
        ctx.fillRect(i, y, 3, brick)
    }
    ctx.restore()
    ctx.strokeStyle = COLORS.ink
    ctx.lineWidth = Math.max(4, 10 * unit)
    ctx.stroke(outer)
    ctx.fillStyle = HEARTH
    ctx.fill(mouth)
    ctx.stroke(mouth)

    ctx.save()
    ctx.clip(mouth)
    const span = wide * 0.8
    const height = tall * 0.82 * (0.42 + 0.52 * shown + 0.06 * warmth)
    ;(
      [
        [COLORS.red, 1, 0],
        [COLORS.flame, 0.72, 1.9],
        [COLORS.straw, 0.44, 3.8],
      ] as const
    ).forEach(([color, part, turn]) => {
      const tongues = 9
      const step = span / tongues
      ctx.beginPath()
      ctx.moveTo(x - span / 2, base)
      ctx.lineTo(x - span / 2, base - height * part * 0.3)
      for (let i = 0; i < tongues; i += 1) {
        const left = x - span / 2 + i * step
        const middle = 1 - (Math.abs(i - 4) / 4) * 0.45
        const flicker = 0.78 + 0.22 * Math.sin(clock * (5 + (i % 3)) + i * 2.3 + turn)
        const peak = base - height * part * middle * flicker
        const sway = Math.sin(clock * 3 + i + turn) * step * 0.3
        const low = base - height * part * middle * 0.42
        ctx.quadraticCurveTo(left + step * 0.45, low, left + step * 0.5 + sway, peak)
        ctx.quadraticCurveTo(left + step * 0.55, low, left + step, low)
      }
      ctx.lineTo(x + span / 2, base)
      ctx.fillStyle = color
      ctx.fill()
    })
    ctx.restore()
  }

  /** The closed link shown big in front of everything, on its way to the chain. */
  const holdAt = () => ({ x: anvilX(), y: (chainBottom + faceY()) / 2 })

  function drawToday() {
    const size = piece()
    const lift = RADIUS * size
    const rest = { x: anvilX(), y: faceY() - (size * THICK) / 2 - lift }
    const hold = holdAt()
    const to = slot()
    const up = ease(range(flight, 0.06, 0.34))
    const home = range(flight, 0.72, 1) ** 2
    const big = Math.min(2.1, (room() * 0.62) / (1.25 * size))
    const scale = (1 + (big - 1) * up) * (1 - home) + (pitch / size) * home
    ctx.save()
    ctx.translate(
      rest.x + (hold.x - rest.x) * up + (to.x - hold.x) * home,
      rest.y + (hold.y - rest.y) * up + (to.y - hold.y) * home,
    )
    ctx.rotate(Math.PI * 2 * up + to.angle * home)
    ctx.scale(scale, scale)
    ctx.translate(0, lift)
    drawIron(bent(bend, size), size, flight > 0 ? 1 : warmth)
    ctx.restore()
  }

  /** The finished day: the number of the day on a plate, with stars around it. */
  function drawTriumph() {
    const come = ease(range(flight, 0.8, 1))
    if (!come) return
    const big = Math.max(22, 74 * unit)
    const text = state.days ? `Day ${state.days} done!` : 'Done!'
    ctx.save()
    ctx.translate(anvilX(), faceY() - 70 * unit)
    ctx.scale(2 - come, 2 - come)
    ctx.rotate(-0.04)
    ctx.font = `900 ${big}px ${poster}`
    const wide = ctx.measureText(text).width + big
    ctx.fillStyle = COLORS.straw
    ctx.strokeStyle = COLORS.ink
    ctx.lineWidth = Math.max(4, 8 * unit)
    ctx.beginPath()
    ctx.roundRect(-wide / 2, -big * 0.8, wide, big * 1.6, big * 0.3)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = COLORS.ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 0, big * 0.06)
    ctx.fillStyle = COLORS.chalk
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(side * (wide / 2 + big * 0.55), -big * 0.3)
      ctx.rotate(clock * side)
      ctx.beginPath()
      for (let i = 0; i < 10; i += 1) {
        const r = big * (i % 2 ? 0.17 : 0.42)
        ctx.lineTo(Math.cos((i * Math.PI) / 5) * r, Math.sin((i * Math.PI) / 5) * r)
      }
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
    ctx.restore()
  }

  function draw() {
    if (!width) return
    ctx.fillStyle = COLORS.blue
    ctx.fillRect(0, 0, width, height)
    drawFurnace()
    ctx.fillStyle = COLORS.ink
    ctx.fillRect(0, floorY(), width, FLOOR)
    for (const e of embers) {
      ctx.globalAlpha = Math.min(1, e.life)
      ctx.fillStyle = e.color
      ctx.fillRect(e.x, e.y, e.size, e.size)
    }
    ctx.globalAlpha = 1

    ctx.save()
    ctx.translate(anvilX(), faceY() + (hit > 0.2 && hit < 0.3 ? 3 * unit : 0))
    ctx.scale(1.7 * unit, 1.7 * unit)
    ctx.translate(-985, -290)
    ctx.strokeStyle = COLORS.ink
    ctx.lineWidth = 7
    ctx.stroke(anvil)
    ctx.fillStyle = STEEL
    ctx.fill(anvil)
    ctx.fillStyle = COLORS.sky
    ctx.fillRect(842, 290, 262, 8)
    ctx.restore()

    // A closed day glows in its place on the chain.
    if (flight === 1) {
      const { x, y } = slot()
      ctx.strokeStyle = COLORS.straw
      ctx.lineWidth = 4
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(clock * 4)
      ctx.beginPath()
      ctx.arc(x, y, pitch * 0.66, 0, 7)
      ctx.stroke()
      ctx.globalAlpha = flash
      ctx.lineWidth = 12 * flash
      ctx.beginPath()
      ctx.arc(x, y, pitch * (0.7 + (1 - flash) * 2), 0, 7)
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    drawChain()

    if (flight === 0) drawToday()
    drawHammer()
    if (flight > 0 && flight < 1) drawToday()
    drawTriumph()

    for (const s of sparks) {
      const size = s.size * Math.min(1, s.life * 3)
      const angle = Math.atan2(s.vy, s.vx)
      ctx.save()
      ctx.translate(s.x, s.y)
      ctx.rotate(angle)
      ctx.fillStyle = s.color
      ctx.beginPath()
      ctx.moveTo(size * 1.8, 0)
      ctx.lineTo(0, size * 0.5)
      ctx.lineTo(-size * 1.8, 0)
      ctx.lineTo(0, -size * 0.5)
      ctx.fill()
      ctx.restore()
    }
  }

  function loop(now: number) {
    frame = requestAnimationFrame(loop)
    rest = Math.min(0.1, rest + (now - last) / 1000)
    last = now
    while (rest >= STEP) {
      advance()
      rest -= STEP
    }
    draw()
  }
  const run = (on: boolean) => {
    if (calm) return
    cancelAnimationFrame(frame)
    if (!on) return
    last = performance.now()
    frame = requestAnimationFrame(loop)
  }

  const where = (event: PointerEvent): Point => {
    const box = canvas.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }
  const nearest = (at: Point) => {
    let best: number | null = null
    let distance = Math.max(36, pitch * 0.6)
    knots.slice(1, -1).forEach((k, i) => {
      const away = Math.hypot(k.x - at.x, k.y - at.y)
      if (away < distance) [best, distance] = [i + 1, away]
    })
    return best
  }
  const overAnvil = (at: Point) =>
    Math.abs(at.x - anvilX()) < 260 * unit && at.y > faceY() - 190 * unit

  const down = (event: PointerEvent) => {
    const at = where(event)
    held = calm ? null : nearest(at)
    pointer = at
    if (held !== null) canvas.setPointerCapture(event.pointerId)
    else if (overAnvil(at)) strike()
  }
  const move = (event: PointerEvent) => {
    const at = where(event)
    const near = nearest(at)
    if (held === null && near !== null && pointer && !calm) {
      // Passing by gives the chain a small push.
      const k = knots[near]!
      k.px -= Math.max(-6, Math.min(6, (at.x - pointer.x) * 0.25))
      k.py -= Math.max(-6, Math.min(6, (at.y - pointer.y) * 0.25))
    }
    canvas.style.cursor = calm
      ? ''
      : held !== null
        ? 'grabbing'
        : near !== null
          ? 'grab'
          : overAnvil(at)
            ? 'pointer'
            : ''
    pointer = at
  }
  const up = () => (held = null)

  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  const sizes = new ResizeObserver(resize)
  sizes.observe(canvas)
  // Several changes can arrive at once after a fast scroll, and only the last one is true now.
  const seen = new IntersectionObserver((entries) => run(Boolean(entries.at(-1)?.isIntersecting)))
  seen.observe(canvas)
  resize()

  return {
    strike,
    update(next: SmithyState) {
      const hits = next.share > state.share
      const laid = next.chain.length !== state.chain.length
      state = next
      if (laid) layChain()
      else links = state.chain.slice(-links.length)
      if (calm) {
        bend = shown = state.share
        flight = state.share >= 1 ? 1 : 0
        draw()
      } else if (hits) strike()
    },
    /** Shows a state at once, for data that was already there when the page opened. */
    jump(next: SmithyState) {
      const laid = next.chain.length !== state.chain.length
      state = next
      links = state.chain.slice(-links.length)
      bend = shown = state.share
      flight = state.share >= 1 ? 1 : 0
      if (laid) layChain()
      draw()
    },
    stop() {
      run(false)
      sizes.disconnect()
      seen.disconnect()
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
    },
  }
}
