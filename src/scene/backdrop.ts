/** Lo común a los agujeros negros y los eventos cósmicos: se dibujan aparte y cubren la vista. */
import * as THREE from 'three'
import type { Vec3 } from '@/astronomy/constants'
import { rig } from '@/engine/camera'
import { deep, GAL_TO_SCENE, SCENE_TO_GAL } from '@/engine/deep'
import { HOLE_COPY_FRAG } from './shaders/blackHole'
import { NEB_COPY_VERT } from './shaders/nebula'
import { SKY_FRAG, SKY_VERT, STAR_FRAG, STAR_VERT } from './shaders/space'
import { skyParts } from './Sky'

/** Resolución del lienzo según la calidad. */
export const lienzo = (octaves: number): number => [0.4, 0.4, 0.45, 0.5, 0.62, 0.8, 1][octaves] ?? 0.6
export const skyCube = (octaves: number): THREE.WebGLCubeRenderTarget => new THREE.WebGLCubeRenderTarget([512, 512, 512, 768, 1024, 1536, 2048][octaves] ?? 1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false })

/** Cielo de fondo: la Vía Láctea y las estrellas vistas desde la Tierra, que es el único que se conoce. Devuelve si ha podido. */
export function paintSky(gl: THREE.WebGLRenderer, cube: THREE.WebGLCubeRenderTarget): boolean {
  const from = skyParts.current
  if (!from) return false
  const scene = new THREE.Scene(), flags = { depthWrite: false, depthTest: false }, n = (value: number): { value: number } => ({ value })
  const pano = new THREE.Mesh(from.sky.geometry, new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: { uMap: from.sky.material.uniforms.uMap!, uGal: { value: SCENE_TO_GAL }, uDim: n(1.5) }, side: THREE.BackSide, ...flags }))
  const dots = new THREE.Points(from.stars.geometry, new THREE.ShaderMaterial({ vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, uniforms: { ...from.stars.material.uniforms, uPx: n(cube.width / 900), uDim: n(1.4), uCam: { value: new THREE.Vector3() }, uOut: n(0), uFade: n(1), uSun: n(0), uHide: n(0), uToScene: { value: GAL_TO_SCENE } }, transparent: true, blending: THREE.AdditiveBlending, ...flags }))
  pano.renderOrder = -1
  pano.frustumCulled = dots.frustumCulled = false
  scene.add(pano, dots)
  new THREE.CubeCamera(0.01, 10, cube).update(gl, scene)
  pano.material.dispose()
  dots.material.dispose()
  return true
}

/** Cámara respecto a un lugar, en unidades de `unit` pársecs. Junto a él, restar posiciones enormes perdería la precisión: basta con la distancia. */
export function cameraFrom(p: Vec3, unit: number, out: THREE.Vector3): THREE.Vector3 {
  const c = deep.cam, f = deep.focus
  if (Math.hypot(f[0] - p[0], f[1] - p[1], f[2] - p[2]) < 1e-9 * Math.max(1, deep.off)) return out.copy(rig.camera.position).sub(rig.pan).normalize().multiplyScalar(deep.pc / unit)
  return out.set(c[0] - p[0], c[1] - p[1], c[2] - p[2]).applyMatrix3(GAL_TO_SCENE).divideScalar(unit)
}

/** Lienzo donde se dibuja un material de pantalla completa y malla que lo lleva a la escena. */
export function backdrop(scale: number) {
  const plane = new THREE.PlaneGeometry(2, 2), target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), inner = new THREE.Scene(), quad = new THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>(plane)
  quad.frustumCulled = false
  inner.add(quad)
  const copy = new THREE.Mesh(plane, new THREE.ShaderMaterial({ vertexShader: NEB_COPY_VERT, fragmentShader: HOLE_COPY_FRAG, uniforms: { uMap: { value: target.texture }, uFade: { value: 0 } }, transparent: true, depthWrite: false, depthTest: false }))
  copy.frustumCulled = copy.visible = false
  copy.renderOrder = 15
  return {
    plane, copy,
    draw(gl: THREE.WebGLRenderer, dpr: number, m: THREE.ShaderMaterial, fade: number, extra?: THREE.Object3D): void {
      const k = scale * dpr, w = Math.max(2, Math.round(rig.width * k)), h = Math.max(2, Math.round(rig.height * k)), back = gl.getRenderTarget()
      if (target.width !== w || target.height !== h) target.setSize(w, h)
      quad.material = m
      gl.setRenderTarget(target)
      gl.render(inner, rig.camera)
      if (extra) { const auto = gl.autoClear; gl.autoClear = false; gl.render(extra, rig.camera); gl.autoClear = auto }
      gl.setRenderTarget(back)
      copy.material.uniforms.uFade!.value = fade
    },
    dispose(): void { target.dispose(); plane.dispose(); copy.material.dispose() },
  }
}
