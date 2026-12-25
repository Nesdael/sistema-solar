import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { deepPlace } from '@/data/cosmos'
import { eventOf, EVENTS, STAGE_PC, type CosmicEvent } from '@/data/events'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { deep } from '@/engine/deep'
import type { QualityConfig } from '@/engine/quality'
import { openStage, stage, stepStage } from '@/engine/stage'
import { backdrop, cameraFrom, lienzo, paintSky, skyCube } from './backdrop'
import { EVENT_FRAG } from './shaders/events'
import { NEB_VERT } from './shaders/nebula'
import { defer } from './Warmup'

/** Entre estas distancias, en radios del escenario, aparece el evento. */
const FAR = 6e4, NEAR = 4000

/** El evento cósmico que se visita, en volumen. */
export function CosmicEvents({ q }: { q: QualityConfig }) {
  const v = useMemo(() => {
    const o = q.noiseOctaves, root = new THREE.Group(), sky = skyCube(o), back = backdrop(lienzo(o))
    const u = { uSky: { value: sky.texture }, uCam: { value: new THREE.Vector3(0, 0, 3) }, uS: { value: 0 }, uTime: { value: 0 }, uToLocal: { value: new THREE.Matrix3() }, uInvProj: { value: new THREE.Matrix4() } }
    // Los campos magnéticos cuestan más por muestra y necesitan menos.
    // Un programa por evento: se compilan de uno en uno y primero el que hace falta. Aquí solo están para eso.
    const marches = EVENTS.map((e) => {
      const m = new THREE.ShaderMaterial({ vertexShader: NEB_VERT, fragmentShader: EVENT_FRAG[e.look]!, uniforms: u, defines: { EV: e.look, STEPS: Math.round(([36, 36, 36, 48, 64, 90, 130][o] ?? 64) * (e.group === 'remnant' ? 0.7 : 1)) }, depthWrite: false, depthTest: false, blending: THREE.NoBlending }), mesh = new THREE.Mesh(back.plane, m)
      mesh.frustumCulled = mesh.visible = false
      root.add(defer(mesh, () => rig.mode === 'deep' && eventOf(rig.deepHeading?.id) === e))
      return m
    })
    root.add(defer(back.copy, () => rig.mode === 'deep' && eventOf(rig.deepHeading?.id) !== undefined))
    return { root, sky, back, u, marches, shown: null as CosmicEvent | null, painted: false }
  }, [q])
  useEffect(() => () => { v.sky.dispose(); v.back.dispose(); for (const m of v.marches) m.dispose() }, [v])

  // Después de `BlackHoles`, que pone `deep.hole` a cero si no hay ninguno.
  useFrame((st, dt) => {
    const t = rig.mode === 'deep' ? rig.deepTarget : null, e = eventOf(t?.id)
    v.back.copy.visible = false
    if (!e || !t) { if (v.shown && (rig.mode !== 'deep' || eventOf(rig.deepHeading?.id) !== v.shown)) { v.shown = null; openStage(null) } return }
    if (v.shown !== e) { v.shown = e; v.painted = false; if (stage.id !== e.id) openStage(e.id) }
    const D = cameraFrom(deepPlace(t.id)!.pos, STAGE_PC, v.u.uCam.value).length(), m = v.marches[EVENTS.indexOf(e)]!
    const fade = m.visible ? 1 - THREE.MathUtils.smoothstep(Math.log(D), Math.log(NEAR), Math.log(FAR)) : 0
    if (fade < 0.002) return
    deep.hole = fade
    deep.near = true
    v.back.copy.visible = true
    if (!v.painted) v.painted = paintSky(st.gl, v.sky)
    // Empieza cuando ya se está cerca.
    if (D < 30) stepStage(e, Math.min(dt, 0.1))
    v.u.uS.value = stage.at
    v.u.uTime.value = clock.elapsed
    v.u.uInvProj.value.copy(rig.camera.projectionMatrixInverse)
    v.back.draw(st.gl, st.viewport.dpr, m, fade)
  })
  return <primitive object={v.root} />
}
