import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { localDirection } from '@/engine/cyclones'
import { altitudeFor, decodeBorders, type BorderLine } from '@/engine/geo'
import { altitudeOver, cameraOver, groundOf, PARALLELS } from '@/engine/ground'
import { isLite } from '@/engine/quality'
import { satLayer } from '@/engine/satLayer'
import { fetchWithRetry } from '@/engine/textures'
import { groundView, SURFACES } from '@/engine/surfaces'
import { TILE_PX } from '@/engine/tiles'
import { world } from '@/engine/world'
import { t } from '@/i18n'
import { useApp } from '@/store/useApp'
import { GroundTiles } from './GroundTiles'
import { LINE_FRAG, LINE_VERT, SAT_FRAG, SAT_VERT } from './shaders/ground'

/** Tramos listos para dibujar: extremos, intensidad y longitud recorrida para los trazos. */
export function lineGeometry(lines: { pts: ArrayLike<number>; k: number; dashed: boolean }[]): THREE.InstancedBufferGeometry {
  const n = lines.reduce((s, l) => s + l.pts.length / 2 - 1, 0)
  const a = new Float32Array(n * 3), b = new Float32Array(n * 3), k = new Float32Array(n * 3)
  let i = 0
  for (const l of lines) {
    let run = 1
    for (let j = 0; j + 3 < l.pts.length; j += 2, i++) {
      const p = localDirection(l.pts[j]!, l.pts[j + 1]!), q = localDirection(l.pts[j + 2]!, l.pts[j + 3]!)
      const step = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * THREE.MathUtils.RAD2DEG
      a.set(p, i * 3)
      b.set(q, i * 3)
      k.set([l.k, l.dashed ? run : 0, l.dashed ? run + step : 0], i * 3)
      run += step
    }
  }
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 3))
  g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 3))
  g.setAttribute('aK', new THREE.InstancedBufferAttribute(k, 3))
  g.instanceCount = n
  return g
}
const borderGeometry = (l: BorderLine[]): THREE.InstancedBufferGeometry => lineGeometry(l.map((x) => ({ pts: x.pts, k: x.disputed ? 0.85 : 1, dashed: x.disputed })))

/** Meridianos y paralelos cada 15°. En la Tierra se resaltan además los paralelos notables. */
export function gridGeometry(earth = true): THREE.InstancedBufferGeometry {
  const range = (from: number, to: number, step: number): number[] => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step)
  const parallel = (lat: number, k: number, dashed: boolean) => ({ pts: range(-180, 180, 3).flatMap((x) => [x, lat]), k, dashed })
  return lineGeometry([
    ...range(-180, 165, 15).map((lon) => ({ pts: range(-90, 90, 3).flatMap((y) => [lon, y]), k: lon === 0 ? 1 : 0.42, dashed: false })),
    ...range(-75, 75, 15).filter((y) => y !== 0 || !earth).map((y) => parallel(y, y === 0 ? 1 : 0.42, false)),
    ...(earth ? PARALLELS : []).map((p) => parallel(p.lat, 1, p.lat !== 0)),
  ])
}

function satGeometry(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  const add = (name: string, a: Float32Array, n: number, live = true): void => { const b = new THREE.BufferAttribute(a, n); if (live) b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, b) }
  add('position', satLayer.pos, 3); add('aVel', satLayer.vel, 3); add('aTime', satLayer.time, 1); add('aOn', satLayer.on, 1); add('aColor', satLayer.color, 3, false)
  return g
}

const ground = groundOf('earth')
const cam = new THREE.Vector3(), inv = new THREE.Matrix4(), ball = new THREE.Sphere()

/** Capas de la Tierra: imágenes de satélite, fronteras, retícula y satélites artificiales. */
export function EarthLayers() {
  const dpr = useThree((s) => s.viewport.dpr)
  const lite = isLite(useApp((s) => s.resolved))
  const v = useMemo(() => {
    const uniforms = { uSunLocal: { value: new THREE.Vector3(1, 0, 0) }, uFlat: { value: 0 }, uPull: { value: 0 }, uTint: { value: new THREE.Vector4(1, 1, 1, 1) }, uCam: { value: cam }, uView: { value: new THREE.Vector2(1, 1) }, uNow: { value: 0 }, uPx: { value: 4 } }
    const root = new THREE.Group()
    const tiles = new GroundTiles(uniforms, lite ? 110 : 200, { url: SURFACES.earth!.url!, maxZ: SURFACES.earth!.maxZ }, { AIR: '' })
    const line = (color: string, width: number, dash: number, order: number): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> => {
      const m = new THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...uniforms, uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0 }, uWidth: { value: width }, uDash: { value: dash } } }))
      m.renderOrder = order
      return m
    }
    const borders = line('#ffe9b8', 1.3, 0.5, 0.5), grid = line('#8fd8ec', 1, 2.4, 0.45)
    const sats = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: SAT_VERT, fragmentShader: SAT_FRAG, transparent: true, depthWrite: false, uniforms: { ...uniforms, uOpacity: { value: 0 } } }))
    sats.renderOrder = 6
    root.add(tiles.group, borders, grid, sats)
    root.traverse((o) => { o.frustumCulled = false })
    return { root, uniforms, tiles, borders, grid, sats, lod: [] as THREE.BufferGeometry[], asked: false, satVersion: -1 }
  }, [lite])
  useEffect(() => () => {
    v.tiles.dispose()
    for (const m of [v.borders, v.grid, v.sats]) { m.geometry.dispose(); m.material.dispose() }
    for (const g of v.lod) g.dispose()
    ground.covered = ground.imagery = false
  }, [v])

  useFrame((_, dt) => {
    const e = world.get('earth'), s = useApp.getState(), { tiles, uniforms } = v
    v.root.visible = e.visible && world.mode !== 'compare' && e.px > 30 && !s.xray && s.phase === 'explore'
    if (!v.root.visible) { ground.covered = ground.imagery = satLayer.visible = false; return }
    world.relative(e.pos, v.root.position)
    v.root.quaternion.copy(e.quat)
    v.root.scale.setScalar(e.radius)
    v.root.updateMatrixWorld(true)
    const alt = altitudeOver('earth'), view = groundView(alt), k = Math.min(1, dt * 6)
    cameraOver('earth', cam)
    inv.copy(v.root.matrixWorld).invert()
    uniforms.uSunLocal.value.copy(e.sunDir).transformDirection(inv)
    uniforms.uFlat.value = view.flat
    uniforms.uPull.value = Math.min(0.012, alt * 0.4) * e.radius
    uniforms.uView.value.set(rig.width, rig.height)

    // Imágenes de satélite. A media resolución de pantalla bastan menos teselas.
    const focal = (rig.height * Math.min(1.6, dpr)) / (2 * Math.tan((rig.camera.fov * Math.PI) / 360))
    const to = s.place && rig.flying && s.selected === 'earth' ? s.place : null
    const goal = to ? altitudeFor(to.span, rig.camera.aspect) : 0
    const z = to ? Math.round(Math.log2((Math.PI * focal) / (TILE_PX * goal * 1.4))) : 0
    tiles.update({
      cam: [cam.x, cam.y, cam.z], focal, coarse: lite ? 2 : 1.4, limit: 90,
      sees: (x, y, zz, r) => rig.frustum.intersectsSphere(ball.set(ball.center.set(x, y, zz).applyMatrix4(v.root.matrixWorld), r * e.radius)),
    }, view.tiles, clock.elapsed, dt, rig.flying, to && goal < 0.4 && rig.mode === 'geo' ? { lon: to.lon, lat: to.lat, z } : null)
    ground.covered = tiles.covered && view.clouds === 0
    ground.imagery = tiles.shown
    ground.bytes = tiles.bytes
    if (tiles.failures > 6) ground.failed = true
    else if (tiles.failures === 0) ground.failed = false

    // Fronteras: se descargan la primera vez que se piden.
    const g = s.geoView
    if (g.borders && !v.asked) {
      v.asked = true
      fetchWithRetry(`${import.meta.env.BASE_URL}data/borders.bin`).then((b) => b.arrayBuffer()).then((b) => { v.lod = decodeBorders(b).map(borderGeometry) }).catch(() => { s.notify(t('geoError')) })
    }
    const near = Math.min(1, Math.max(0, (e.px - 120) / 260))
    const fade = (m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>, want: number): void => {
      const u = m.material.uniforms.uOpacity!
      u.value += (want - u.value) * k
      m.visible = u.value > 0.01
    }
    const lod = v.lod[alt < 0.35 ? 1 : 0]
    if (lod) v.borders.geometry = lod
    fade(v.borders, g.borders && lod ? 0.8 * near : 0)
    if (g.grid && !v.grid.geometry.index) v.grid.geometry = gridGeometry()
    // Una retícula de 15° no orienta a ras de suelo.
    fade(v.grid, g.grid ? 0.6 * near * THREE.MathUtils.smoothstep(alt, 0.01, 0.06) : 0)
    // Los trazos encogen al acercarse para seguir pareciendo trazos.
    v.borders.material.uniforms.uDash!.value = 2 ** Math.round(Math.log2(Math.min(0.8, Math.max(0.01, alt * 0.8))))

    // Satélites artificiales.
    const fast = !clock.paused && Math.abs(clock.rate) > 3600
    const show = g.sats && satLayer.sats.length > 0 && !fast && e.px > 60 && alt > 0.05
    satLayer.visible = show
    if (show) satLayer.update()
    if (v.satVersion !== satLayer.version) {
      v.satVersion = satLayer.version
      v.sats.geometry.dispose()
      v.sats.geometry = satGeometry()
    }
    const op = v.sats.material.uniforms.uOpacity!
    op.value += ((show ? 1 : 0) - op.value) * k
    v.sats.visible = op.value > 0.02 && satLayer.sats.length > 0
    if (v.sats.visible) {
      v.sats.quaternion.copy(satLayer.spin)
      // El Sol, en los ejes de los satélites, que no giran con la Tierra.
      v.sats.material.uniforms.uSunLocal = satSun
      satSun.value.copy(uniforms.uSunLocal.value).applyQuaternion(spinBack.copy(satLayer.spin).invert())
      uniforms.uNow.value = satLayer.now
      uniforms.uPx.value = Math.min(5.5, Math.max(2.4, 2.2 + e.px / 260)) * dpr
      for (const name of ['position', 'aVel', 'aTime', 'aOn']) v.sats.geometry.getAttribute(name).needsUpdate = true
    }
  })
  return <primitive object={v.root} />
}
const satSun = { value: new THREE.Vector3(1, 0, 0) }, spinBack = new THREE.Quaternion()
