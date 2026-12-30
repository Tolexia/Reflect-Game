import test from 'node:test'
import assert from 'node:assert/strict'
import { trace, CRYSTAL_RADIUS, MIRROR_THICKNESS } from '../src/engine/optics.js'

const empty = { mirrors: [], stones: [], panes: [], crystals: [] }
const close = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} should be ${b}`)

test('a mirror sends the beam back at the angle it came', () => {
  const level = { ...empty, mirrors: [{ x: 4, y: 2, angle: 0, length: 4 }] }
  const { segments, bounces } = trace(level, 0, 0, Math.atan2(2 - MIRROR_THICKNESS / 2, 4))
  assert.equal(bounces, 1)
  const [a, b] = segments
  close(a.x2, 4)
  close((b.y2 - b.y1) / (b.x2 - b.x1), -(a.y2 - a.y1) / (a.x2 - a.x1))
})

test('mirror ends and stones absorb', () => {
  const end = trace({ ...empty, mirrors: [{ x: 4, y: 0, angle: 0, length: 2 }] }, 0, 0, 0)
  assert.equal(end.segments.length, 1)
  close(end.segments[0].x2, 3)
  const stone = trace({ ...empty, stones: [{ x: 5, y: 0, r: 1 }], crystals: [{ x: 8, y: 0, tint: 'white' }] }, 0, 0, 0)
  close(stone.segments[0].x2, 4)
  assert.equal(stone.lit.size, 0)
})

test('crystals light when the beam crosses them, not when it grazes past', () => {
  const at = (y) => trace({ ...empty, crystals: [{ x: 3, y, tint: 'white' }] }, 0, 0, 0).lit.size
  assert.equal(at(CRYSTAL_RADIUS - 0.01), 1)
  assert.equal(at(CRYSTAL_RADIUS + 0.01), 0)
})

test('tinted crystals need their tint, and the last pane wins', () => {
  const pane = (x, tint) => ({ x, y: 0, angle: Math.PI / 2, length: 2, tint })
  const crystals = [2, 6, 10].flatMap((x) => ['white', 'amber', 'rose'].map((tint) => ({ x, y: 0, tint })))
  const { lit } = trace({ ...empty, crystals, panes: [pane(4, 'amber'), pane(8, 'rose')] }, 0, 0, 0)
  assert.deepEqual([...lit].sort((a, b) => a - b), [0, 3, 4, 6, 8])
})

test('facing mirrors cannot loop forever', () => {
  const mirrors = [3, -3].map((x) => ({ x, y: 0, angle: Math.PI / 2, length: 4 }))
  assert.ok(trace({ ...empty, mirrors }, 0, 0, 0).segments.length < 20)
})
