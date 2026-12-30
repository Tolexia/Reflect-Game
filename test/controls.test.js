import test from 'node:test'
import assert from 'node:assert/strict'
import { levels } from '../src/engine/levels.js'
import { createSim } from '../src/game/sim.js'
import { attachControls, FINE_GAIN } from '../src/game/controls.js'
import { DEG } from '../src/engine/solver.js'

function rig(index = 2, first = false) {
  const element = new EventTarget()
  element.style = {}
  const sim = createSim()
  sim.load(levels[index], index)
  let isFirst = first
  const detach = attachControls(element, {
    sim,
    wake() {},
    toSheet: (x, y) => [x, y],
    onFirstInput: () => [isFirst, (isFirst = false)][0]
  })
  let clock = 0
  const fire = (type, x, y, pointerType = 'touch', wait = 16) => {
    const e = new Event(type)
    clock += wait
    Object.defineProperty(e, 'timeStamp', { value: clock })
    element.dispatchEvent(Object.assign(e, { clientX: x, clientY: y, pointerId: 1, pointerType, button: 0 }))
  }
  return { sim, fire, detach, at: (deg, r = 5) => [sim.x + r * Math.cos(deg * DEG), sim.y + r * Math.sin(deg * DEG)] }
}
const near = (a, b, e = 0.01) => assert.ok(Math.abs(a - b * DEG) < e, `${a / DEG} should be ${b}`)

test('a mouse aims without clicking', () => {
  const { sim, fire, at } = rig()
  fire('pointermove', ...at(30), 'mouse')
  near(sim.targetAngle, 30)
})

test('a tap aims at the point, even right next to the beam', () => {
  const { sim, fire, at } = rig()
  for (const deg of [40, 45]) {
    fire('pointerdown', ...at(deg))
    fire('pointerup', ...at(deg))
    near(sim.targetAngle, deg)
  }
})

test('a slow finger turns the beam less than it moves', () => {
  const { sim, fire, at } = rig()
  fire('pointerdown', ...at(80))
  for (let d = 0; d < 20; d++) fire('pointermove', ...at(80 + d * 0.1), 'touch', 40)
  near(sim.targetAngle, 80 + 1.9 * FINE_GAIN)
})

test('dragging the lamp snaps it to the nearest notch and keeps the aim', () => {
  const { sim, fire } = rig()
  const angle = sim.targetAngle
  fire('pointerdown', -6, 0.1)
  fire('pointermove', -5.5, -2)
  fire('pointerup', -5.5, -2)
  assert.equal(sim.notch, 0)
  assert.equal(sim.targetAngle, angle)
})

test('detaching removes every listener', () => {
  const { sim, fire, at, detach } = rig()
  const angle = sim.targetAngle
  detach()
  fire('pointerdown', ...at(90))
  assert.equal(sim.targetAngle, angle)
})
