import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { AU_KM } from '@/astronomy/constants'
import { levelAt, PC_KM, type Level } from '@/astronomy/cosmos'
import { rig } from '@/engine/camera'
import { deep } from '@/engine/deep'
import { loadAtlas } from '@/engine/geo'
import { groundBytes, groundOf } from '@/engine/ground'
import { clock } from '@/engine/clock'
import { tickMission } from '@/engine/missionPlayer'
import { metrics, type SceneProbe } from '@/engine/metrics'
import { AutoQuality, detectQuality, DynamicResolution, LEVELS, pixelRatio, type QualityConfig } from '@/engine/quality'
import { KM_TO_REAL } from '@/engine/scale'
import { isHidden, surfaceOf } from '@/engine/surfaces'
import { adaptive, releaseUnused, textureBytes, TIERS } from '@/engine/textures'
import { world } from '@/engine/world'
import { loadFeatures } from '@/engine/worlds'
import { t } from '@/i18n'
import { useApp } from '@/store/useApp'
import { stepCut } from './cut'
import { bodySegments } from './geometry'

/** Distancia física aproximada de la cámara a la superficie del objetivo. */
function cameraKm(): number | null {
  if (world.mode === 'compare') return null
  if (rig.mode === 'deep') return deep.pc * PC_KM
  const id = rig.target === 'center' ? 'sun' : rig.target
  const s = world.get(id)
  if (world.mode === 'real') return Math.max(0, s.camDist - s.radius) / KM_TO_REAL
  // Modo visual: cerca, en radios del cuerpo; en la vista general, invirtiendo la compresión.
  if (rig.target === 'center') return ((s.camDist / 60) ** (1 / 0.55)) * AU_KM
  return Math.max(0, s.camDist / s.radius - 1) * s.data.radiusKm
}

/** Datos de la escena para el diagnóstico. Recorre todos los objetos: solo se llama con el panel abierto. */
function probe(gl: THREE.WebGLRenderer, scene: THREE.Scene, q: QualityConfig): SceneProbe {
  let active = 0, objects = 0, buffers = 0
  const seen = new Set<THREE.BufferGeometry>()
  const visit = (o: THREE.Object3D, shown: boolean): void => {
    shown &&= o.visible
    if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
      objects++
      if (shown) active++
      const g = o.geometry as THREE.BufferGeometry
      if (!seen.has(g)) {
        seen.add(g)
        for (const a of Object.values(g.attributes)) buffers += a.array.byteLength
        buffers += g.index?.array.byteLength ?? 0
      }
    }
    for (const c of o.children) visit(c, shown)
  }
  visit(scene, true)
  const { width, height } = gl.domElement
  // Dos búferes de color de 8 bytes, profundidad de 4, copias por muestra y la cadena del resplandor.
  const target = width * height * (8 + 8 + 4 + q.msaa * 12 + (q.bloom ? 5.4 : 0) + (q.dof ? 16 : 0))
  const s = world.get(rig.target === 'center' ? 'sun' : rig.target)
  const heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
  const map = s.data.id in TIERS ? adaptive(s.data.id === 'venus' && !useApp.getState().venusRadar ? 'venus_atmosphere' : s.data.id) : null
  return {
    width, height, dpr: gl.getPixelRatio(), geometries: gl.info.memory.geometries, textures: gl.info.memory.textures, programs: gl.info.programs?.length ?? 0,
    active, objects, gpuBytes: textureBytes() + groundBytes() + buffers + target, heap: heap?.usedJSHeapSize ?? null,
    detail: { id: s.data.id, map: map?.ready ? Math.round(1 / map.texelSize) : null, segments: s.data.id === 'sun' ? Math.min(128, q.segments) : bodySegments(s.px, q.segments) },
  }
}

/** Nivel de escala en el que está la cámara. Cerca de la Tierra manda su altura; en el resto, lo lejos que está del Sol. */
function currentLevel(pc: number): Level {
  const km = pc * PC_KM, { region } = useApp.getState()
  if (region === 'kuiper' || region === 'heliosphere' || region === 'oort') return region
  if (rig.mode === 'geo') return rig.geoBody !== 'earth' ? levelAt(Math.hypot(...deep.cam)) : km < 120 ? 'surface' : 'orbit'
  if (rig.mode !== 'deep' && ['earth', 'moon', 'iss'].includes(rig.target)) { if (km < 20000) return 'orbit'; if (km < 1.6e6) return 'moon' }
  // Cerca de una estrella ajena se sigue en su vecindario, y cerca de una galaxia, en su grupo.
  return levelAt(deep.target ? Math.max(2, deep.pc, Math.hypot(...deep.target.pos) * 0.3) : Math.max(deep.pc, Math.hypot(...deep.cam)))
}

/** Orden por fotograma: reloj → universo → cámara → (objetos) → composición. */
export function Engine({ q }: { q: QualityConfig }) {
  const { size, set } = useThree()
  const setDpr = useThree((s) => s.setDpr)
  const dyn = useMemo(() => new DynamicResolution(), [q])
  const ui = useRef(0)
  const sweep = useRef(0)
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const canvas = gl.domElement
  const automatic = useApp((s) => s.quality === 'auto')
  const auto = useMemo(() => (automatic ? new AutoQuality(detectQuality()) : null), [automatic])
  const [lost, setLost] = useState(false)

  // Las texturas ya no están en RAM: si la GPU pierde el contexto hay que volver a cargar.
  useEffect(() => {
    const f = (): void => setLost(true)
    canvas.addEventListener('webglcontextlost', f)
    return () => canvas.removeEventListener('webglcontextlost', f)
  }, [canvas])
  if (lost) throw new Error('WebGL context lost')

  useEffect(() => { set({ camera: rig.camera }) }, [set])
  useEffect(() => { rig.resize(size.width, size.height) }, [size])
  useEffect(() => {
    const apply = (): void => setDpr((metrics.dpr = pixelRatio(q) * dyn.scale))
    metrics.scale = 1
    metrics.reset()
    apply()
    // El zoom del navegador y el cambio de monitor alteran la densidad de la pantalla.
    addEventListener('resize', apply)
    return () => removeEventListener('resize', apply)
  }, [q, dyn, setDpr])
  useEffect(() => {
    // Cada fotograma tiene muchos pases: el recuento se reinicia a mano para sumarlos todos.
    gl.info.autoReset = false
    metrics.attach(gl.getContext() as WebGL2RenderingContext)
    metrics.probe = () => probe(gl, scene, q)
    return () => { metrics.probe = null }
  }, [gl, scene, q])

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.1)
    const s = useApp.getState()
    gl.info.reset()
    metrics.begin(raw, s.diagnostics || automatic || dyn.scale < 1)
    tickMission(dt)
    clock.tick(dt)
    const changed = world.compareIds !== s.compareIds
    world.compareIds = s.compareIds
    world.crafts = s.drawer === 'missions'
    world.update(dt)
    if (changed) rig.refitCompare()
    // Bajo las nubes de Venus y de Titán no se ve el suelo: solo se baja sin atmósfera.
    rig.canLand = !s.xray && !s.tour && world.mode !== 'compare' && !rig.hold && !isHidden(rig.target, s)
    rig.update(dt)
    // Los vectores relativos dependen del origen recién actualizado.
    stepCut(s.xray, dt)

    metrics.simulated()

    const scale = q.adaptive && !metrics.frozen ? dyn.sample(raw, metrics.gpu) : null
    if (scale !== null) setDpr((metrics.dpr = pixelRatio(q) * (metrics.scale = scale)))
    // Los vuelos se miden igual, pero el nivel solo cambia con la cámara quieta.
    if (auto && !metrics.frozen && dyn.fps !== null && s.phase === 'explore' && !rig.flying && !s.tour) {
      const next = auto.sample(s.resolved, dyn.fps, dyn.scale, metrics.gpu, clock.elapsed)
      if (next) {
        s.notify(t(LEVELS.indexOf(next) < LEVELS.indexOf(s.resolved) ? 'autoLower' : 'autoHigher'))
        useApp.setState({ resolved: next })
      }
    }
    if ((sweep.current += dt) > 2) { sweep.current = 0; releaseUnused(clock.elapsed) }

    ui.current += dt
    if (ui.current < 0.12) return
    ui.current = 0
    const patch: Partial<typeof s> = { jd: clock.jd, live: clock.live, limited: world.limited, camDistKm: cameraKm() }
    if (s.travel) patch.travel = { ...s.travel, progress: rig.travelProgress }
    if (s.light) {
      const seconds = Math.min(s.light.total, (clock.elapsed - s.light.startedAt) * s.light.speed)
      if (seconds !== s.light.seconds) patch.light = { ...s.light, seconds }
    }
    const at = world.get(rig.target === 'center' ? 'sun' : rig.target)
    // Hasta el centro de lo que se mira, no hasta su superficie: ahí se mide la regla de la imagen.
    patch.camPc = rig.mode === 'geo' ? (rig.geo.alt * surfaceOf(rig.geoBody).km) / PC_KM : rig.mode === 'deep' ? deep.pc : ((patch.camDistKm ?? 0) + (rig.target === 'center' ? 0 : at.data.radiusKm)) / PC_KM
    patch.level = currentLevel(patch.camPc)
    // Lejos de lo que se visitaba, su ficha ya no viene a cuento.
    if (s.deep && !rig.flying && (rig.mode !== 'deep' || deep.pc > Math.max(40, deep.target?.fit ? deep.target.fit * 8 : (deep.target?.radius ?? 0) * 60))) patch.deep = null
    if (rig.mode === 'geo') {
      const body = rig.geoBody, g = groundOf(body)
      patch.geo = { body, lon: rig.geo.lon, lat: rig.geo.lat, km: rig.geo.alt * surfaceOf(body).km, imagery: g.imagery, failed: g.failed }
      if (body !== 'earth') loadFeatures().catch(() => undefined)
      else if (s.geoView.cities) loadAtlas().catch(() => undefined)
    } else if (s.geo) patch.geo = null
    // Al irse de su mundo, el lugar elegido deja de tener sentido.
    if (s.place && !rig.flying && (rig.target !== (s.place.body ?? 'earth') || rig.cur.dist > rig.targetRadius() * 6)) patch.place = null
    if (s.selected && !world.get(s.selected).exists) { patch.selected = patch.mission = null; rig.flyTo('center') }
    useApp.setState(patch)
  }, -100)
  useFrame(() => metrics.end(gl.info.render.calls, gl.info.render.triangles), 2)
  return null
}
