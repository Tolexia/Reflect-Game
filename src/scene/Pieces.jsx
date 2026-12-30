import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { CRYSTAL_RADIUS, MIRROR_THICKNESS } from '../engine/optics.js'
import { crystalPoints } from '../ui/print.js'
import { GLASS } from './palette.js'
import { glassFragment, metalFragment, solidVertex, LIGHT_AREA } from './shaders.js'

function prism(tint, radius, height, bevel) {
  const pts = crystalPoints(tint, radius - bevel)
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))
  return new THREE.ExtrudeGeometry(shape, {
    depth: height - bevel * 2,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    steps: 1
  }).translate(0, 0, bevel)
}

function pebble(r) {
  const g = new THREE.SphereGeometry(1, 48, 32)
  const p = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const k = 1 + 0.03 * Math.sin(v.x * 2.4 + r * 9) * Math.cos(v.y * 2.8 - r * 5)
    p.setXYZ(i, v.x * r * k, v.y * r * k, v.z * 0.42 * k + 0.16)
  }
  g.computeVertexNormals()
  return g
}

const bar = (length, thickness, height) => {
  const b = 0.03
  const shape = new THREE.Shape()
  const [x, y] = [length / 2 - b, thickness / 2 - b]
  shape.moveTo(-x, -y).lineTo(x, -y).lineTo(x, y).lineTo(-x, y).closePath()
  return new THREE.ExtrudeGeometry(shape, { depth: height - b * 2, bevelThickness: b, bevelSize: b, bevelSegments: 2, steps: 1 }).translate(0, 0, b)
}

export const glass = (tint, body) =>
  new THREE.ShaderMaterial({
    vertexShader: solidVertex,
    fragmentShader: glassFragment,
    transparent: true,
    uniforms: { uTint: { value: new THREE.Vector3(...GLASS[tint]) }, uGlow: { value: 0 }, uDay: { value: 0 }, uBody: { value: body } }
  })

export const metal = (light, tint, gloss) =>
  new THREE.ShaderMaterial({
    vertexShader: solidVertex,
    fragmentShader: metalFragment,
    uniforms: {
      uTint: { value: new THREE.Vector3(...tint) },
      uGloss: { value: gloss },
      uDay: { value: 0 },
      uLight: { value: light.target.texture },
      uArea: { value: new THREE.Vector2(...LIGHT_AREA) }
    }
  })

const easeOutBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2

/** Everything standing on the sheet. Remounted for each level. */
export function Pieces({ sim, level, light, view }) {
  const group = useRef()
  const parts = useMemo(() => {
    const silver = metal(light, [0.95, 1.0, 1.08], 0.95)
    const stone = metal(light, [0.12, 0.125, 0.15], 0.45)
    const list = []
    level.mirrors.forEach((m) => list.push({ kind: 'mirror', x: m.x, y: m.y, rot: m.angle, geometry: bar(m.length, MIRROR_THICKNESS, 0.62), material: silver }))
    level.stones.forEach((s) => list.push({ kind: 'stone', x: s.x, y: s.y, rot: 0, geometry: pebble(s.r), material: stone }))
    level.panes.forEach((p) => {
      const material = glass(p.tint, 0.7)
      list.push({ kind: 'pane', x: p.x, y: p.y, rot: p.angle, geometry: bar(p.length, 0.09, 0.56), material })
      // The posts repeat the shape of the crystals this tint can light.
      for (const side of [-1, 1]) {
        const d = side * (p.length / 2 + 0.27)
        list.push({ kind: 'post', x: p.x + Math.cos(p.angle) * d, y: p.y + Math.sin(p.angle) * d, rot: 0, geometry: prism(p.tint, 0.17, 0.3, 0.04), material })
      }
    })
    level.crystals.forEach((c, crystal) =>
      list.push({ kind: 'crystal', crystal, x: c.x, y: c.y, rot: 0, geometry: prism(c.tint, CRYSTAL_RADIUS, 0.6, 0.17), material: glass(c.tint, c.tint === 'white' ? 0.08 : 0.42) })
    )
    return list
  }, [level, light])

  useEffect(
    () => () => {
      for (const p of parts) {
        p.geometry.dispose()
        p.material.dispose()
      }
    },
    [parts]
  )

  useFrame(() => {
    parts.forEach((p, i) => {
      const mesh = group.current.children[i]
      const t = Math.min(1, Math.max(0, sim.enter * 1.9 - (0.9 * i) / parts.length))
      const k = t < 1 ? Math.max(0.001, easeOutBack(t)) : 1
      mesh.scale.set(k, k, k)
      p.material.uniforms.uDay.value = view.day
      if (p.kind === 'crystal') p.material.uniforms.uGlow.value = sim.charge[p.crystal]
    })
  })

  return (
    <group ref={group}>
      {parts.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, 0]} rotation={[0, 0, p.rot]} geometry={p.geometry} material={p.material} />
      ))}
    </group>
  )
}
