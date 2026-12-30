import { useEffect } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'

const DEG = Math.PI / 180
const HALF = [7.4, 4.7] // sheet to keep on screen
const marginsFor = (height) => (height < 500 ? { top: 48, bottom: 58 } : { top: 72, bottom: 96 })

const smooth = (t) => t * t * (3 - 2 * t)
const mix = (a, b, t) => a + (b - a) * t

/**
 * Advances the game, then frames the sheet. On a portrait screen the camera rolls a
 * quarter turn, so the rail sits under the thumb and the sheet fills the phone.
 */
export function Rig({ sim, view, reducedMotion }) {
  const { camera, size, invalidate } = useThree()

  useEffect(() => invalidate(), [invalidate, size])

  useFrame((_, dt) => {
    dt = Math.min(dt, 1 / 30) // the first frame after an idle spell reports the whole pause
    let busy = sim.step(dt)
    if (view.onFrame?.(dt)) busy = true
    if (view.opening < 1) {
      view.opening = reducedMotion ? 1 : Math.min(1, view.opening + dt / 2.2)
      busy = true
    }
    const d = sim.develop
    view.day = smooth(Math.min(1, d * 1.6))
    view.front = 26 * d * d + 6 * d

    const margins = marginsFor(size.height)
    const portrait = size.height > size.width
    const usable = Math.max(0.5, (size.height - margins.top - margins.bottom) / size.height)
    const [hw, hh] = portrait ? [HALF[1], HALF[0]] : HALF
    const halfHeight = Math.max(hh / usable, hw / (size.width / size.height))
    const open = 1 - (1 - view.opening) ** 3
    const lift = reducedMotion ? 0 : smooth(Math.min(1, d * 1.2))
    const tilt = mix(64, 7, open) + 17 * lift
    const dist = (halfHeight / Math.tan(15 * DEG)) * mix(0.72, 1.02, open) * (1 + 0.1 * lift)
    const [ux, uy] = portrait ? [1, 0] : [0, 1]
    const s = Math.sin(tilt * DEG) * dist
    camera.position.set(-ux * s, -uy * s, Math.cos(tilt * DEG) * dist)
    camera.up.set(ux, uy, 0)
    camera.lookAt(0, 0, 0)
    camera.fov = 30
    camera.near = 1
    camera.far = 200
    camera.setViewOffset(size.width, size.height, 0, (margins.bottom - margins.top) / 2, size.width, size.height)
    camera.updateMatrixWorld()
    if (busy) invalidate()
  })
  return null
}

const ray = new THREE.Raycaster()
const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.3)
const hit = new THREE.Vector3()
const ndc = new THREE.Vector2()

/** Sheet coordinates under a pointer, at the height of the beam. */
export function toSheet(camera, rect, clientX, clientY) {
  ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, 1 - ((clientY - rect.top) / rect.height) * 2)
  ray.setFromCamera(ndc, camera)
  return ray.ray.intersectPlane(plane, hit) ? [hit.x, hit.y] : null
}
