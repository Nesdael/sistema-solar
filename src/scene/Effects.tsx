import { useFrame } from '@react-three/fiber'
import { Bloom, DepthOfField, EffectComposer, Noise, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { BlendFunction, DepthOfFieldEffect, ToneMappingMode } from 'postprocessing'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { project, rig } from '@/engine/camera'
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

export function Effects({ q }: { q: QualityConfig }) {
  const flare = useMemo(() => new SunFlareEffect(q.maxTexture >= 4096 ? 36 : 20), [q.maxTexture])
  useEffect(() => () => flare.dispose(), [flare])
  const dof = useRef<DepthOfFieldEffect>(null)
  const close = useApp((s) => q.dof && !s.free && !s.xray && s.scale === 'visual' && s.selected !== null && s.selected !== 'sun' && !s.travel)

  useFrame((_, dt) => {
    project('sun', sun)
    const u = flare.uniforms
    const x = sun.x / rig.width, y = 1 - sun.y / rig.height
    const inside = sun.z > 0 ? 1 - THREE.MathUtils.smoothstep(Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5)), 0.5, 0.85) : 0
    const px = world.get('sun').px / rig.height
    // Dentro de la corona el destello estorba: se apaga al acercarse.
    const near = 1 - THREE.MathUtils.smoothstep(px, 0.18, 0.5)
    const vis = world.mode === 'compare' ? 0 : inside * sunVisibility() * near
    const k = Math.min(1, dt * 7)
    ;(u.get('uSun')!.value as THREE.Vector2).set(x, y)
    u.get('uVis')!.value += (vis - (u.get('uVis')!.value as number)) * k
    u.get('uFar')!.value = 1 - THREE.MathUtils.smoothstep(px, 0.004, 0.035)
    u.get('uShafts')!.value += (THREE.MathUtils.smoothstep(px, 0.012, 0.045) * inside * near * (world.mode === 'compare' ? 0 : 1) - (u.get('uShafts')!.value as number)) * k
    if (dof.current) {
      const t = world.get(rig.target === 'center' ? 'sun' : rig.target)
      dof.current.target = world.relative(t.pos, dof.current.target ?? new THREE.Vector3())
      // Rango proporcional al cuerpo: él y sus lunas quedan nítidos y solo se suaviza el fondo.
      dof.current.bokehScale += ((close ? 0.8 : 0) - dof.current.bokehScale) * k
      dof.current.cocMaterial.focusRange = Math.max(t.radius * 45, t.camDist * 6)
    }
  }, -10)

  return (
    // El desenfoque queda siempre montado: quitarlo con MSAA activo invalida el búfer de
    // profundidad y congela la imagen. Al cambiar de calidad se reconstruye toda la cadena.
    <EffectComposer key={`${q.msaa}-${q.dof}`} multisampling={q.msaa} frameBufferType={THREE.HalfFloatType} enableNormalPass={false}>
      {q.dof ? <DepthOfField ref={dof} target={ORIGIN} focusRange={100} bokehScale={0} height={720} /> : <></>}
      {q.flare ? <primitive object={flare} /> : <></>}
      {q.bloom ? <Bloom mipmapBlur intensity={0.62} luminanceThreshold={0.92} luminanceSmoothing={0.35} radius={0.72} /> : <></>}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette eskil={false} offset={0.22} darkness={0.62} />
      <Noise blendFunction={BlendFunction.OVERLAY} opacity={0.045} />
      {q.msaa === 0 && q.bloom ? <SMAA /> : <></>}
    </EffectComposer>
  )
}
