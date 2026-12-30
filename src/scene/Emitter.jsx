import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { metal } from './Pieces.jsx'

/** The lamp, the notches of its rail and, on request, the hint. */
export function Emitter({ sim, level, light, view, hint }) {
  const lamp = useRef()
  const mats = useMemo(
    () => ({
      brass: metal(light, [1.0, 0.72, 0.36], 0.95),
      dark: metal(light, [0.2, 0.2, 0.24], 0.8),
      mark: new THREE.MeshBasicMaterial({ color: '#bcd8ff', transparent: true, opacity: 0.55 }),
      ghost: new THREE.MeshBasicMaterial({ color: '#ffe2a8', transparent: true, opacity: 0.9, depthTest: false })
    }),
    [light]
  )
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats])

  useFrame(() => {
    lamp.current.position.set(sim.x, sim.y, 0)
    lamp.current.rotation.z = sim.angle
    mats.brass.uniforms.uDay.value = mats.dark.uniforms.uDay.value = view.day
  })

  const ys = level.notches.map((n) => n[1])
  const [low, high] = [Math.min(...ys), Math.max(...ys)]
  const x = level.notches[0][0]
  const dashes = hint?.line ? Array.from({ length: 6 }, (_, i) => 0.9 + i * 0.5) : []
  return (
    <>
      {ys.length > 1 && (
        <mesh position={[x, (low + high) / 2, 0.01]} material={mats.mark}>
          <planeGeometry args={[0.03, high - low]} />
        </mesh>
      )}
      {ys.map((y) => (
        <mesh key={y} position={[x, y, 0.012]} material={mats.mark}>
          <ringGeometry args={[0.17, 0.21, 32]} />
        </mesh>
      ))}
      {hint && (
        <group position={[...level.notches[hint.notch], 0.05]}>
          <mesh material={mats.ghost} renderOrder={12}>
            <ringGeometry args={[0.58, 0.66, 48]} />
          </mesh>
          <group rotation={[0, 0, hint.angle]}>
            {dashes.map((d) => (
              <mesh key={d} position={[d, 0, 0]} material={mats.ghost} renderOrder={12}>
                <planeGeometry args={[0.28, 0.06]} />
              </mesh>
            ))}
          </group>
        </group>
      )}
      <group ref={lamp}>
        <mesh material={mats.dark} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.12]}>
          <cylinderGeometry args={[0.4, 0.44, 0.24, 48]} />
        </mesh>
        <mesh material={mats.brass} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.3]}>
          <cylinderGeometry args={[0.27, 0.32, 0.22, 48]} />
        </mesh>
        <mesh material={mats.brass} rotation={[0, 0, -Math.PI / 2]} position={[0.32, 0, 0.3]}>
          <cylinderGeometry args={[0.1, 0.15, 0.34, 32]} />
        </mesh>
      </group>
    </>
  )
}
