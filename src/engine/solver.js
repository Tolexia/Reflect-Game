import { trace } from './optics.js'

export const DEG = Math.PI / 180

/** Every aiming window that lights all crystals, notch by notch. */
export function solve(level, step = 0.05) {
  const windows = []
  level.notches.forEach(([x, y], notch) => {
    let open = null
    const n = Math.round(360 / step)
    for (let i = 0; i <= n; i++) {
      const deg = -180 + i * step
      const r = i < n ? trace(level, x, y, deg * DEG) : null
      if (r?.solved) {
        if (!open) windows.push((open = { notch, from: deg, to: deg, bounces: r.bounces }))
        open.to = deg
      } else open = null
    }
  })
  return windows.map((w) => ({ ...w, width: w.to - w.from + step, angle: ((w.from + w.to) / 2) * DEG }))
}
