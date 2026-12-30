import { CRYSTAL_RADIUS, MIRROR_THICKNESS, mirrorEnds, trace } from '../engine/optics.js'

const TINT = { white: '#eaf4ff', amber: '#ffb547', rose: '#ff6fa3' }

/** Outline of a crystal. The shape carries the tint, so colour is never the only cue. */
export function crystalPoints(tint, r = CRYSTAL_RADIUS) {
  const [n, start] = { white: [6, 0], amber: [4, Math.PI / 4], rose: [3, Math.PI / 2] }[tint]
  const k = n === 3 ? 1.22 : n === 4 ? 1.12 : 1.02
  return Array.from({ length: n }, (_, i) => {
    const a = start + (i / n) * Math.PI * 2
    return [Math.cos(a) * r * k, Math.sin(a) * r * k]
  })
}

const f = (v) => +v.toFixed(3)

/** The engraved drawing of a level, with the winning light path once it is known. */
export function printSvg(level, solution) {
  const out = []
  if (solution) {
    const [x, y] = level.notches[solution.notch]
    for (const s of trace(level, x, y, solution.angle).segments)
      out.push(`<path d="M${f(s.x1)} ${f(-s.y1)}L${f(s.x2)} ${f(-s.y2)}" stroke="${TINT[s.tint]}" stroke-width=".09"/>`)
  }
  for (const m of level.mirrors) {
    const [a, b, c, d] = mirrorEnds(m)
    out.push(`<path d="M${f(a)} ${f(-b)}L${f(c)} ${f(-d)}" stroke="#eaf4ff" stroke-width="${MIRROR_THICKNESS}" opacity=".75"/>`)
  }
  for (const p of level.panes) {
    const [a, b, c, d] = mirrorEnds(p)
    out.push(`<path d="M${f(a)} ${f(-b)}L${f(c)} ${f(-d)}" stroke="${TINT[p.tint]}" stroke-width=".1" stroke-dasharray=".22 .1"/>`)
  }
  for (const s of level.stones) out.push(`<circle cx="${f(s.x)}" cy="${f(-s.y)}" r="${s.r}" fill="#04101f" opacity=".7"/>`)
  for (const c of level.crystals) {
    const pts = crystalPoints(c.tint).map(([x, y]) => `${f(c.x + x)},${f(-c.y - y)}`).join(' ')
    out.push(`<polygon points="${pts}" fill="${TINT[c.tint]}" fill-opacity="${solution ? 0.85 : 0.1}" stroke="${TINT[c.tint]}" stroke-width=".06"/>`)
  }
  for (const [x, y] of level.notches) out.push(`<circle cx="${f(x)}" cy="${f(-y)}" r=".11" fill="none" stroke="#eaf4ff" stroke-width=".05" opacity=".7"/>`)
  if (solution) {
    const [x, y] = level.notches[solution.notch]
    out.push(`<circle cx="${f(x)}" cy="${f(-y)}" r=".26" fill="#fff"/>`)
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-7.2 -4.4 14.4 8.8" aria-hidden="true">${out.join('')}</svg>`
}
