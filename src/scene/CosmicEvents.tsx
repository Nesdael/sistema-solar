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
import { FRAMES, type Crash } from '@/engine/galaxyCrash'
import { adaptive } from '@/engine/textures'
import { backdrop, cameraFrom, lienzo, paintSky, skyCube } from './backdrop'
import { EVENT_FRAG } from './shaders/events'
import { CROWD_FRAG, CROWD_VERT } from './shaders/events2'
import { NEB_VERT } from './shaders/nebula'
import { defer } from './Warmup'

/** Entre estas distancias, en radios del escenario, aparece el evento. */
const FAR = 6e4, NEAR = 4000
/** Parte de los pasos que necesitan los eventos más caros por muestra. */
const THRIFT: Record<string, number> = { quasar: 0.72, blazar: 0.72, starbirth: 0.37, planets: 0.58, storm: 0.6 }

/** El evento cósmico que se visita, en volumen. */
export function CosmicEvents({ q }: { q: QualityConfig }) {
  const v = useMemo(() => {
    const o = q.noiseOctaves, root = new THREE.Group(), sky = skyCube(o), back = backdrop(lienzo(o))
    const u = { uSky: { value: sky.texture }, uCam: { value: new THREE.Vector3(0, 0, 3) }, uS: { value: 0 }, uTime: { value: 0 }, uEarth: adaptive('earth').uniform, uP: { value: new THREE.Vector3() }, uQ: { value: new THREE.Vector3() }, uMix: { value: 0 }, uPx: { value: 1 }, uDim: { value: 0.1 }, uToLocal: { value: new THREE.Matrix3() }, uInvProj: { value: new THREE.Matrix4() } }
    // Un programa por evento: se compilan de uno en uno y primero el que hace falta. Aquí solo están para eso.
    const marches = EVENTS.map((e) => {
      const m = new THREE.ShaderMaterial({ vertexShader: NEB_VERT, fragmentShader: EVENT_FRAG[e.look]!, uniforms: u, defines: { EV: e.look, STEPS: Math.round(([36, 36, 36, 48, 64, 90, 130][o] ?? 64) * (e.group === 'remnant' ? 0.7 : THRIFT[e.id] ?? 1)) }, depthWrite: false, depthTest: false, blending: THREE.NoBlending }), mesh = new THREE.Mesh(back.plane, m)
      mesh.frustumCulled = mesh.visible = false
      root.add(defer(mesh, () => rig.mode === 'deep' && eventOf(rig.deepHeading?.id) === e))
      return m
    })
    root.add(defer(back.copy, () => rig.mode === 'deep' && eventOf(rig.deepHeading?.id) !== undefined))
    // Estrellas del choque de galaxias: se calculan la primera vez que se visita.
    const crowd = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: CROWD_VERT, fragmentShader: CROWD_FRAG, uniforms: u, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, transparent: true })), group = new THREE.Scene()
    crowd.frustumCulled = false
    group.add(crowd)
    return { root, sky, back, u, marches, crowd, group, sim: null as Crash | null, worker: null as Worker | null, frame: -1, stars: [5000, 5000, 6000, 12000, 20000, 26000, 32000][o] ?? 16000, shown: null as CosmicEvent | null, painted: false }
  }, [q])
  useEffect(() => () => { v.worker?.terminate(); v.sky.dispose(); v.back.dispose(); v.crowd.geometry.dispose(); v.crowd.material.dispose(); for (const m of v.marches) m.dispose() }, [v])

  /** Pone las estrellas del choque en su sitio: entre dos fotogramas de la simulación. */
  const swarm = (dpr: number): void => {
    const g = v.crowd.geometry, s = v.sim
    v.crowd.visible = s !== null
    if (!s) return
    const x = stage.at * (FRAMES - 1.001), f = Math.floor(x), k = x - f
    if (!g.attributes.aInfo) { g.setAttribute('aInfo', new THREE.BufferAttribute(s.info, 4)); for (const n of ['position', 'aNext']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(s.n * 3), 3).setUsage(THREE.DynamicDrawUsage)) }
    if (f !== v.frame) { v.frame = f; for (const [n, i] of [['position', f], ['aNext', f + 1]] as const) { const a = g.attributes[n] as THREE.BufferAttribute; (a.array as Float32Array).set(s.frames[i]!); a.needsUpdate = true } }
    const at = (i: number, out: THREE.Vector3): void => { const c = s.cores, a = f * 6 + i, b = a + 6; out.set(c[a]! + (c[b]! - c[a]!) * k, c[a + 1]! + (c[b + 1]! - c[a + 1]!) * k, c[a + 2]! + (c[b + 2]! - c[a + 2]!) * k) }
    at(0, v.u.uP.value); at(3, v.u.uQ.value)
    v.u.uMix.value = k
    // Con más estrellas, cada una brilla menos.
    v.u.uDim.value = 0.18 * Math.sqrt(22000 / v.stars)
    v.u.uPx.value = dpr * Math.min(1, rig.height / 900 + 0.2)
  }
  // Después de `BlackHoles`, que pone `deep.hole` a cero si no hay ninguno.
  useFrame((st, dt) => {
    // El choque se calcula durante el vuelo.
    if (!v.worker && rig.deepHeading?.id === 'ev-galaxies') {
      v.worker = new Worker(new URL('../engine/galaxyCrash.worker.ts', import.meta.url), { type: 'module' })
      v.worker.onmessage = (m: MessageEvent<Crash>) => { v.sim = m.data; v.worker?.terminate() }
      v.worker.postMessage(v.stars)
    }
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
    if (D < 30 && (e.id !== 'galaxies' || v.sim)) stepStage(e, Math.min(dt, 0.1))
    v.u.uS.value = stage.at
    v.u.uTime.value = clock.elapsed
    v.u.uInvProj.value.copy(rig.camera.projectionMatrixInverse)
    if (e.id === 'galaxies') swarm(st.viewport.dpr)
    v.back.draw(st.gl, st.viewport.dpr, m, fade, e.id === 'galaxies' ? v.group : undefined)
  })
  return <primitive object={v.root} />
}
