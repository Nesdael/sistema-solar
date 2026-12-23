import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { altitudeFor } from '@/engine/geo'
import { altitudeOver, cameraOver, groundOf } from '@/engine/ground'
import { isLite } from '@/engine/quality'
import { groundView, isHidden, SURFACES } from '@/engine/surfaces'
import { adaptive, fetchWithRetry } from '@/engine/textures'
import { TILE_PX } from '@/engine/tiles'
import { world } from '@/engine/world'
import { useApp } from '@/store/useApp'
import { gridGeometry, lineGeometry } from './EarthLayers'
import { GroundTiles } from './GroundTiles'
import { LINE_FRAG, LINE_VERT } from './shaders/ground'

const IDS = Object.keys(SURFACES).filter((id) => id !== 'earth')
const cam = new THREE.Vector3(), inv = new THREE.Matrix4(), ball = new THREE.Sphere()
type Lines = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>

/** Imágenes de cerca, coordenadas y recorridos de los rovers en los mundos a los que se puede bajar, menos la Tierra. Uno a la vez. */
export function WorldLayers() {
  const dpr = useThree((s) => s.viewport.dpr)
  const lite = isLite(useApp((s) => s.resolved))
  const v = useMemo(() => {
    const uniforms = { uSunLocal: { value: new THREE.Vector3(1, 0, 0) }, uFlat: { value: 0 }, uPull: { value: 0 }, uTint: { value: new THREE.Vector4(1, 1, 1, 1) }, uCam: { value: cam }, uView: { value: new THREE.Vector2(1, 1) }, uBase: { value: null as THREE.Texture | null } }
    const root = new THREE.Group()
    const line = (color: string, width: number, order: number): Lines => {
      const m: Lines = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...uniforms, uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0 }, uWidth: { value: width }, uDash: { value: 1 } } }))
      m.renderOrder = order
      m.frustumCulled = false
      m.visible = false
      return m
    }
    const grid = line('#8fd8ec', 1, 0.45), track = line('#5eead4', 2, 0.5)
    root.add(grid, track)
    root.visible = false
    return { root, uniforms, grid, track, tiles: new Map<string, GroundTiles>(), body: '', asked: false }
  }, [])
  useEffect(() => () => {
    for (const [id, t] of v.tiles) { t.dispose(); groundOf(id).covered = groundOf(id).imagery = false }
    for (const m of [v.grid, v.track]) { m.geometry.dispose(); m.material.dispose() }
  }, [v])

  useFrame((_, dt) => {
    const s = useApp.getState(), id = rig.mode === 'geo' ? rig.geoBody : rig.target, { uniforms } = v
    const on = IDS.includes(id) && world.mode !== 'compare' && !s.xray && s.phase === 'explore' && rig.mode !== 'sky'
    if (v.body && v.body !== id) { groundOf(v.body).covered = groundOf(v.body).imagery = false; const t = v.tiles.get(v.body); if (t) t.group.visible = false }
    v.body = IDS.includes(id) ? id : ''
    if (!v.body) { v.root.visible = false; return }
    const e = world.get(id), g = groundOf(id)
    v.root.visible = on && e.visible && e.px > 30
    if (!v.root.visible) { g.covered = g.imagery = false; g.lamp = 0; return }
    let tiles = v.tiles.get(id)
    const src = SURFACES[id]!
    if (!tiles && src.url) {
      tiles = new GroundTiles(uniforms, lite ? 80 : 160, { url: src.url, maxZ: src.maxZ }, src.hue ? { HUE: '' } : {})
      v.tiles.set(id, tiles)
      v.root.add(tiles.group)
    }
    if (tiles) tiles.group.visible = true
    world.relative(e.pos, v.root.position)
    v.root.quaternion.copy(e.quat)
    v.root.scale.setScalar(e.radius)
    v.root.updateMatrixWorld(true)
    const alt = altitudeOver(id), view = groundView(alt, id), k = Math.min(1, dt * 6)
    // Un lugar elegido se ve iluminado aunque sea de noche y tan grande que haya que mirarlo de lejos.
    g.lamp += ((s.place?.body === id && rig.mode === 'geo' ? 1 : 0) - g.lamp) * Math.min(1, dt * 1.6)
    if (g.lamp > 0.995) g.lamp = 1
    else if (g.lamp < 0.005) g.lamp = 0
    view.tiles = Math.max(view.tiles, g.lamp)
    view.flat = Math.max(view.flat, g.lamp)
    cameraOver(id, cam)
    inv.copy(v.root.matrixWorld).invert()
    uniforms.uSunLocal.value.copy(e.sunDir).transformDirection(inv)
    uniforms.uFlat.value = view.flat
    uniforms.uTint.value.set(...src.tint)
    uniforms.uPull.value = Math.min(0.03, alt * 0.4) * e.radius
    uniforms.uView.value.set(rig.width, rig.height)

    if (src.hue) uniforms.uBase.value = adaptive(id).uniform.value
    const clear = !isHidden(id, s)
    const focal = (rig.height * Math.min(1.6, dpr)) / (2 * Math.tan((rig.camera.fov * Math.PI) / 360))
    const to = s.place && rig.flying && s.place.body === id ? s.place : null
    const goal = to ? Math.max(src.minKm / src.km, altitudeFor(to.span, rig.camera.aspect, src.km)) : 0
    const z = to ? Math.min(src.maxZ, Math.round(Math.log2((Math.PI * focal) / (TILE_PX * goal * 1.4)))) : 0
    tiles?.update({
      cam: [cam.x, cam.y, cam.z], focal, coarse: lite ? 2 : 1.4, limit: 90,
      sees: (x, y, zz, r) => rig.frustum.intersectsSphere(ball.set(ball.center.set(x, y, zz).applyMatrix4(v.root.matrixWorld), r * e.radius)),
    }, clear ? view.tiles : 0, clock.elapsed, dt, rig.flying, to && goal < 0.4 && rig.mode === 'geo' ? { lon: to.lon, lat: to.lat, z } : null)
    // En los huecos del mosaico se ve el mapa de debajo.
    g.covered = !!tiles?.covered && !src.gaps
    g.imagery = !!tiles?.shown
    g.bytes = tiles?.bytes ?? 0
    if (tiles && tiles.failures > 6) g.failed = true
    else if (!tiles?.failures) g.failed = false

    const fade = (m: Lines, want: number): void => {
      const u = m.material.uniforms.uOpacity!
      u.value += (want - u.value) * k
      m.visible = u.value > 0.01
    }
    if (s.worldView.grid && !v.grid.geometry.index) v.grid.geometry = gridGeometry(false)
    fade(v.grid, s.worldView.grid && clear ? 0.55 * THREE.MathUtils.smoothstep(e.px, 120, 380) * THREE.MathUtils.smoothstep(alt, 0.02, 0.08) : 0)
    if (id === 'mars' && alt < 0.5 && !v.asked) {
      v.asked = true
      fetchWithRetry(`${import.meta.env.BASE_URL}data/tracks.json`).then(async (r) => JSON.parse(await r.text()) as Record<string, { pts: number[] }>)
        .then((t) => { v.track.geometry = lineGeometry(Object.values(t).map((x) => ({ pts: x.pts, k: 1, dashed: false }))) }).catch(() => undefined)
    }
    fade(v.track, id === 'mars' && s.worldView.sites && v.track.geometry.index ? 1 - THREE.MathUtils.smoothstep(alt, 0.12, 0.3) : 0)
  })
  return <primitive object={v.root} />
}
