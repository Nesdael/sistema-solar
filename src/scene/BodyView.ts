/** Representación 3D de un planeta, planeta enano o satélite con mapa de textura. */
import * as THREE from 'three'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { altitudeOver, groundOf } from '@/engine/ground'
import { canVisit, groundView, shapeOf, type GroundView } from '@/engine/surfaces'
import { cyclonesAt, localDirection, MAX_CYCLONES } from '@/engine/cyclones'
import type { QualityConfig } from '@/engine/quality'
import { RELIEF, reliefNow, type Relief } from '@/engine/relief'
import { monthMap, seasonAt } from '@/engine/seasons'
import { adaptive, shared, type AdaptiveTexture } from '@/engine/textures'
import { toScene } from '@/engine/scale'
import { world, type BodyState } from '@/engine/world'
import { useApp } from '@/store/useApp'
import { cutUniforms, updateCut } from './cut'
import { defer } from './Warmup'
import { bodySegments, rockGeometry, sphereLod } from './geometry'
import { BODY_VERT } from './shaders/common'
import { AIR_FRAG, AURORA_FRAG, AURORA_TOP } from './shaders/earth'
import { giantAurora } from './shaders/giants'
import { ATMO_FRAG, ATMO_VERT, CLOUDS_FRAG, EXO_FRAG, NARROW_RING_FRAG, PLANET_FRAG, RING_FRAG, RING_VERT, VENUS_HAZE_FRAG } from './shaders/planet'
import { RING_ROCK_FRAG, RING_ROCK_VERT } from './shaders/space'

interface Atmo { beta: [number, number, number]; mie: number; top: number; h: number; gain: number }
/** Colores de dispersión ajustados a imágenes reales; el grosor está exagerado. */
const ATMO: Record<string, Atmo> = {
  venus: { beta: [6.2, 5.2, 3.2], mie: 2.6, top: 1.045, h: 0.01, gain: 0.7 },
  mars: { beta: [2.6, 1.7, 1.15], mie: 0.9, top: 1.04, h: 0.009, gain: 0.75 },
  jupiter: { beta: [2.4, 2.2, 2.1], mie: 0.6, top: 1.022, h: 0.006, gain: 0.8 },
  saturn: { beta: [2.8, 2.4, 1.7], mie: 0.6, top: 1.022, h: 0.006, gain: 0.8 },
  uranus: { beta: [1.8, 4.6, 5.2], mie: 0.7, top: 1.035, h: 0.009, gain: 0.9 },
  neptune: { beta: [1.6, 3.9, 6], mie: 0.7, top: 1.035, h: 0.009, gain: 0.9 },
  titan: { beta: [6.4, 4.2, 1.9], mie: 2.2, top: 1.09, h: 0.022, gain: 1 },
  pluto: { beta: [0.5, 0.9, 1.7], mie: 0.15, top: 1.06, h: 0.014, gain: 0.45 },
  triton: { beta: [0.3, 0.45, 0.7], mie: 0.05, top: 1.03, h: 0.008, gain: 1 },
}
/** Achatamiento: factores ecuatorial y polar respecto al radio medio. */

/** Anillos estrechos: [radio km, anchura km, opacidad]. Fuente: NSSDCA. */
const NARROW: Record<string, { color: [number, number, number]; rings: [number, number, number][] }> = {
  uranus: { color: [0.2, 0.22, 0.23], rings: [[41837, 60, 0.3], [42234, 60, 0.3], [42570, 60, 0.3], [44718, 90, 0.42], [45661, 90, 0.42], [47175, 60, 0.28], [47627, 60, 0.36], [48300, 70, 0.42], [51149, 160, 0.75]] },
  neptune: { color: [0.2, 0.22, 0.26], rings: [[41900, 900, 0.05], [53200, 130, 0.2], [57200, 1500, 0.03], [62932, 130, 0.26]] },
  jupiter: { color: [0.42, 0.33, 0.25], rings: [[126000, 2600, 0.05]] },
}
/** Bordes del mapa radial de los anillos de Saturno, en radios medios. */
export const SATURN_RING: [number, number] = [1.1757, 2.4067]

/** Aire de la Tierra: altura de escala, unas cinco veces la real (8,5 km) para que el borde se distinga, y límite superior. */
const AIR = { h: 0.0064, top: 1.046, gain: 0.95 }

/** Luz cenicienta: cientos de veces la real, para que se aprecie junto a la cara iluminada. */
const EARTHSHINE = 0.13

/** Auroras de Júpiter, en torno a un eje magnético inclinado unos 10°, y de Saturno, casi alineado. */
const AURORAS: Record<string, Parameters<typeof giantAurora>[0]> = {
  jupiter: { pole: [-0.1736, 0.9848, 0], oval: 14, width: 0.75, top: 1.03, low: [0.42, 0.62, 1], high: [0.62, 0.3, 1] },
  saturn: { pole: [0, 1, 0], oval: 15, width: 0.9, top: 1.03, low: [1, 0.42, 0.62], high: [0.55, 0.3, 1] },
}

const GAS = new Set(['jupiter', 'saturn', 'uranus', 'neptune', 'titan'])
/** Relieve deducido del brillo, para los mundos sin mapa de elevación. */
const BUMP: Record<string, number> = { ceres: 1.1, pluto: 1, callisto: 1.4, ganymede: 0.9, europa: 0.7, io: 0.8, rhea: 1.4, charon: 1 }

const inv = new THREE.Matrix4()
const v = new THREE.Vector3()
const bounds = new THREE.Sphere()

export class BodyView {
  readonly root = new THREE.Group()
  private readonly body = new THREE.Group()
  private readonly surface: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>
  private readonly map: AdaptiveTexture
  private readonly extraMaps: AdaptiveTexture[] = []
  private readonly mats: THREE.ShaderMaterial[] = []
  private readonly shells: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] = []
  private readonly state: BodyState
  private readonly cam = { value: new THREE.Vector3() }
  private readonly sunLocal = { value: new THREE.Vector3(1, 0, 0) }
  private readonly sun: { value: THREE.Vector3 }
  private readonly occ = { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }
  private readonly pen = { value: [0, 0, 0, 0] }
  private readonly occN = { value: 0 }
  private readonly time = { value: 0 }
  private readonly detail = { value: 0 }
  private readonly cloudShift = { value: 0 }
  private readonly cut = cutUniforms()
  /** Mapas estacionales de la Tierra: los dos que se ven y su mezcla. */
  private readonly season = { a: { value: adaptive(monthMap(0)).uniform.value }, b: { value: adaptive(monthMap(0)).uniform.value }, t: { value: 0 }, shown: [] as AdaptiveTexture[] }
  private readonly storms = { value: Array.from({ length: MAX_CYCLONES }, () => new THREE.Vector4(0, 1, 0, 0.1)) }
  private readonly stormK = { value: Array.from({ length: MAX_CYCLONES }, () => 0) }
  private readonly flash = { value: 1 }
  /** Lo que se retira al acercarse al suelo. */
  private near: GroundView | null = null
  private readonly cloudK = { value: 1 }
  private readonly flat = { value: 0 }
  private readonly air = { value: 1 }
  private readonly auroraK = { value: 0.9 }
  private rocks: THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null
  private ringNear = { value: 0 }
  /** Cámara en radios medios: el plano de los anillos no se achata. */
  private readonly ringCam = { value: new THREE.Vector3() }
  private radar = { value: 0 }
  /** Titán: de 0, con bruma, a 1, sin ella. */
  private readonly clear = { value: 0 }
  private readonly bolts = { value: 0 }
  private readonly tilesK = { value: 0 }
  /** Luz de la Tierra sobre la noche lunar. */
  private readonly shine = { value: new THREE.Vector4(1, 0, 0, 0) }
  private exo: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null
  private readonly relief: Relief | null
  private readonly reliefMaps: [AdaptiveTexture, AdaptiveTexture] | null = null
  private readonly reliefK = { value: 0 }
  private readonly equator: number
  private readonly polar: number

  constructor(readonly id: string, private readonly q: QualityConfig) {
    this.state = world.get(id)
    this.sun = { value: this.state.sunDir }
    ;[this.equator, this.polar] = shapeOf(id)
    this.map = adaptive(id === 'venus' ? 'venus_atmosphere' : id)
    const defines: Record<string, string> = {}
    const uniforms: Record<string, THREE.IUniform> = {
      ...this.lighting(), uMap: this.map.uniform, uTexel: { value: 1 / 1024 }, uBump: { value: BUMP[id] ?? 1.1 },
      uAmbient: { value: 0.006 }, uGain: { value: GAS.has(id) || id === 'venus' ? 1.05 : id === 'earth' ? 1.32 : 1.3 },
    }
    if (id === 'earth') {
      defines.EARTH = ''
      const [night, spec, clouds] = ['earth_night', 'earth_specular', 'earth_clouds'].map((n) => this.extra(n)) as [AdaptiveTexture, AdaptiveTexture, AdaptiveTexture]
      Object.assign(uniforms, { uNight: night.uniform, uSpec: spec.uniform, uClouds: clouds.uniform, uCloudShift: this.cloudShift, uMonthA: this.season.a, uMonthB: this.season.b, uSeason: this.season.t, uStorm: this.storms, uStormK: this.stormK, uCloudK: this.cloudK, uFlat: this.flat })
    } else if (id === 'venus') {
      defines.VENUS = ''
      Object.assign(uniforms, { uSurface: { value: this.map.uniform.value }, uRadar: this.radar, uBolts: this.bolts, uTiles: this.tilesK, uFlat: this.flat })
    } else if (id === 'mars') defines.MARS = ''
    else if (GAS.has(id)) {
      defines.GAS = ''
      defines[id === 'neptune' ? 'STORMS' : id.toUpperCase()] = ''
      Object.assign(uniforms, { uFlat: this.flat, uBolts: this.bolts })
      if (id === 'titan') Object.assign(uniforms, { uSurface: { value: this.map.uniform.value }, uLakes: { value: adaptive('titan_lakes').uniform.value }, uClear: this.clear })
      if (id === 'saturn') {
        defines.RINGS = ''
        Object.assign(uniforms, { uRing: { value: shared.ring }, uRingR: { value: new THREE.Vector2(SATURN_RING[0] / this.equator, SATURN_RING[1] / this.equator) } })
      }
    } else {
      defines.ROCKY = ''
      if (id === 'iapetus') defines.DARK = ''
      uniforms.uFlat = this.flat
      if (id === 'moon') { defines.SHINE = ''; uniforms.uShine = this.shine }
    }
    this.relief = RELIEF[id] ?? null
    if (this.relief) {
      this.reliefMaps = [this.extra(`${id}_slopes`), this.extra(`${id}_height`)]
      defines.RELIEF = ''
      defines.RELIEF_STEPS = String(q.reliefSteps)
      Object.assign(uniforms, {
        uSlopes: this.reliefMaps[0].uniform, uHeight: this.reliefMaps[1].uniform, uReliefK: this.reliefK,
        uHeightR: { value: new THREE.Vector2(this.relief.low, this.relief.high) }, uSlopeMax: { value: this.relief.slope },
      })
    }

    this.surface = new THREE.Mesh(sphereLod(1), this.material({ vertexShader: BODY_VERT, fragmentShader: PLANET_FRAG, uniforms, defines }))
    this.body.add(this.surface)
    this.root.add(this.body)
    if (id === 'earth') this.earthShells()
    if (id === 'venus') this.shell(1.012, VENUS_HAZE_FRAG, { uMap: this.map.uniform, uOpacity: { value: 1 } }, 1)
    if (ATMO[id]) this.atmosphere(ATMO[id])
    if (AURORAS[id]) defer(this.shell(AURORAS[id].top, giantAurora(AURORAS[id]), { uOpacity: { value: id === 'jupiter' ? 0.85 : 0.5 } }, 3, THREE.AdditiveBlending)).material.defines = { LAYERS: String(Math.max(3, Math.round(q.atmosphereSteps * 0.5))) }
    if (id === 'mercury') this.exosphere()
    if (id === 'saturn') this.saturnRings()
    if (NARROW[id]) this.narrowRings(NARROW[id])
    this.root.traverse((o) => { o.frustumCulled = false })
  }

  private lighting(): Record<string, THREE.IUniform> {
    return { uSun: this.sun, uSunLocal: this.sunLocal, uCam: this.cam, uOcc: this.occ, uPen: this.pen, uOccN: this.occN, uTime: this.time, uDetail: this.detail, ...this.cut }
  }
  private extra(name: string): AdaptiveTexture {
    const t = adaptive(name)
    this.extraMaps.push(t)
    return t
  }
  private material(p: THREE.ShaderMaterialParameters): THREE.ShaderMaterial {
    const m = new THREE.ShaderMaterial(p)
    this.mats.push(m)
    return m
  }
  private shell(scale: number, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, order: number, blending: THREE.Blending = THREE.NormalBlending): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
    const m = new THREE.Mesh(sphereLod(1), this.material({ vertexShader: BODY_VERT, fragmentShader, uniforms: { ...this.lighting(), ...uniforms }, transparent: true, depthWrite: false, blending }))
    m.scale.setScalar(scale)
    m.renderOrder = order
    this.shells.push(m)
    this.body.add(m)
    return m
  }
  private earthShells(): void {
    this.shell(1.0055, CLOUDS_FRAG, { uMap: adaptive('earth_clouds').uniform, uShift: this.cloudShift, uSpec: adaptive('earth_specular').uniform, uFlash: this.flash, uStorm: this.storms, uStormK: this.stormK, uCloudK: this.cloudK }, 1)
    const aurora = this.shell(AURORA_TOP, AURORA_FRAG, { uOpacity: this.auroraK }, 3, THREE.AdditiveBlending)
    aurora.material.defines = { LAYERS: String(Math.max(4, Math.round(this.q.atmosphereSteps * 0.6))) }
    this.atmosphereShell(AIR.top, AIR_FRAG, { uTop: { value: AIR.top }, uH: { value: AIR.h }, uGain: { value: AIR.gain }, uAir: this.air })
  }
  private atmosphere(a: Atmo): void {
    this.atmosphereShell(a.top, ATMO_FRAG, { uBeta: { value: new THREE.Vector3(...a.beta) }, uMie: { value: a.mie }, uTop: { value: a.top }, uInner: { value: a.top }, uH: { value: a.h }, uGain: { value: a.gain }, uAir: this.air }, this.id === 'mars' ? { DUST: '' } : {})
  }
  private atmosphereShell(top: number, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, defines: Record<string, string> = {}): THREE.Mesh {
    const mat = this.material({
      vertexShader: ATMO_VERT, fragmentShader, defines: { STEPS: String(this.q.atmosphereSteps), ...defines }, transparent: true, depthWrite: false,
      // Premultiplicado: suma la luz dispersada y atenúa lo que hay detrás.
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
      uniforms: { ...this.lighting(), ...uniforms },
    })
    const m = new THREE.Mesh(sphereLod(1), mat)
    m.scale.setScalar(top)
    m.renderOrder = 2
    this.shells.push(m)
    this.body.add(m)
    return m
  }
  private exosphere(): void {
    const mat = this.material({ vertexShader: ATMO_VERT, fragmentShader: EXO_FRAG, uniforms: { ...this.lighting(), uGain: { value: 0 } }, transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide, blending: THREE.AdditiveBlending })
    this.exo = new THREE.Mesh(sphereLod(1), mat)
    this.exo.scale.setScalar(17)
    this.exo.renderOrder = 2
    this.exo.visible = false
    this.body.add(this.exo)
  }
  private flatRing(inner: number, outer: number, mat: THREE.ShaderMaterial): THREE.Mesh {
    const g = new THREE.RingGeometry(inner, outer, 256, 1)
    g.rotateX(-Math.PI / 2)
    const m = new THREE.Mesh(g, mat)
    // El plano ecuatorial no hereda el achatamiento polar.
    m.scale.set(1 / this.equator, 1 / this.polar, 1 / this.equator)
    m.renderOrder = 4
    this.body.add(m)
    return m
  }
  private saturnRings(): void {
    const [a, b] = SATURN_RING
    const common = { ...this.lighting(), uRing: { value: shared.ring }, uR: { value: new THREE.Vector2(a, b) }, uSquash: { value: new THREE.Vector3(this.equator, this.polar, this.equator) }, uNear: this.ringNear, uCam: this.ringCam }
    this.flatRing(a, b, this.material({ vertexShader: RING_VERT, fragmentShader: RING_FRAG, uniforms: common, transparent: true, side: THREE.DoubleSide, depthWrite: false }))
    // Fragmentos de hielo y roca, visibles al acercarse al plano de los anillos.
    const n = this.q.ringRocks
    const g = rockGeometry(5, n > 5000 ? 2 : 1, 0.36)
    const rnd = new Float32Array(n * 4).map(() => Math.random())
    g.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 4))
    const mat = this.material({ vertexShader: RING_ROCK_VERT, fragmentShader: RING_ROCK_FRAG, uniforms: { ...common, uCell: { value: 0.3 }, uRock: { value: 0.0017 }, uOpacity: { value: 0 } }, transparent: true })
    const im = new THREE.InstancedMesh(g, mat, n)
    im.scale.set(1 / this.equator, 1 / this.polar, 1 / this.equator)
    im.visible = false
    im.renderOrder = 5
    this.rocks = im
    this.body.add(im)
  }
  private narrowRings(cfg: { color: [number, number, number]; rings: [number, number, number][] }): void {
    const R = this.state.data.radiusKm
    const fill = (k: 0 | 1 | 2, s: number): number[] => Array.from({ length: 10 }, (_, i) => (cfg.rings[i]?.[k] ?? 0) * s)
    const radii = cfg.rings.map((r) => r[0] / R)
    this.flatRing(Math.min(...radii) - 0.08, Math.max(...radii) + 0.08, this.material({
      vertexShader: RING_VERT, fragmentShader: NARROW_RING_FRAG, transparent: true, side: THREE.DoubleSide, depthWrite: false,
      uniforms: { ...this.lighting(), uRad: { value: fill(0, 1 / R) }, uWid: { value: fill(1, 1 / R) }, uAl: { value: fill(2, 1) }, uN: { value: cfg.rings.length }, uColor: { value: new THREE.Vector3(...cfg.color) }, uPx: { value: 1 } },
    }))
  }

  update(dt: number): void {
    const s = this.state
    const span = this.id === 'saturn' ? 2.4 : this.id === 'uranus' ? 2.1 : this.exo?.visible ? 15 : 1
    world.relative(s.pos, this.root.position)
    // Los sombreadores deforman la malla: el descarte por encuadre se hace aquí, con anillos y atmósfera incluidos.
    bounds.set(this.root.position, s.radius * span * 1.15)
    const show = s.visible && s.px * span > 0.6 && rig.frustum.intersectsSphere(bounds) && rig.mode !== 'sky'
    this.root.visible = show
    if (!show) return
    this.root.quaternion.copy(s.quat)
    this.body.scale.set(s.radius * this.equator, s.radius * this.polar, s.radius * this.equator)
    this.root.updateMatrixWorld(true)

    this.time.value = clock.elapsed
    inv.copy(this.body.matrixWorld).invert()
    this.cam.value.copy(rig.camera.position).applyMatrix4(inv)
    this.sunLocal.value.copy(s.sunDir).transformDirection(inv)
    // Microdetalle procedural: aparece solo cuando el mapa ya no da más de sí.
    this.detail.value = THREE.MathUtils.smoothstep(s.px, rig.height * 0.7, rig.height * 3)
    this.occN.value = s.occluders.length
    s.occluders.forEach((o, i) => {
      this.occ.value[i]!.set(o.center.x, o.center.y, o.center.z, o.radius)
      this.pen.value[i] = o.penumbra
    })
    const app = useApp.getState()
    updateCut(this.cut, s, app.xray)

    // El relieve necesita una malla más fina para que se aprecie en el borde.
    const geo = sphereLod(bodySegments(s.px, this.q.segments * (this.relief && s.px > 420 ? 2 : 1)))
    if (this.surface.geometry !== geo) {
      this.surface.geometry = geo
      for (const m of this.shells) m.geometry = geo
    }
    for (const m of this.shells) m.visible = s.px > 7
    this.near = canVisit(this.id) ? groundView(altitudeOver(this.id), this.id) : null
    // Bajo las imágenes de satélite no se ve nada: se ahorra el sombreador.
    this.surface.visible = !(this.near && groundOf(this.id).covered)
    const px = s.px * Math.min(2, devicePixelRatio)
    this.map.request(px, this.q.maxTexture, clock.elapsed)
    const hidden = this.id === 'venus' && !app.venusRadar
    for (const t of this.extraMaps) if (s.px > 40 && !hidden) t.request(px, Math.min(4096, this.q.maxTexture), clock.elapsed)
    this.surface.material.uniforms.uTexel!.value = this.map.texelSize
    // De lejos se aclara la cara nocturna: los planetas situados entre la cámara y el Sol serían discos negros.
    // Junto a una nave posada queda una luz tenue: de noche no se vería el suelo.
    const guest = rig.target !== 'center' && world.get(rig.target).host === this.id
    this.surface.material.uniforms.uAmbient!.value = world.mode === 'compare' ? 0.006 : guest ? 0.14 : THREE.MathUtils.lerp(0.2, 0.006, THREE.MathUtils.smoothstep(s.px, 14, 50))

    if (this.id === 'earth') this.updateEarth(px, app.reducedMotion)
    if (this.near && this.id !== 'earth' && this.id !== 'venus') this.flat.value = groundOf(this.id).lamp
    if (this.id === 'jupiter') this.bolts.value = app.reducedMotion || app.xray ? 0 : 1
    if (GAS.has(this.id)) this.air.value = 1 - this.flat.value * 0.8
    if (this.id === 'titan') {
      const ground = adaptive('titan_surface'), lakes = adaptive('titan_lakes'), u = this.surface.material.uniforms
      if (app.titanClear || this.clear.value > 0.01) for (const t of [ground, lakes]) t.request(px, this.q.maxTexture, clock.elapsed)
      u.uSurface!.value = ground.uniform.value
      u.uLakes!.value = lakes.uniform.value
      this.clear.value += ((app.titanClear && ground.ready && !app.xray ? 1 : 0) - this.clear.value) * Math.min(1, dt * 2.5)
      this.air.value *= 1 - this.clear.value * 0.88
    }
    if (this.id === 'mars') {
      this.air.value = this.near!.air
      this.shells[0]!.visible &&= this.near!.air > 0
    }
    if (this.id === 'moon') {
      const e = toScene(s.rel), n = Math.hypot(...e)
      const x = -e[0] / n, y = -e[1] / n, z = -e[2] / n
      // Fracción de la Tierra iluminada vista desde la Luna: «Tierra llena» cuando hay luna nueva.
      const lit = (1 - (x * s.sunDir.x + y * s.sunDir.y + z * s.sunDir.z) * -1) / 2
      this.shine.value.set(x, y, z, world.mode === 'compare' ? 0 : EARTHSHINE * (1 - lit))
    }
    if (this.exo) {
      const u = this.exo.material.uniforms.uGain!
      u.value += ((app.exosphere && !app.xray && world.mode !== 'compare' ? 1 : 0) - u.value) * Math.min(1, dt * 3)
      this.exo.visible = u.value > 0.01
    }
    if (this.id === 'venus') {
      const { lamp } = groundOf('venus')
      this.tilesK.value = Math.max(this.near!.tiles, lamp)
      this.flat.value = Math.max(this.near!.flat, lamp)
      this.bolts.value = app.venusBolts && !app.reducedMotion && !app.xray ? 1 : 0
      const radarMap = adaptive('venus')
      if (app.venusRadar || this.radar.value > 0.01) radarMap.request(px, this.q.maxTexture, clock.elapsed)
      this.surface.material.uniforms.uSurface!.value = radarMap.uniform.value
      const want = app.venusRadar && radarMap.ready ? 1 : 0
      this.radar.value += (want - this.radar.value) * Math.min(1, dt * 2.5)
      this.shells[0]!.material.uniforms.uOpacity!.value = 1 - this.radar.value
      this.shells[1]!.visible = this.shells[1]!.visible && this.radar.value < 0.6
    }
    if (this.relief && this.reliefMaps) {
      // Sin relieve en el corte de rayos X, cuyas caras internas son lisas, ni bajo las nubes de Venus.
      const ready = this.reliefMaps.every((t) => t.ready) && this.cut.uCut.value === 0
      const want = ready ? this.relief.exaggeration * (this.id === 'venus' ? this.radar.value : 1) * (this.near?.relief ?? 1) * (1 - (this.near ? groundOf(this.id).lamp : 0)) : 0
      this.reliefK.value += (want - this.reliefK.value) * Math.min(1, dt * 3)
      if (this.reliefK.value < 0.001) this.reliefK.value = 0
      reliefNow[this.id] = this.reliefK.value
    }
    if (this.rocks) this.updateRocks()
  }

  private updateEarth(px: number, calm: boolean): void {
    const near = this.near!
    this.cloudK.value = near.clouds
    this.flat.value = near.flat
    this.air.value = near.air
    this.auroraK.value = 0.9 * near.air
    const [clouds, aurora, air] = this.shells
    clouds!.visible &&= near.clouds > 0
    aurora!.visible &&= near.air > 0
    air!.visible &&= near.air > 0
    this.surface.visible = !groundOf('earth').covered || near.clouds > 0
    this.cloudShift.value = (clock.elapsed * 0.00022) % 1
    // A más de unos días por segundo, tormentas y relámpagos solo serían parpadeos.
    const rate = clock.paused ? 0 : Math.abs(clock.rate)
    const calmRate = 1 - THREE.MathUtils.smoothstep(rate, 90000, 600000)
    this.flash.value = calm ? 0 : 1
    const active = cyclonesAt(clock.jd)
    this.storms.value.forEach((s, i) => {
      const c = active[i]
      this.stormK.value[i] = c ? c.power * calmRate : 0
      if (c) s.set(...localDirection(c.lon, c.lat), c.radius)
    })
    const { from, to, t } = seasonAt(clock.jd), now = clock.elapsed, s = this.season
    const pair = [adaptive(monthMap(from)), adaptive(monthMap(to))]
    if (rate > 90000) for (let m = 0; m < 12; m++) adaptive(monthMap(m)).request(px, 1024, now)
    // Mientras llegan los nuevos se mantienen los anteriores.
    for (const m of [...pair, ...s.shown]) m.request(px, rate > 90000 ? 1024 : Math.min(2048, this.q.maxTexture), now)
    if (pair.every((m) => m.ready)) { s.shown = pair; s.t.value = t }
    if (s.shown.length) { s.a.value = s.shown[0]!.uniform.value; s.b.value = s.shown[1]!.uniform.value }
  }

  private updateRocks(): void {
    const c = this.cam.value
    v.set(c.x * this.equator, c.y * this.polar, c.z * this.equator)
    this.ringCam.value.copy(v)
    const r = Math.hypot(v.x, v.z)
    const over = r > SATURN_RING[0] - 0.1 && r < SATURN_RING[1] + 0.1
    const near = over ? 1 - THREE.MathUtils.smoothstep(Math.abs(v.y), 0.02, 0.16) : 0
    this.ringNear.value = near
    this.rocks!.visible = near > 0.01
    const u = this.rocks!.material.uniforms
    u.uOpacity!.value = near
  }

  dispose(): void {
    for (const m of this.mats) m.dispose()
    this.root.traverse((o) => {
      if (o instanceof THREE.Mesh && (o.geometry instanceof THREE.RingGeometry || o instanceof THREE.InstancedMesh)) o.geometry.dispose()
    })
  }
}
