// Every crystal holds one note, so solving a level completes its chord. All sound is
// synthesised; nothing starts before the first tap, as browsers require.

const ROOTS = [220, 246.94, 196, 261.63, 220, 293.66, 246.94, 174.61]
const CHORD = [1, 1.5, 2.25, 2.5, 3] // stacked fifths, then the third

export function createAudio(muted = false) {
  let ctx = null
  let out = null
  const voices = new Map()
  let fade = null

  function start() {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!AC || muted) return
    if (!ctx) {
      ctx = new AC()
      out = ctx.createGain()
      out.gain.value = 0.5
      // Two short feedback delays give the glass some room.
      for (const [time, back] of [[0.23, 0.35], [0.37, 0.3]]) {
        const delay = ctx.createDelay(1)
        const feedback = ctx.createGain()
        const wet = ctx.createGain()
        delay.delayTime.value = time
        feedback.gain.value = back
        wet.gain.value = 0.22
        out.connect(delay).connect(feedback).connect(delay)
        delay.connect(wet).connect(ctx.destination)
      }
      out.connect(ctx.destination)
    }
    if (ctx.state !== 'running' && !globalThis.document?.hidden) ctx.resume() // iOS also says 'interrupted'
  }

  function tone(freq, { gain = 0.1, attack = 0.02, hold = Infinity, release = 0.6, type = 'sine', at = 0 } = {}) {
    const t = ctx.currentTime + at
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + attack)
    osc.connect(g).connect(out)
    osc.start(t)
    const stop = (when = ctx.currentTime) => {
      g.gain.cancelScheduledValues(when)
      g.gain.setTargetAtTime(0, when, release / 4)
      osc.stop(when + release * 2)
    }
    if (hold !== Infinity) stop(t + attack + hold)
    return stop
  }

  const ready = () => ctx && !muted
  const note = (level, i) => ROOTS[level % ROOTS.length] * CHORD[i % CHORD.length]

  const audio = {
    get muted() {
      return muted
    },
    start,
    setMuted(value) {
      muted = value
      if (muted) {
        audio.silence()
        ctx?.suspend()
      } else start()
    },
    lit(level, i) {
      if (!ready() || voices.has(i)) return
      const f = note(level, i)
      const stops = [tone(f, { gain: 0.11, attack: 0.06 }), tone(f * 2.004, { gain: 0.035, attack: 0.12, type: 'triangle' })]
      tone(f * 4, { gain: 0.05, attack: 0.004, hold: 0.01, release: 0.5 })
      voices.set(i, () => stops.forEach((s) => s()))
    },
    unlit(i) {
      voices.get(i)?.()
      voices.delete(i)
    },
    /** A held note must not drone on in a hidden tab. */
    setHidden(hidden) {
      if (hidden) ctx?.suspend()
      else if (ctx) start()
    },
    /** Start the notes of crystals that were lit before sound was available. */
    sync(level, lit) {
      for (const i of lit) audio.lit(level, i)
    },
    silence() {
      clearTimeout(fade)
      for (const stop of voices.values()) stop()
      voices.clear()
    },
    notch() {
      if (ready()) tone(1400, { gain: 0.05, attack: 0.001, hold: 0.004, release: 0.06, type: 'triangle' })
    },
    won(level) {
      if (!ready()) return
      CHORD.forEach((_, i) => {
        tone(note(level, i) * 2, { gain: 0.09, attack: 0.005, hold: 0.05, release: 2.4, at: i * 0.09 })
        tone(note(level, i) * 4, { gain: 0.03, attack: 0.005, hold: 0.02, release: 1.6, at: 0.5 + i * 0.07 })
      })
      fade = setTimeout(audio.silence, 900)
    }
  }
  return audio
}
