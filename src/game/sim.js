import { trace } from '../engine/optics.js'

// Game state advanced by step(dt). Mutable on purpose: the scene reads it inside the
// frame loop, and React is only told about the few events the interface shows.

export const CHARGE_TIME = 0.3 // seconds of steady light a crystal needs
const DRAIN_TIME = 0.5 // a shaky finger loses charge slowly
const AIM_SPEED = 16
const RAIL_SPEED = 12
const DEVELOP_TIME = 2.6
const IDLE = 1e-4
/** Every sheet opens on this aim: it lights nothing, so nothing can be won by inheritance. */
export const START_ANGLE = 0.9

export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

export function createSim(onEvent = () => {}) {
  const sim = {
    level: null,
    index: 0,
    notch: 0,
    x: 0,
    y: 0,
    angle: 0,
    targetAngle: 0,
    charge: [],
    beam: null,
    phase: 'play', // 'play' | 'won'
    develop: 0, // 0..1 exposure of the print once solved
    enter: 0, // 0..1 pieces rising on a new sheet
    version: 0, // bumped whenever the light changes
    lastLit: 0
  }

  sim.load = (level, index, angle = START_ANGLE) => {
    Object.assign(sim, { level, index, notch: level.start, phase: 'play', develop: 0, enter: 0 })
    ;[sim.x, sim.y] = level.notches[level.start]
    sim.angle = sim.targetAngle = angle
    sim.charge = level.crystals.map(() => 0)
    retrace()
  }

  function retrace() {
    const previous = sim.beam?.lit
    sim.beam = trace(sim.level, sim.x, sim.y, sim.angle)
    sim.version++
    if (previous) {
      for (const i of sim.beam.lit) {
        if (previous.has(i)) continue
        sim.lastLit = i
        onEvent('lit', i)
      }
      for (const i of previous) if (!sim.beam.lit.has(i) && i < sim.charge.length) onEvent('unlit', i)
    }
  }

  sim.aim = (angle) => {
    if (sim.phase === 'play') sim.targetAngle = angle
  }
  sim.aimAt = (x, y) => sim.aim(Math.atan2(y - sim.y, x - sim.x))
  sim.nudge = (delta) => sim.aim(wrap(sim.targetAngle + delta))
  sim.setNotch = (n) => {
    const next = Math.max(0, Math.min(sim.level.notches.length - 1, n))
    if (sim.phase !== 'play' || next === sim.notch) return
    sim.notch = next
    onEvent('notch', next)
  }

  /** Advance time. Returns true while something still moves, so idle frames cost nothing. */
  sim.step = (dt) => {
    let busy = false
    if (sim.enter < 1) {
      sim.enter = Math.min(1, sim.enter + dt / 0.9)
      busy = true
    }
    if (sim.phase === 'play') {
      const [nx, ny] = sim.level.notches[sim.notch]
      const da = wrap(sim.targetAngle - sim.angle)
      const slide = Math.hypot(nx - sim.x, ny - sim.y)
      if (Math.abs(da) > IDLE || slide > IDLE) {
        const ka = 1 - Math.exp(-dt * AIM_SPEED)
        const kr = 1 - Math.exp(-dt * RAIL_SPEED)
        sim.angle = Math.abs(da) > IDLE * 5 ? wrap(sim.angle + da * ka) : sim.targetAngle
        sim.x = slide > 0.002 ? sim.x + (nx - sim.x) * kr : nx
        sim.y = slide > 0.002 ? sim.y + (ny - sim.y) * kr : ny
        retrace()
        busy = true
      }
      sim.charge.forEach((c, i) => {
        const lit = sim.beam.lit.has(i)
        const next = lit ? Math.min(1, c + dt / CHARGE_TIME) : Math.max(0, c - dt / DRAIN_TIME)
        if (next !== c) busy = true
        sim.charge[i] = next
      })
      // The saved print must replay from the notch itself, so the lamp has to have arrived.
      const [hx, hy] = sim.level.notches[sim.notch]
      if (sim.beam.solved && sim.x === hx && sim.y === hy && sim.charge.every((c) => c >= 1)) {
        sim.phase = 'won'
        busy = true
        onEvent('won', { notch: sim.notch, angle: sim.angle })
      }
    } else if (sim.develop < 1) {
      sim.develop = Math.min(1, sim.develop + dt / DEVELOP_TIME)
      busy = true
    }
    return busy
  }
  return sim
}
