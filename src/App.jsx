import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { NoToneMapping } from 'three'
import { levels } from './engine/levels.js'
import { solve } from './engine/solver.js'
import { createSim, START_ANGLE } from './game/sim.js'
import { createAudio } from './game/audio.js'
import { attachControls } from './game/controls.js'
import { loadProgress, saveProgress } from './game/progress.js'
import { createLightMap, Paper } from './scene/Paper.jsx'
import { Pieces } from './scene/Pieces.jsx'
import { Emitter } from './scene/Emitter.jsx'
import { Beam } from './scene/Beam.jsx'
import { Rig, toSheet } from './scene/Rig.jsx'
import { Hud, Prints } from './ui/Hud.jsx'
import { t } from './i18n.js'

const media = (q) => globalThis.matchMedia?.(q).matches ?? false
const reducedMotion = media('(prefers-reduced-motion: reduce)')
const coarse = media('(pointer: coarse)')
const hasWebgl = (() => {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
})()

/** Until the first input the beam looks around by itself, showing that it turns. */
const attractAngle = (time) => START_ANGLE + 0.15 * Math.sin(time * 0.8)

export default function App() {
  const [progress, setProgress] = useState(loadProgress)
  const [index, setIndex] = useState(() => Math.max(0, levels.findIndex((l) => !loadProgress()[l.id])))
  const [won, setWon] = useState(false)
  const [muted, setMuted] = useState(false)
  const [hintStep, setHintStep] = useState(0)
  const [wall, setWall] = useState(false)
  const [touched, setTouched] = useState(false)

  const events = useRef(() => {})
  const { sim, audio, view, light } = useMemo(() => {
    const sim = createSim((type, data) => events.current(type, data))
    sim.load(levels[index], index)
    return { sim, audio: createAudio(), light: createLightMap(coarse ? 640 : 896), view: { opening: 0, day: 0, front: 0 } }
    // The simulation outlives level changes, which go through goTo().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  events.current = (type, data) => {
    if (type === 'lit') audio.lit(sim.index, data)
    if (type === 'unlit') audio.unlit(data)
    if (type === 'notch') audio.notch()
    if (type === 'won') {
      audio.won(sim.index)
      setWon(true)
      setProgress((p) => {
        const next = { ...p, [sim.level.id]: data }
        saveProgress(next)
        return next
      })
    }
  }

  const board = useRef()
  const three = useRef()
  const seen = useRef(false)
  const wake = useCallback(() => three.current?.invalidate(), [])

  const goTo = useCallback(
    (i) => {
      audio.silence()
      sim.load(levels[i], i)
      setIndex(i)
      setWon(false)
      setHintStep(0)
      setWall(false)
      wake()
    },
    [audio, sim, wake]
  )

  useEffect(() => {
    let time = 0
    view.onFrame = (dt) => {
      if (seen.current || reducedMotion || sim.index !== 0 || sim.phase !== 'play') return false
      time += dt
      sim.aim(attractAngle(time))
      return true
    }
    wake()
  }, [sim, view, wake])

  useEffect(() => {
    if (!board.current) return
    return attachControls(board.current, {
      sim,
      wake,
      keysBlocked: () => !!document.querySelector('dialog[open]'),
      toSheet: (x, y) => three.current && toSheet(three.current.camera, board.current.getBoundingClientRect(), x, y),
      onFirstInput: () => {
        const first = !seen.current
        seen.current = true
        if (first) setTouched(true)
        return first
      }
    })
  }, [sim, wake])

  useEffect(() => {
    const start = () => {
      audio.start()
      if (sim.phase === 'play') audio.sync(sim.index, sim.beam.lit)
    }
    const visibility = () => audio.setHidden(document.hidden)
    document.addEventListener('visibilitychange', visibility)
    addEventListener('pointerup', start)
    addEventListener('keydown', start)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      removeEventListener('pointerup', start)
      removeEventListener('keydown', start)
    }
  }, [audio, sim])

  // Back to the table once a sheet is picked or the next one is laid out.
  useEffect(() => {
    if (!wall && seen.current) board.current?.focus({ preventScroll: true })
  }, [wall, index])

  const hint = useMemo(() => {
    if (!hintStep) return null
    const [{ notch, angle }] = solve(levels[index])
    // First the notch, then the direction. With a single notch, straight to the direction.
    return { notch, angle, line: hintStep > 1 || levels[index].notches.length === 1 }
  }, [hintStep, index])
  useEffect(wake, [hint, wake])

  if (!hasWebgl) return <p className="fallback">{t.noWebgl}</p>
  const level = levels[index]
  return (
    <main>
      <div className="board" ref={board} tabIndex={0} role="application" aria-label={t.board}>
        <Canvas
          frameloop="demand"
          dpr={[1, 2]}
          gl={{ antialias: true, toneMapping: NoToneMapping, powerPreference: 'high-performance' }}
          onCreated={(state) => {
            three.current = state
            state.gl.setClearColor('#04070d')
            if (import.meta.env.VITE_DEBUG) window.__reflection = { sim, state }
          }}
        >
          <Rig sim={sim} view={view} reducedMotion={reducedMotion} />
          <Paper sim={sim} light={light} view={view} />
          <Pieces key={level.id} sim={sim} level={level} light={light} view={view} />
          <Emitter sim={sim} level={level} light={light} view={view} hint={won ? null : hint} />
          <Beam sim={sim} view={view} />
        </Canvas>
      </div>
      <Hud
        index={index}
        won={won}
        muted={muted}
        hinted={!!hint?.line}
        showGesture={!touched && index === 0}
        onSheets={() => {
          seen.current = true // stop the demonstration behind the dialog
          setWall(true)
        }}
        onHint={() => setHintStep((s) => s + 1)}
        onMute={() => {
          audio.setMuted(!muted)
          setMuted(!muted)
          if (sim.phase === 'play') audio.sync(sim.index, sim.beam.lit)
        }}
        onNext={() => (index === levels.length - 1 ? setWall(true) : goTo(index + 1))}
      />
      {wall && <Prints index={index} progress={progress} onPick={goTo} onClose={() => setWall(false)} />}
    </main>
  )
}
