import test from 'node:test'
import assert from 'node:assert/strict'
import { levels } from '../src/engine/levels.js'
import { solve, DEG } from '../src/engine/solver.js'
import { CRYSTAL_RADIUS, mirrorEnds, trace } from '../src/engine/optics.js'
import { createSim } from '../src/game/sim.js'

const segDist = (px, py, [x1, y1, x2, y2]) => {
  const t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)))
  return Math.hypot(px - x1 - t * (x2 - x1), py - y1 - t * (y2 - y1))
}
// Portrait phone, 390 px wide: the 8.8 units of the sheet fill the width.
const PX = 390 / 9.4
const FINE_GAIN = 0.45 // see game/controls.js

test('ids are unique', () => assert.equal(new Set(levels.map((l) => l.id)).size, 8))

levels.forEach((level, index) => {
  const name = `level ${index + 1} (${level.id})`
  const windows = solve(level)

  test(`${name} has exactly one solution, and it needs a mirror`, () => {
    assert.equal(windows.length, 1)
    assert.ok(windows[0].bounces >= 1)
  })

  test(`${name} is comfortable to aim on a phone`, () => {
    const [w] = windows
    const [x, y] = level.notches[w.notch]
    const s = trace(level, x, y, w.angle).segments[0]
    const reach = Math.hypot(s.x2 - s.x1, s.y2 - s.y1)
    const px = (w.width * DEG * reach * PX) / FINE_GAIN
    assert.ok(px >= 20, `${px.toFixed(1)} px of finger travel`)
  })

  test(`${name} is laid out without overlaps`, () => {
    const bars = [...level.mirrors, ...level.panes].map((m) => mirrorEnds(m))
    const discs = [...level.crystals.map((c) => ({ ...c, r: CRYSTAL_RADIUS })), ...level.stones]
    for (const [x1, y1, x2, y2] of bars)
      for (const [x, y] of [[x1, y1], [x2, y2]]) assert.ok(Math.abs(x) < 7 && Math.abs(y) < 4.2, `bar end ${x},${y}`)
    discs.forEach((d, i) => {
      assert.ok(Math.abs(d.x) + d.r < 7 && Math.abs(d.y) + d.r < 4.2, `disc ${i} leaves the sheet`)
      for (const b of bars) assert.ok(segDist(d.x, d.y, b) > d.r + 0.08, `disc ${i} touches a bar`)
      for (const e of discs.slice(i + 1)) assert.ok(Math.hypot(d.x - e.x, d.y - e.y) > d.r + e.r + 0.1, `disc ${i} touches a disc`)
      for (const [x, y] of level.notches) assert.ok(Math.hypot(d.x - x, d.y - y) > d.r + 0.6, `disc ${i} is on the rail`)
    })
  })

  if (level.notches.length > 1)
    test(`${name} cannot be solved from its starting notch`, () => assert.notEqual(windows[0].notch, level.start))

  test(`${name} is won by holding the solution`, () => {
    const sim = createSim()
    sim.load(level, index)
    sim.setNotch(windows[0].notch)
    sim.aim(windows[0].angle)
    for (let t = 0; t < 2; t += 1 / 60) sim.step(1 / 60)
    assert.equal(sim.phase, 'won')
  })

  test(`${name} resists blind sweeping`, () => {
    // A minute of spinning the beam at 60 degrees per second, changing notch every turn.
    const sim = createSim()
    sim.load(level, index)
    for (let f = 0; f < 60 * 60; f++) {
      sim.setNotch(Math.floor(f / 360) % level.notches.length)
      sim.nudge(DEG)
      sim.step(1 / 60)
    }
    assert.equal(sim.phase, 'play')
  })
})
