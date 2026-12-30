import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { LIGHT, GLASS } from './palette.js'
import * as S from './shaders.js'

const additive = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcColorFactor // screen: overlapping light never clips harshly
}

function instancedQuad(name, size, count) {
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1))
  g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(THREE.DynamicDrawUsage))
  g.setAttribute('aColor', new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage))
  g.instanceCount = 0
  return g
}

export function Beam({ sim, view }) {
  const { beam, flare, beamMat, flareMat } = useMemo(
    () => ({
      beam: instancedQuad('aSegment', 4, S.MAX_SEGMENTS),
      flare: instancedQuad('aFlare', 4, 32),
      beamMat: new THREE.ShaderMaterial({ vertexShader: S.beamVertex, fragmentShader: S.beamFragment, uniforms: { uOpacity: { value: 1 } }, ...additive }),
      flareMat: new THREE.ShaderMaterial({ vertexShader: S.flareVertex, fragmentShader: S.flareFragment, uniforms: { uOpacity: { value: 1 } }, ...additive })
    }),
    []
  )
  useEffect(() => () => [beam, flare, beamMat, flareMat].forEach((o) => o.dispose()), [beam, flare, beamMat, flareMat])

  useFrame(() => {
    const { segments, hits } = sim.beam
    const n = Math.min(segments.length, S.MAX_SEGMENTS)
    for (let i = 0; i < n; i++) {
      const s = segments[i]
      beam.attributes.aSegment.setXYZW(i, s.x1, s.y1, s.x2, s.y2)
      beam.attributes.aColor.setXYZ(i, ...LIGHT[s.tint])
    }
    beam.instanceCount = n
    let k = 0
    const add = (x, y, size, strength, color) => {
      if (k >= 32 || strength <= 0) return
      flare.attributes.aFlare.setXYZW(k, x, y, size, strength)
      flare.attributes.aColor.setXYZ(k++, ...color)
    }
    add(sim.x, sim.y, 0.8, 0.8, LIGHT.white)
    for (const h of hits.slice(0, 14)) add(h.x, h.y, h.type === 'pane' ? 0.35 : 0.55, h.type === 'absorb' ? 0.5 : 0.9, LIGHT[h.tint])
    sim.level.crystals.forEach((c, i) => add(c.x, c.y, 1.5, sim.charge[i] * 0.75, GLASS[c.tint]))
    flare.instanceCount = k
    for (const g of [beam, flare]) for (const a of ['aSegment', 'aFlare', 'aColor']) if (g.attributes[a]) g.attributes[a].needsUpdate = true
    // Once the print develops, the light goes out and the engraving takes over.
    beamMat.uniforms.uOpacity.value = sim.enter * (1 - view.day)
    flareMat.uniforms.uOpacity.value = sim.enter * (1 - view.day * 0.85)
  })

  return (
    <>
      <mesh geometry={beam} material={beamMat} frustumCulled={false} renderOrder={10} />
      <mesh geometry={flare} material={flareMat} frustumCulled={false} renderOrder={11} />
    </>
  )
}
