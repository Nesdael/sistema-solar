import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { fallSpeed, rsPc } from '@/astronomy/blackHole'
import { PC_AU } from '@/astronomy/cosmos'
import { blackbody } from '@/astronomy/starPhysics'
import { holeOf, type BlackHole } from '@/data/blackHoles'
import { deepPlace } from '@/data/cosmos'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { deep } from '@/engine/deep'
import { fallRadius, hole, probeRadius, readMerge, secondAt, stepShow, stopShow } from '@/engine/hole'
import type { QualityConfig } from '@/engine/quality'
import { useApp } from '@/store/useApp'
import { backdrop, cameraFrom, lienzo, paintSky, skyCube } from './backdrop'
import { HOLE_FRAG } from './shaders/blackHole'
import { NEB_VERT } from './shaders/nebula'
import { defer } from './Warmup'

/** Entre estas distancias, en rs, la imagen trazada releva al cielo normal. */
const FAR = 4e4, NEAR = 6000
/** Vueltas por segundo del agujero menor: doce años en 36 segundos. */
const TURN = 1 / 36

/** El agujero negro que se visita, trazado rayo a rayo en un lienzo aparte. */
export function BlackHoles({ q }: { q: QualityConfig }) {
  const v = useMemo(() => {
    const o = q.noiseOctaves, root = new THREE.Group(), sky = skyCube(o), back = backdrop(lienzo(o))
    const f = (value = 0): { value: number } => ({ value }), v4 = (): { value: THREE.Vector4 } => ({ value: new THREE.Vector4() })
    const u = {
      uSky: { value: sky.texture }, uCam: { value: new THREE.Vector3(0, 0, 30) }, uTime: f(), uFall: f(), uDark: f(), uLens: f(1), uDisc: f(1), uDopp: f(1), uShift: f(1), uJets: f(), uGrid: f(), uTemp: f(6000), uSpin: f(1),
      uStar: { value: new THREE.Vector4(0, 1, 0, 2) }, uStarCol: { value: new THREE.Color() }, uDot: v4(), uDotCol: { value: new THREE.Color() }, uA: v4(), uB: v4(), uTwo: f(), uToLocal: { value: new THREE.Matrix3() }, uInvProj: { value: new THREE.Matrix4() },
    }
    const want = (): boolean => rig.mode === 'deep' && holeOf(rig.deepHeading?.id) !== undefined
    const march = new THREE.ShaderMaterial({ vertexShader: NEB_VERT, fragmentShader: HOLE_FRAG, uniforms: u, defines: { STEPS: [90, 90, 90, 120, 160, 220, 300][o] ?? 160, STRIDE: ['.17', '.17', '.17', '.14', '.115', '.09', '.07'][o] ?? '.115' }, depthWrite: false, depthTest: false, blending: THREE.NoBlending })
    // Se dibuja aparte; en la escena solo está para que su programa se compile.
    const sample = new THREE.Mesh(back.plane, march)
    sample.frustumCulled = sample.visible = false
    root.add(defer(sample, want))
    root.add(defer(back.copy, want))
    return { root, sky, back, u, march, shown: null as BlackHole | null, painted: false, turns: 0 }
  }, [q])
  useEffect(() => () => {
    deep.hole = 0
    v.sky.dispose(); v.back.dispose(); v.march.dispose()
  }, [v])

  useFrame((st, dt) => {
    const t = rig.mode === 'deep' ? rig.deepTarget : null, h = holeOf(t?.id)
    if (!h || !t) { v.back.copy.visible = false; deep.hole = 0; if (v.shown && (rig.mode !== 'deep' || rig.deepHeading?.id !== `bh-${v.shown.id}`)) { v.shown = null; stopShow(); useApp.setState({ holeShow: null }) } return }
    if (v.shown !== h) { v.shown = h; v.painted = false }
    const rs = rsPc(h.mass), u = v.u, cam = cameraFrom(deepPlace(t.id)!.pos, rs, u.uCam.value)
    let D = cam.length()
    // En el centro de la galaxia releva mucho antes: desde dentro del bulbo, su resplandor lo taparía todo.
    const [near, far] = h.id === 'sgr-a' ? [30 / rs, 300 / rs] : [NEAR, FAR], fade = 1 - THREE.MathUtils.smoothstep(Math.log(D), Math.log(near), Math.log(far))
    deep.hole = v.march.visible ? fade : 0
    v.back.copy.visible = deep.hole > 0.002
    if (!v.back.copy.visible) return
    deep.near = true
    if (!v.painted) v.painted = paintSky(st.gl, v.sky)

    stepShow(Math.min(dt, 0.1))
    const o = useApp.getState(), on = o.holeView, show = hole.show
    u.uTime.value = clock.elapsed
    u.uLens.value = on.lens ? 1 : 0
    u.uDisc.value = on.disc && h.disc ? 1 : 0
    u.uDopp.value = on.doppler ? 1 : 0
    u.uShift.value = on.shift ? 1 : 0
    u.uJets.value = on.jets && h.jets ? 1 : 0
    u.uGrid.value = on.grid ? 1 : 0
    u.uTemp.value = h.disc ?? 6000
    u.uFall.value = u.uDark.value = 0
    u.uDot.value.w = 0
    if (show === 'fall') {
      D = fallRadius(hole.at)
      cam.setLength(D)
      u.uFall.value = Math.min(0.9995, fallSpeed(D))
      u.uDark.value = THREE.MathUtils.smoothstep(hole.at, 0.93, 0.98)
    }
    hole.dist = D
    if (show === 'probe') {
      // La sonda baja por el lado que se ve, un poco por encima del disco.
      const r = probeRadius(hole.at), s = Math.max(0, 1 - Math.sqrt(1 / r)), yaw = Math.atan2(cam.z, cam.x) + 1.15
      u.uDot.value.set(Math.cos(yaw) * r * 0.8, r * 0.6, Math.sin(yaw) * r * 0.8, 0.28)
      // El brillo cae mucho más deprisa que el color; se deja algo para poder seguirla.
      u.uDotCol.value.setRGB(1, s ** 0.7 * 1.25, s ** 1.4 * 1.5).multiplyScalar(1.5 * s ** 1.1 + 0.02)
    }
    if (h.second) {
      if (!rig.reduced) v.turns += dt * TURN
      const [x, y, z] = secondAt(h, v.turns)
      u.uDot.value.set(x, y, z, 0.7)
      u.uDotCol.value.setRGB(0.75, 0.88, 1).multiplyScalar(1.8)
    }
    u.uTwo.value = 0
    if (h.merger) {
      const m = readMerge(h, show === 'merge' ? hole.at : 0), g = h.merger, M = g.m1 + g.m2, turn = show === 'merge' ? m.phase : clock.elapsed * 0.35
      const a = m.sep * (g.m2 / M), b = m.sep * (g.m1 / M)
      if (m.merged) { u.uA.value.set(0, 0, 0, g.final / M); u.uB.value.set(0, 0, 0, 1e-4) } else {
        u.uA.value.set(Math.cos(turn) * a, 0, Math.sin(turn) * a, g.m1 / M)
        u.uB.value.set(-Math.cos(turn) * b, 0, -Math.sin(turn) * b, g.m2 / M)
      }
      u.uTwo.value = 1
    }
    u.uStar.value.w = 2
    if (h.star) {
      const a = h.star.a / PC_AU / rs, ang = 2.3
      u.uStar.value.set(Math.cos(ang), 0.12, Math.sin(ang), 0)
      const d3 = u.uStar.value
      const l = Math.hypot(d3.x, d3.y, d3.z)
      d3.set(d3.x / l, d3.y / l, d3.z / l, Math.cos(Math.asin(Math.min(0.9, h.star.r / PC_AU / rs / a))))
      const [r, gg, b] = blackbody(h.star.temp)
      u.uStarCol.value.setRGB(r ** 2.2, gg ** 2.2, b ** 2.2).multiplyScalar(h.star.r > 0.05 ? 1.5 : 9)
    }

    u.uInvProj.value.copy(rig.camera.projectionMatrixInverse)
    v.back.draw(st.gl, st.viewport.dpr, v.march, deep.hole)
  })
  return <primitive object={v.root} />
}
