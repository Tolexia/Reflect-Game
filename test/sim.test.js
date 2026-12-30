import test from 'node:test'
import assert from 'node:assert/strict'
import { levels } from '../src/engine/levels.js'
import { solve } from '../src/engine/solver.js'
import { createSim } from '../src/game/sim.js'
import { loadProgress, saveProgress } from '../src/game/progress.js'

const timeToWin = (fps) => {
  const sim = createSim()
  sim.load(levels[0], 0)
  sim.aim(solve(levels[0])[0].angle)
  let t = 0
  while (sim.phase === 'play' && t < 5) {
    sim.step(1 / fps)
    t += 1 / fps
  }
  return t
}

test('winning takes the same time at 30, 60 and 120 frames per second', () => {
  const [a, b, c] = [30, 60, 120].map(timeToWin)
  assert.ok(Math.max(a, b, c) - Math.min(a, b, c) < 0.07, `${a} ${b} ${c}`)
})

test('the beam freezes once the level is won, and the loop goes idle', () => {
  const sim = createSim()
  sim.load(levels[0], 0)
  sim.aim(solve(levels[0])[0].angle)
  for (let i = 0; i < 120; i++) sim.step(1 / 60)
  const { angle } = sim
  sim.aim(2)
  for (let i = 0; i < 240; i++) sim.step(1 / 60)
  assert.equal(sim.angle, angle)
  assert.equal(sim.step(1 / 60), false)
})

test('the beam turns the short way round across 180 degrees', () => {
  const sim = createSim()
  sim.load(levels[1], 1, 3.1)
  sim.aim(-3.1)
  for (let i = 0; i < 30; i++) {
    sim.step(1 / 60)
    assert.ok(Math.abs(sim.angle) > 3)
  }
})

test('progress survives corrupt or unavailable storage', () => {
  const fake = (v) => ({ getItem: () => v, setItem() { throw new Error('full') } })
  assert.deepEqual(loadProgress(fake('{oops')), {})
  assert.deepEqual(loadProgress(fake('3')), {})
  assert.deepEqual(loadProgress(fake('{"a":{"notch":1,"angle":0.5},"b":{"notch":"x"}}')), { a: { notch: 1, angle: 0.5 } })
  saveProgress({}, fake(null))
})
