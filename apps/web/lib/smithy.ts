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
const RINGS = ['#2147b4', '#2851c4', '#325dd3', '#4270e4']

/** The size of a link next to the distance between two links. */
const THICK = 0.14
const RADIUS = 0.24
const STRAIGHT = 1 + 1.15 * THICK - 2 * RADIUS
const ROUND = 2 * STRAIGHT + 2 * Math.PI * RADIUS

const ease = (t: number) => 1 - (1 - t) ** 3
const between = (t: number, from: number, to: number) =>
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
  let ring = 0
  let flight = state.share >= 1 ? 1 : 0
  let held: number | null = null
  let pointer: Point | null = null
  let frame = 0
  let last = 0
  let rest = 0

  const anvilX = () => width * state.anvilAt
  const faceY = () => height - 30 * unit - 153 * unit
  const thick = () => pitch * THICK
  const piece = () => 132 * unit

  function layChain() {
    const start = width * state.chainFrom
    const room = width - start
    links = state.chain.slice(room < 700 ? -7 : -14)
    pitch = Math.min((room - 56) / (links.length * SLACK), 104)
    const span = links.length * pitch * SLACK
    const left = start + (room - span) / 2
    const top = Math.max(34, 40 * unit)
    knots = Array.from({ length: links.length + 1 }, (_, i) => {
      const t = i / links.length
      const y = top + Math.sin(Math.PI * t) * pitch * links.length * 0.058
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
    unit = Math.min(
      1.25,
      Math.max(0.62, Math.min((width * (1 - state.chainFrom)) / 560, height / 490)),
    )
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

  function impact() {
    const at = contact()
    ring = 1
    warmth = Math.min(1, warmth + 0.6)
    const count = flight > 0 ? 8 : 30
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI * (0.06 + 0.88 * Math.random())
      const speed = (150 + Math.random() * 480) * unit
      sparks.push({
        ...at,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.85,
        life: 0.5 + Math.random() * 0.6,
        size: (3 + Math.random() * 6) * unit,
        color: HEAT[Math.floor(Math.random() * 3)]!,
      })
    }
    // The blow shakes the wall, and the wall shakes the chain.
    for (const k of knots.slice(1, -1)) k.py += (2 + Math.random() * 3) * unit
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
    hit += STEP
    if (!landed && hit >= 0.2) {
      landed = true
      impact()
    }
    ring = Math.max(0, ring - STEP * 1.5)
    warmth = Math.max(0.25, warmth - STEP / 26)
    // The iron only gives way once the hammer is down.
    const target = landed || hit === Infinity ? state.share : bend
    bendSpeed += (target - bend) * 150 * STEP
    bendSpeed *= 0.8
    bend = Math.min(1, Math.max(0, bend + bendSpeed * STEP * 6))
    if (state.share < 1) {
      shown += (state.share - shown) * 0.12
      flight = 0
    } else if (flight < 1 && (flight > 0 || bend > 0.97)) {
      flight = Math.min(1, flight + STEP / 1.05)
      if (flight === 1) {
        shown = 1
        const at = slot()
        for (const k of knots.slice(1, -1)) k.py -= 5 * unit
        for (let i = 0; i < 18; i += 1) {
          const angle = Math.random() * Math.PI * 2
          const speed = (80 + Math.random() * 200) * unit
          sparks.push({
            ...at,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0.6,
            size: 5 * unit,
            color: HEAT[1]!,
          })
        }
      }
    }
    const floor = height - 30 * unit
    for (const s of sparks) {
      s.life -= STEP
      s.vy += 900 * unit * STEP
      s.x += s.vx * STEP
      s.y += s.vy * STEP
      if (s.y > floor && s.vy > 0) {
        s.y = floor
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
    } else stroke(COLORS.deep, t)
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
    line(0, 1, HEAT[3]!, t)
    ctx.lineCap = 'butt'
    line(0.5 - 0.42 * warm, 0.5 + 0.42 * warm, HEAT[2]!, t)
    line(0.5 - 0.3 * warm, 0.5 + 0.3 * warm, HEAT[1]!, t)
    if (warm > 0.5) line(0.5 - 0.16 * warm, 0.5 + 0.16 * warm, HEAT[0]!, t)
  }

  function drawHammer() {
    const at = contact()
    const idle = flight > 0 ? 0 : 0.44
    let angle = idle
    if (hit < 0.12) angle = idle + (1.05 - idle) * ease(hit / 0.12)
    else if (hit < 0.2) angle = 1.05 * (1 - ((hit - 0.12) / 0.08) ** 2)
    else if (hit < 0.62) angle = idle * ease(between(hit, 0.26, 0.62))
    ctx.save()
    ctx.translate(at.x + 210 * unit, at.y - 22 * unit)
    ctx.rotate(angle)
    ctx.scale(unit, unit)
    ctx.fillStyle = '#ffb765'
    ctx.fillRect(-206, -9, 236, 18)
    ctx.fillStyle = COLORS.flame
    ctx.fillRect(-206, 1, 236, 8)
    ctx.fillStyle = COLORS.ink
    ctx.fillRect(-240, -46, 60, 56)
    ctx.fillStyle = COLORS.sky
    ctx.fillRect(-244, 10, 68, 12)
    ctx.fillRect(-244, -54, 68, 10)
    ctx.restore()
  }

  function draw() {
    if (!width) return
    ctx.fillStyle = COLORS.blue
    ctx.fillRect(0, 0, width, height)
    const x = anvilX()
    const face = faceY()
    RINGS.forEach((color, i) => {
      const grow =
        ring > 0 ? Math.sin(Math.PI * Math.min(1, (1 - ring) * 1.6 - i * 0.08 + 0.05)) : 0
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(x, face - 20 * unit, (430 - i * 95) * unit + Math.max(0, grow) * 26 * unit, 0, 7)
      ctx.fill()
    })
    ctx.fillStyle = COLORS.ink
    ctx.fillRect(0, height - 30 * unit, width, 30 * unit)

    ctx.save()
    ctx.translate(x, face + (hit > 0.2 && hit < 0.3 ? 3 * unit : 0))
    ctx.scale(1.7 * unit, 1.7 * unit)
    ctx.translate(-985, -290)
    ctx.fillStyle = COLORS.ink
    ctx.fill(anvil)
    ctx.fillStyle = COLORS.sky
    ctx.fillRect(842, 290, 262, 6)
    ctx.restore()

    drawChain()

    const size = piece()
    if (flight < 1) {
      const t = flight * flight * (3 - 2 * flight)
      const to = slot()
      const scale = 1 + (pitch / size - 1) * t
      const base = face - (size * THICK) / 2
      ctx.save()
      // The middle of a closed link, so that it can turn while it flies.
      const lift = RADIUS * size
      ctx.translate(
        x + (to.x - x) * t,
        base - lift + (to.y - base + lift) * t - Math.sin(Math.PI * t) * 60 * unit,
      )
      ctx.rotate((to.angle + Math.PI * 2) * t)
      ctx.scale(scale, scale)
      ctx.translate(0, lift)
      drawIron(bent(bend, size), size, warmth)
      ctx.restore()
    }
    drawHammer()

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
    Math.abs(at.x - anvilX()) < 230 * unit && at.y > faceY() - 170 * unit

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
  const seen = new IntersectionObserver(([entry]) => run(Boolean(entry?.isIntersecting)))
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
