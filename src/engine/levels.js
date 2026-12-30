import { MIRROR_THICKNESS } from './optics.js'

// Each level is drawn from its intended light path: the first point is the notch
// that solves it, every following corner gets the mirror that makes it true, and
// `lit` drops crystals along the way ([segment, 0..1, tint]). Stones then close the
// shortcuts. test/levels.test.js proves the result.

const mirrorAt = ([ax, ay], [bx, by], [cx, cy], length) => {
  const l1 = Math.hypot(bx - ax, by - ay)
  const l2 = Math.hypot(cx - bx, cy - by)
  let nx = (cx - bx) / l2 - (bx - ax) / l1
  let ny = (cy - by) / l2 - (by - ay) / l1
  const n = Math.hypot(nx, ny)
  nx /= n
  ny /= n
  const half = MIRROR_THICKNESS / 2
  return { x: bx - nx * half, y: by - ny * half, angle: Math.atan2(nx, -ny), length }
}

function build({ id, notches, start, path, mirrorLength = 2, lit, stones = [], panes = [], decoys = [] }) {
  const mirrors = []
  for (let i = 1; i < path.length - 1; i++) {
    const length = Array.isArray(mirrorLength) ? mirrorLength[i - 1] : mirrorLength
    mirrors.push(mirrorAt(path[i - 1], path[i], path[i + 1], length))
  }
  const along = (seg, t) => {
    const [a, b] = [path[seg], path[seg + 1]]
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  }
  return {
    id,
    notches,
    start,
    mirrors: mirrors.concat(decoys.map(([x, y, deg, length]) => ({ x, y, angle: (deg * Math.PI) / 180, length }))),
    crystals: lit.map(([seg, t, tint = 'white']) => {
      const [x, y] = along(seg, t)
      return { x, y, tint }
    }),
    stones: stones.map(([x, y, r]) => ({ x, y, r })),
    panes: panes.map(([seg, t, tint, length = 1.7]) => {
      const [x, y] = along(seg, t)
      const [a, b] = [path[seg], path[seg + 1]]
      return { x, y, tint, length, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2 }
    })
  }
}

const rail = (...ys) => ys.map((y) => [-6, y])

export const levels = [
  build({
    id: 'mirror',
    notches: rail(-1.5),
    start: 0,
    path: [[-6, -1.5], [0, 3.2], [5, -1]],
    mirrorLength: 3.4,
    lit: [[1, 0.72]],
    stones: [[0.2, -0.5, 0.8]]
  }),
  build({
    id: 'zigzag',
    notches: rail(0),
    start: 0,
    path: [[-6, 0], [-2, 3.3], [2, -3.3], [5.6, 2.4]],
    mirrorLength: 2.6,
    lit: [[1, 0.32], [2, 0.7]],
    stones: [[1.9, 1.9, 0.6]]
  }),
  build({
    id: 'rail',
    notches: rail(-2.4, 0, 2.4),
    start: 1,
    path: [[-6, -2.4], [1.2, 3.3], [5.4, -2.2]],
    mirrorLength: 2.4,
    lit: [[0, 0.45], [1, 0.75]],
    stones: [[-0.4, -0.7, 0.7]]
  }),
  build({
    id: 'corridor',
    notches: rail(-2.6, -0.9, 0.9, 2.6),
    start: 0,
    path: [[-6, 2.6], [-2.6, -3.3], [0.8, 3.3], [4.2, -3.3], [6.2, 0.6]],
    mirrorLength: 1.9,
    lit: [[0, 0.6], [1, 0.62], [2, 0.6]],
    stones: [[2.5, -3.2, 0.55]]
  }),
  build({
    id: 'back',
    notches: rail(-2.6, -0.9, 0.9, 2.6),
    start: 3,
    path: [[-6, -0.9], [5.2, 1.5], [1.2, 3.4], [-2.6, -3]],
    mirrorLength: [2, 1.8],
    lit: [[0, 0.3], [0, 0.72], [2, 0.84]],
    decoys: [[0.2, -3.8, -6, 1.8]],
    stones: [[-2.6, 2.3, 0.6], [2.4, -2.2, 0.7]]
  }),
  build({
    id: 'tint',
    notches: rail(-2, 0, 2),
    start: 1,
    path: [[-6, 2], [0.2, -3.3], [5.4, 1.4]],
    mirrorLength: 2.2,
    lit: [[0, 0.5], [1, 0.72, 'amber']],
    panes: [[1, 0.35, 'amber']],
    decoys: [[2.6, 3.7, -4, 1.9]],
    stones: [[0.6, 1.6, 0.7]]
  }),
  build({
    id: 'order',
    notches: rail(-2.6, -0.9, 0.9, 2.6),
    start: 2,
    path: [[-6, -2.6], [-1.6, 3.3], [2.4, -3.3], [5.8, 2.6]],
    mirrorLength: 2,
    lit: [[1, 0.52, 'amber'], [2, 0.72, 'rose']],
    panes: [[1, 0.24, 'amber'], [2, 0.3, 'rose']],
    decoys: [[1.2, 3.6, 3, 1.7]],
    stones: [[-3.9, 1.6, 0.6], [3, 2.4, 0.6]]
  }),
  build({
    id: 'finale',
    notches: rail(-2.6, -0.9, 0.9, 2.6),
    start: 1,
    path: [[-6, 2.6], [5.6, 3], [2.4, -3.2], [-0.6, 1], [-3.4, -3.2]],
    mirrorLength: [1.8, 1.8, 1.6],
    lit: [[0, 0.4], [1, 0.62, 'rose'], [2, 0.55, 'amber'], [3, 0.6, 'amber']],
    panes: [[1, 0.26, 'rose', 1.5], [2, 0.22, 'amber', 1.3]],
    decoys: [[-0.9, -3.8, 3, 1.5], [-4.4, 3.8, -3, 1.6]],
    stones: [[-3.2, 0.6, 0.55], [5.6, -2.2, 0.6]]
  })
]
