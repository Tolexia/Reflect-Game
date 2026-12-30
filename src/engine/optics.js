// Pure 2D ray optics. No rendering dependency, so the tests can solve every level.
//
// Pieces: mirrors reflect on their two long faces, stones absorb, panes tint the
// beam, crystals let it through and light up. Because flat mirrors never amplify
// an aiming error, a level stays comfortable to aim at whatever its bounce count.

export const MIRROR_THICKNESS = 0.16
export const CRYSTAL_RADIUS = 0.55
export const MAX_BOUNCES = 12
export const FAR = 40
const EPS = 1e-6

const cross = (ax, ay, bx, by) => ax * by - ay * bx

export function mirrorEnds(m, grow = 0) {
  const h = m.length / 2 + grow
  const c = Math.cos(m.angle) * h
  const s = Math.sin(m.angle) * h
  return [m.x - c, m.y - s, m.x + c, m.y + s]
}

/** Distance along the ray to a segment, or Infinity. */
function raySegment(x, y, dx, dy, x1, y1, x2, y2) {
  const ex = x2 - x1
  const ey = y2 - y1
  const den = cross(dx, dy, ex, ey)
  if (Math.abs(den) < EPS) return Infinity
  const t = cross(x1 - x, y1 - y, ex, ey) / den
  const u = cross(x1 - x, y1 - y, dx, dy) / den
  return t > EPS && u >= 0 && u <= 1 ? t : Infinity
}

function rayCircle(x, y, dx, dy, c) {
  const ox = x - c.x
  const oy = y - c.y
  const b = ox * dx + oy * dy
  const q = ox * ox + oy * oy - c.r * c.r
  const disc = b * b - q
  if (disc < 0) return Infinity
  const t = -b - Math.sqrt(disc)
  return t > EPS ? t : Infinity
}

/** Nearest face of a mirror bar: { t, nx, ny, absorb }. The two short ends absorb. */
function rayMirror(x, y, dx, dy, m) {
  const c = Math.cos(m.angle)
  const s = Math.sin(m.angle)
  const hl = m.length / 2
  const ht = MIRROR_THICKNESS / 2
  let best = null
  const faces = [
    [-s, c, ht, hl, false],
    [s, -c, ht, hl, false],
    [c, s, hl, ht, true],
    [-c, -s, hl, ht, true]
  ]
  for (const [nx, ny, off, half, absorb] of faces) {
    if (dx * nx + dy * ny >= 0) continue
    const px = m.x + nx * off
    const py = m.y + ny * off
    const t = raySegment(x, y, dx, dy, px - ny * half, py + nx * half, px + ny * half, py - nx * half)
    if (t < (best ? best.t : Infinity)) best = { t, nx, ny, absorb }
  }
  return best
}

const distToRaySpan = (c, x, y, dx, dy, t) => {
  const s = Math.max(0, Math.min(t, (c.x - x) * dx + (c.y - y) * dy))
  return Math.hypot(x + dx * s - c.x, y + dy * s - c.y)
}

/**
 * Follow the beam. Returns the drawn segments, the indices of lit crystals and
 * the points where the beam bounced or died.
 */
export function trace(level, ox, oy, angle) {
  let x = ox
  let y = oy
  let dx = Math.cos(angle)
  let dy = Math.sin(angle)
  let tint = 'white'
  const segments = []
  const hits = []
  const lit = new Set()
  let bounces = 0

  for (let guard = 0; guard < 40; guard++) {
    let t = FAR
    let event = null
    for (const m of level.mirrors) {
      const h = rayMirror(x, y, dx, dy, m)
      if (h && h.t < t) {
        t = h.t
        event = { type: h.absorb ? 'absorb' : 'mirror', nx: h.nx, ny: h.ny }
      }
    }
    for (const s of level.stones) {
      const d = rayCircle(x, y, dx, dy, s)
      if (d < t) {
        t = d
        event = { type: 'absorb' }
      }
    }
    for (const p of level.panes) {
      const d = raySegment(x, y, dx, dy, ...mirrorEnds(p))
      if (d < t) {
        t = d
        event = { type: 'pane', tint: p.tint }
      }
    }

    level.crystals.forEach((c, i) => {
      const accepts = c.tint === 'white' || c.tint === tint
      if (accepts && distToRaySpan(c, x, y, dx, dy, t) < CRYSTAL_RADIUS) lit.add(i)
    })

    const nx = x + dx * t
    const ny = y + dy * t
    segments.push({ x1: x, y1: y, x2: nx, y2: ny, tint })
    x = nx
    y = ny
    if (!event) break
    hits.push({ x, y, type: event.type, tint })
    if (event.type === 'absorb') break
    if (event.type === 'pane') {
      tint = event.tint
      continue
    }
    if (++bounces > MAX_BOUNCES) break
    const d = dx * event.nx + dy * event.ny
    dx -= 2 * d * event.nx
    dy -= 2 * d * event.ny
  }
  return { segments, hits, lit, bounces, solved: lit.size === level.crystals.length }
}
