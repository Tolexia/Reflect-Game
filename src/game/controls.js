import { wrap } from './sim.js'
import { DEG } from '../engine/solver.js'

export const FINE_GAIN = 0.45
const GRAB_RADIUS = 0.75
const JUMP = 12 * DEG
const TAP = { px: 8, ms: 350 }

/**
 * One gesture for every device: point where the light should go, drag the lamp to
 * slide it. A mouse aims without any click. A finger hides what it touches, so once
 * down it steers relatively, slower when it moves slowly.
 */
export function attachControls(element, { sim, toSheet, wake, onFirstInput, keys = globalThis.window, keysBlocked = () => false }) {
  let mode = null // 'aim' | 'slide'
  let pointer = null
  let previous = 0
  let time = 0
  let press = null

  const nearestNotch = ([x, y]) => {
    let best = 0
    let d = Infinity
    sim.level.notches.forEach(([nx, ny], i) => {
      const e = Math.hypot(nx - x, ny - y)
      if (e < d) [best, d] = [i, e]
    })
    return [best, d]
  }
  const polar = ([x, y]) => Math.atan2(y - sim.y, x - sim.x)
  const fromLamp = ([x, y]) => Math.hypot(x - sim.x, y - sim.y)

  const down = (e) => {
    if (pointer !== null || sim.phase !== 'play' || (e.pointerType === 'mouse' && e.button !== 0)) return
    const p = toSheet(e.clientX, e.clientY)
    if (!p) return
    const first = onFirstInput()
    press = { x: e.clientX, y: e.clientY, at: e.timeStamp, moved: false }
    pointer = e.pointerId
    element.setPointerCapture?.(pointer)
    const [notch, d] = nearestNotch(p)
    if (sim.level.notches.length > 1 && (fromLamp(p) < GRAB_RADIUS || d < GRAB_RADIUS)) {
      mode = 'slide'
      sim.setNotch(notch)
    } else {
      mode = 'aim'
      previous = polar(p)
      time = e.timeStamp
      // A drag that starts close to the beam is fine tuning: do not make it jump.
      if (first || e.pointerType === 'mouse' || Math.abs(wrap(previous - sim.targetAngle)) > JUMP) sim.aim(previous)
    }
    wake()
  }

  const move = (e) => {
    if (pointer !== null && e.pointerId !== pointer) return
    if (pointer === null && e.pointerType !== 'mouse') return
    const p = toSheet(e.clientX, e.clientY)
    if (!p || sim.phase !== 'play') return
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > TAP.px) press.moved = true
    if (mode === 'slide') sim.setNotch(nearestNotch(p)[0])
    else if (e.pointerType === 'mouse') {
      onFirstInput()
      const close = fromLamp(p) < GRAB_RADIUS
      element.style.cursor = sim.level.notches.length > 1 && nearestNotch(p)[1] < GRAB_RADIUS ? 'grab' : 'crosshair'
      if (!close) sim.aim(polar(p))
    } else if (fromLamp(p) > 0.5) {
      const a = polar(p)
      const delta = wrap(a - previous)
      const speed = Math.abs(delta) / Math.max(0.004, (e.timeStamp - time) / 1000)
      const gain = FINE_GAIN + (1 - FINE_GAIN) * Math.min(1, Math.max(0, (speed - 0.15) / 0.6))
      previous = a
      time = e.timeStamp
      sim.nudge(delta * gain)
    }
    wake()
  }

  const up = (e) => {
    if (e.pointerId !== pointer) return
    // A tap always means "light this point", however close the beam already is.
    if (mode === 'aim' && e.type === 'pointerup' && !press.moved && e.timeStamp - press.at < TAP.ms) {
      const p = toSheet(e.clientX, e.clientY)
      if (p) sim.aimAt(...p)
      wake()
    }
    pointer = null
    mode = null
    press = null
  }

  const key = (e) => {
    if (keysBlocked() || e.altKey || e.ctrlKey || e.metaKey) return
    const step = (e.shiftKey ? 0.15 : 0.75) * DEG
    const action = {
      ArrowLeft: () => sim.nudge(step),
      ArrowRight: () => sim.nudge(-step),
      ArrowUp: () => sim.setNotch(sim.notch + 1),
      ArrowDown: () => sim.setNotch(sim.notch - 1)
    }[e.key]
    if (!action) return
    e.preventDefault()
    onFirstInput()
    action()
    wake()
  }

  const listeners = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, lostpointercapture: up }
  for (const [name, fn] of Object.entries(listeners)) element.addEventListener(name, fn)
  // Arrow keys work from the start, whatever holds the focus.
  keys?.addEventListener('keydown', key)
  return () => {
    for (const [name, fn] of Object.entries(listeners)) element.removeEventListener(name, fn)
    keys?.removeEventListener('keydown', key)
  }
}
