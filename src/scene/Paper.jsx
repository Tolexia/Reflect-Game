import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { mirrorEnds } from '../engine/optics.js'
import { LIGHT, GLASS } from './palette.js'
import * as S from './shaders.js'

const vectors = (n, make) => Array.from({ length: n }, make)

/**
 * The light map is only drawn when the light changes, at a fixed low resolution:
 * its cost does not depend on the screen.
 */
export function createLightMap(width) {
  const [aw, ah] = S.LIGHT_AREA
  const target = new THREE.WebGLRenderTarget(width, Math.round((width * ah) / aw), {
    type: THREE.HalfFloatType,
    depthBuffer: false
  })
  const material = new THREE.ShaderMaterial({
    vertexShader: S.quadVertex,
    fragmentShader: S.lightFragment,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uArea: { value: new THREE.Vector2(aw, ah) },
      uSegments: { value: 0 },
      uBars: { value: 0 },
      uStones: { value: 0 },
      uCrystals: { value: 0 },
      uSegment: { value: vectors(S.MAX_SEGMENTS, () => new THREE.Vector4()) },
      uSegmentColor: { value: vectors(S.MAX_SEGMENTS, () => new THREE.Vector3()) },
      uBar: { value: vectors(S.MAX_BARS, () => new THREE.Vector4()) },
      uStone: { value: vectors(S.MAX_STONES, () => new THREE.Vector3()) },
      uCrystal: { value: vectors(S.MAX_CRYSTALS, () => new THREE.Vector3()) },
      uCrystalColor: { value: vectors(S.MAX_CRYSTALS, () => new THREE.Vector3()) }
    }
  })
  const shade = new THREE.WebGLRenderTarget(target.width, target.height, { depthBuffer: false })
  const shadeMaterial = new THREE.ShaderMaterial({
    vertexShader: S.quadVertex,
    fragmentShader: S.shadeFragment,
    depthTest: false,
    depthWrite: false,
    uniforms: material.uniforms
  })
  let shadedLevel = null
  let drawn = ''
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  const camera = new THREE.Camera()

  function pass(gl, mesh, into) {
    const previous = gl.getRenderTarget()
    gl.setRenderTarget(into)
    gl.render(mesh, camera)
    gl.setRenderTarget(previous)
  }

  function bake(gl, baked) {
    if (!baked) {
      baked = new THREE.WebGLRenderTarget(2048, 1408, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
      baked.texture.anisotropy = 4
      baked.texture.wrapS = baked.texture.wrapT = THREE.MirroredRepeatWrapping
    }
    const mat = new THREE.ShaderMaterial({ vertexShader: S.quadVertex, fragmentShader: S.bakeFragment, uniforms: { uArea: material.uniforms.uArea } })
    pass(gl, new THREE.Mesh(quad.geometry, mat), baked)
    mat.dispose()
    return baked
  }

  function update(gl, sim) {
    const key = `${sim.level.id} ${sim.version} ${sim.charge}`
    if (key === drawn) return
    drawn = key
    const u = material.uniforms
    const { level, beam } = sim
    const segments = beam.segments.slice(0, S.MAX_SEGMENTS)
    u.uSegments.value = segments.length
    segments.forEach((s, i) => {
      u.uSegment.value[i].set(s.x1, s.y1, s.x2, s.y2)
      u.uSegmentColor.value[i].fromArray(LIGHT[s.tint])
    })
    u.uBars.value = level.mirrors.length
    level.mirrors.forEach((m, i) => u.uBar.value[i].fromArray(mirrorEnds(m)))
    u.uStones.value = level.stones.length
    level.stones.forEach((s, i) => u.uStone.value[i].set(s.x, s.y, s.r))
    u.uCrystals.value = level.crystals.length
    level.crystals.forEach((c, i) => {
      u.uCrystal.value[i].set(c.x, c.y, sim.charge[i])
      u.uCrystalColor.value[i].fromArray(GLASS[c.tint])
    })
    pass(gl, quad, target)
    if (shadedLevel !== level) {
      shadedLevel = level
      quad.material = shadeMaterial
      pass(gl, quad, shade)
      quad.material = material
    }
  }

  /** The GPU dropped everything: draw both maps again. */
  function reset() {
    drawn = ''
    shadedLevel = null
  }

  return { target, shade, bake, update, reset }
}

export function Paper({ sim, light, view }) {
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const { material, baked } = useMemo(() => {
    // Rendering to half floats is an extension; bytes clip bright spots but still work.
    if (!gl.extensions.has('EXT_color_buffer_float') && !gl.extensions.has('EXT_color_buffer_half_float'))
      light.target.texture.type = THREE.UnsignedByteType
    const baked = light.bake(gl)
    const material = new THREE.ShaderMaterial({
      vertexShader: S.paperVertex,
      fragmentShader: S.paperFragment,
      uniforms: {
        uLight: { value: light.target.texture },
        uShade: { value: light.shade.texture },
        uBake: { value: baked.texture },
        uArea: { value: new THREE.Vector2(...S.LIGHT_AREA) },
        uOrigin: { value: new THREE.Vector2() },
        uAmbient: { value: 0 },
        uDevelop: { value: 0 },
        uFront: { value: 0 }
      }
    })
    return { material, baked }
  }, [gl, light])
  useEffect(() => {
    const restored = () => {
      light.reset()
      light.bake(gl, baked)
      invalidate()
    }
    invalidate()
    gl.domElement.addEventListener('webglcontextrestored', restored)
    return () => {
      gl.domElement.removeEventListener('webglcontextrestored', restored)
      material.dispose()
      baked.dispose()
    }
  }, [material, baked, invalidate, gl, light])

  useFrame(() => {
    light.update(gl, sim)
    const u = material.uniforms
    u.uDevelop.value = sim.develop
    u.uFront.value = view.front
    u.uAmbient.value = 0.08 * sim.enter
    const c = sim.level.crystals[Math.min(sim.lastLit, sim.level.crystals.length - 1)]
    u.uOrigin.value.set(c.x, c.y)
  })

  return (
    <mesh material={material}>
      <planeGeometry args={S.PAPER_SIZE} />
    </mesh>
  )
}
