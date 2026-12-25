import { useFrame } from '@react-three/fiber'
import { Bloom, DepthOfField, EffectComposer, Noise, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { BlendFunction, type BloomEffect, DepthOfFieldEffect, type EffectComposer as Composer, ToneMappingMode } from 'postprocessing'
import { useEffect, useMemo, useRef, type Ref } from 'react'
import * as THREE from 'three'
import { project, rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { deep } from '@/engine/deep'
import { optics } from '@/engine/optics'
import type { QualityConfig } from '@/engine/quality'
import { world } from '@/engine/world'
import { useApp } from '@/store/useApp'
import { SunFlareEffect } from './SunFlareEffect'

const ORIGIN: [number, number, number] = [0, 0, 0]
const sun = { x: 0, y: 0, z: 0 }
const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3()

/** Fracción visible del Sol desde la cámara, comprobada contra cada esfera. */
function sunVisibility(): number {
  const s = world.get('sun')
  if (!s.visible) return 0
  world.relative(s.pos, a)
  const cam = rig.camera.position
  const dist = d.copy(a).sub(cam).length()
  d.divideScalar(dist)
  let vis = 1
  for (const o of world.bodies) {
    if (!o.visible || o === s || o.px < 6) continue
    world.relative(o.pos, b).sub(cam)
    const t = b.dot(d)
    if (t <= 0 || t >= dist) continue
    const m = Math.sqrt(Math.max(0, b.lengthSq() - t * t))
    const sunR = (s.radius / dist) * t
    vis *= THREE.MathUtils.smoothstep(m, o.radius - sunR * 0.8, o.radius + sunR * 0.8)
  }
  return vis
}

export function Effects({ q, composer }: { q: QualityConfig; composer: Ref<Composer> }) {
  const flare = useMemo(() => new SunFlareEffect(q.maxTexture >= 4096 ? 36 : 20), [q.maxTexture])
  useEffect(() => () => flare.dispose(), [flare])
  const dof = useRef<DepthOfFieldEffect>(null)
  const bloom = useRef<BloomEffect>(null)
  const close = useApp((s) => q.dof && !s.free && !s.xray && s.scale === 'visual' && s.selected !== null && s.selected !== 'sun' && !s.travel)

  useFrame(({ gl }, dt) => {
    project('sun', sun)
    const u = flare.uniforms
    const x = sun.x / rig.width, y = 1 - sun.y / rig.height
    const inside = sun.z > 0 ? 1 - THREE.MathUtils.smoothstep(Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5)), 0.5, 0.85) : 0
    const s = world.get('sun')
    const px = s.px / Math.min(rig.height, rig.width * 1.2)
    // Dentro de la corona el destello estorba: se apaga al acercarse.
    const near = 1 - THREE.MathUtils.smoothstep(px, 0.18, 0.5)
    // De pie en Marte, el Sol y su resplandor los dibuja `MarsSky`.
    const hidden = world.mode === 'compare' || rig.mode === 'sky' || !deep.solar
    const open = hidden ? 0 : inside * sunVisibility()
    const vis = open * near
    const k = Math.min(1, dt * 7)
    // Exposición adaptativa: cuanto más Sol entra en cuadro, más se cierra el diafragma.
    const glare = open * THREE.MathUtils.smoothstep(px, 0.05, 0.6)
    gl.toneMappingExposure += (THREE.MathUtils.lerp(1, 0.74, glare) * optics.exposure - gl.toneMappingExposure) * Math.min(1, dt * 2.2)
    if (bloom.current) {
      // El resplandor se encoge cuando el disco ya se aprecia, para no tapar los planetas interiores.
      const disc = open * THREE.MathUtils.smoothstep(px, 0.015, 0.07)
      bloom.current.intensity += (THREE.MathUtils.lerp(0.62, 0.26, disc) * optics.bloom - bloom.current.intensity) * k
    }
    const d2 = s.camDist * s.camDist - s.radius * s.radius
    u.get('uRad')!.value = d2 > 0 ? (0.5 * s.radius) / Math.sqrt(d2) / Math.tan((rig.camera.fov * Math.PI) / 360) : 1
    u.get('uHeat')!.value = rig.reduced ? 0 : open * THREE.MathUtils.smoothstep(px, 0.2, 0.5)
    u.get('uClock')!.value = clock.elapsed % 1000
    u.get('uWarp')!.value = rig.reduced ? 0 : rig.warp
    ;(u.get('uSun')!.value as THREE.Vector2).set(x, y)
    u.get('uVis')!.value += (vis - (u.get('uVis')!.value as number)) * k
    u.get('uFar')!.value = 1 - THREE.MathUtils.smoothstep(px, 0.004, 0.035)
    // Desde muy lejos (vista general real) el destello se recoge para no tapar los planetas interiores.
    u.get('uTight')!.value = 1 - THREE.MathUtils.smoothstep(px, 0.0006, 0.005)
    u.get('uShafts')!.value += (THREE.MathUtils.smoothstep(px, 0.05, 0.15) * inside * near * (hidden ? 0 : 1) - (u.get('uShafts')!.value as number)) * k
    if (dof.current) {
      const t = world.get(rig.target === 'center' ? 'sun' : rig.target)
      dof.current.target = world.relative(t.pos, dof.current.target ?? new THREE.Vector3())
      // Rango proporcional al cuerpo: él y sus lunas quedan nítidos y solo se suaviza el fondo.
      dof.current.bokehScale += ((close && rig.mode !== 'geo' && rig.mode !== 'sky' ? q.bokeh * optics.dof : 0) - dof.current.bokehScale) * k
      dof.current.cocMaterial.focusRange = Math.max(t.radius * 45, t.camDist * 6)
    }
  }, -10)

  return (
    // El desenfoque queda siempre montado: quitarlo con MSAA activo invalida el búfer de
    // profundidad y congela la imagen. Al cambiar de calidad se reconstruye toda la cadena.
    <EffectComposer ref={composer} key={`${q.msaa}-${q.dof}`} multisampling={q.msaa} frameBufferType={THREE.HalfFloatType} enableNormalPass={false}>
      {q.dof ? <DepthOfField ref={dof} target={ORIGIN} focusRange={100} bokehScale={0} height={720} /> : <></>}
      {q.flare ? <primitive object={flare} /> : <></>}
      {q.bloom ? <Bloom ref={bloom} mipmapBlur intensity={0.62} luminanceThreshold={0.92} luminanceSmoothing={0.35} radius={0.72} /> : <></>}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      {q.film ? <Vignette eskil={false} offset={0.22} darkness={0.62} /> : <></>}
      {q.film ? <Noise blendFunction={BlendFunction.OVERLAY} opacity={0.045} /> : <></>}
      {q.msaa === 0 && q.bloom ? <SMAA /> : <></>}
    </EffectComposer>
  )
}
