import test from 'node:test'
import assert from 'node:assert/strict'
import { trace } from '../src/engine/optics.js'
import { levels } from '../src/engine/levels.js'
import { solve } from '../src/engine/solver.js'
import { createAudio } from '../src/game/audio.js'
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
  const [{ notch, angle }] = solve(levels[0])
  const stored = { mirror: { notch, angle }, zigzag: { notch: 9, angle }, rail: { notch: 0, angle: 2 }, gone: { notch, angle } }
  assert.deepEqual(loadProgress(fake(JSON.stringify(stored))), { mirror: { notch, angle } })
  saveProgress({}, fake(null))
})

test('blocked storage does not stop the game', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { throw new Error('SecurityError') } })
  try {
    assert.deepEqual(loadProgress(), {})
    saveProgress({})
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  }
})

test('no sheet is won, or even lit, before the player does something', () => {
  levels.forEach((level, i) => {
    const sim = createSim()
    sim.load(level, i)
    for (let f = 0; f < 120; f++) sim.step(1 / 60)
    assert.equal(sim.phase, 'play', level.id)
    assert.equal(sim.beam.lit.size, 0, level.id)
  })
})

test('a print won while the lamp slides still replays from its notch', () => {
  for (const [i, level] of levels.entries()) {
    const [{ notch }] = solve(level)
    for (let deg = -180; deg < 180; deg += 1) {
      const prints = []
      const sim = createSim((type, data) => type === 'won' && prints.push(data))
      sim.load(level, i, (deg * Math.PI) / 180)
      sim.setNotch(notch)
      for (let f = 0; f < 90; f++) sim.step(1 / 60)
      for (const p of prints) assert.ok(trace(level, ...level.notches[p.notch], p.angle).solved, `${level.id} ${deg}`)
    }
  }
})

test('sound calls are harmless before audio exists', () => {
  const audio = createAudio()
  audio.sync(0, new Set([0]))
  audio.setHidden(true)
  audio.won(0)
  audio.silence()
})
