/**
 * Cámara: órbita con inercia, vuelos cinematográficos (GSAP), primera persona y
 * plano de bienvenida. Trabaja relativa al origen flotante del mundo.
 */
import gsap from 'gsap'
import * as THREE from 'three'
import { activity, COMET_MODELS } from '@/astronomy/comets'
import type { Vec3 } from '@/astronomy/constants'
import { localDirection } from './cyclones'
import { clearestYaw, fitOverview, ringDrop, type Fit } from './framing'
import { arcBetween, lonLat, wrapLon } from './geo'
import type { Box } from './labelLayout'
import { REAL_AU, visualDistance } from './scale'
import { deep, deepFrame, FAR_PC, focusAt, LEAVE_PC, pcOf, sceneDist, setDeep, SOLAR_PC, type DeepTarget } from './deep'
import { optics } from './optics'
import { autoLand, surfaceOf } from './surfaces'
import { isMinorCraft, world } from './world'

/** `geo`: sobre un mundo, unida a su superficie y mirando hacia abajo. `sky`: de pie en Marte. `deep`: fuera del sistema solar. */
export type RigMode = 'intro' | 'orbit' | 'flight' | 'free' | 'geo' | 'sky' | 'deep'
interface Spherical { yaw: number; pitch: number; dist: number }
interface Flight {
  s: number
  fromDir: THREE.Vector3
  fromDist: number
  /** Lo que se desvía la vista del destino al salir; se calcula en el primer fotograma. */
  off: THREE.Quaternion | null
  to: Spherical
  travel: boolean
  /** Tramo del viaje que cubre este vuelo, de 0 a 1. */
  part: readonly [number, number]
  tween: gsap.core.Tween | null
  done?: () => void
}
/** Punto sobre un mundo en grados y altura en radios de ese mundo. */
export interface GeoSpot { lon: number; lat: number; alt: number }
interface GeoFlight { s: number; from: GeoSpot; to: GeoSpot; peak: number; tween: gsap.core.Tween | null; done?: () => void }
interface DeepFlight { s: number; pc: [from: number, to: number]; peak: number; from: DeepTarget | null; to: DeepTarget | null; yaw: [number, number]; pitch: [number, number]; travel: boolean; part: readonly [number, number]; tween: gsap.core.Tween | null; done?: () => void }
export type Face = 'near' | 'far'
interface FlyOptions { travel?: boolean; part?: readonly [number, number]; duration?: number; zoom?: number; phase?: number; /** Desde la Tierra o desde el lado contrario, siguiendo su movimiento. */ face?: Face; /** Dirección de llegada en la escena y distancia en radios. */ from?: { dir: THREE.Vector3; dist: number }; done?: () => void }

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z)
const Y = V(0, 1, 0)
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const dirOf = (yaw: number, pitch: number, out: THREE.Vector3): THREE.Vector3 =>
  out.set(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), -Math.cos(pitch) * Math.sin(yaw))
export const anglesOf = (d: THREE.Vector3): { yaw: number; pitch: number } => ({ yaw: Math.atan2(-d.z, d.x), pitch: Math.asin(THREE.MathUtils.clamp(d.y, -1, 1)) })

export const MOVE_KEYS = { forward: false, back: false, left: false, right: false, up: false, down: false, fast: false, slow: false }
/** Lo mismo desde un mando, con recorrido: ejes de −1 a 1 y gatillos de 0 a 1. */
export const PAD = { x: 0, y: 0, z: 0, roll: 0, fast: 0, slow: 0 }
export const CENTER = 'center'
const WHOLE = [0, 1] as const
/** Afelio de Neptuno, en UA: la vista general abarca hasta aquí. */
const EDGE_AU = 30.4
/** Alturas a las que la cámara se une al suelo al acercarse y se separa al alejarse. */
const GEO_IN = 0.8
export const GEO_OUT = 0.9
/** Altura mínima, en radios del mundo. */
const lowest = (id: string): number => surfaceOf(id).minKm / surfaceOf(id).km
const MAX_LAT = 89
/** Altura sobre los anillos, en radianes, a la que empieza y termina el paso, y lo que dura en segundos. */
const CROSS = 0.2, CROSS_S = 24
/** Un cometa activo se mira de lejos, para que quepa la cabellera; dormido, de cerca: solo queda el núcleo. */
const cometFocus = (id: string, au: number): number => 5.5 + 20.5 * THREE.MathUtils.smoothstep(COMET_MODELS[id] ? activity(id, au) : 0, 0, 0.05)
/** El mismo rumbo por el lado corto: nunca más de media vuelta. */
export const nearTurn = (from: number, to: number): number => from + Math.atan2(Math.sin(to - from), Math.cos(to - from))
const FOCUS_K = { star: 4.4, planet: 3.7, dwarf: 3.7, tno: 3.7, moon: 3.9, asteroid: 4.2, comet: 26, interstellar: 26, probe: 5, station: 5 } as const

class CameraRig {
  camera = new THREE.PerspectiveCamera(45, 1, 0.05, 6000)
  mode: RigMode = 'intro'
  private readonly level = new THREE.Quaternion()
  private readonly turnTo = new THREE.Quaternion()
  private aim = 'earth'
  /** Cuerpo de referencia de la cámara. Al cambiarlo, vuelve a seguirse. */
  get target(): string { return this.aim }
  set target(id: string) { this.aim = id; this.loose = null }
  /** Punto en el que la cámara se quedó al soltar el cuerpo: gira en torno a él, pero ya no acompaña al cuerpo. */
  loose: Vec3 | null = null
  private looseSoon = false
  cur: Spherical = { yaw: 0, pitch: 0.4, dist: 300 }
  goal: Spherical = { yaw: 0, pitch: 0.4, dist: 300 }
  pan = V()
  panGoal = V()
  /** Intensidad del efecto de viaje (0–1). */
  warp = 0
  /** Desplazamiento de la vista para dejar sitio al panel (fracción de pantalla). */
  shift = { x: 0, y: 0, gx: 0, gy: 0 }
  width = 1
  height = 1
  reduced = false
  /** La vista general sigue ajustándose a la pantalla hasta que el usuario mueve la cámara. */
  private framed = false
  private panels: readonly Box[] = []
  private fitKey = ''
  private fit: Fit = { dist: 800, pitch: 0.42, cx: 0, cy: 0 }
  /** Giro automático lento, usado por el recorrido guiado. */
  drift = 0
  /** Movimiento cinematográfico: giro, subida y acercamiento por segundo. */
  glide: { yaw: number; pitch: number; zoom: number } | null = null
  /** Distancia a la superficie más próxima: define plano cercano y velocidad libre. */
  clearance = 1
  /** Como `clearance`, pero admite acercarse mucho más a los fragmentos de los anillos. */
  private nearest = 1
  /** Volumen visible del fotograma, para no dibujar lo que queda fuera. */
  readonly frustum = new THREE.Frustum()
  /** Impide bajar al suelo mientras se miran géiseres o anillos. */
  hold = false
  /** Paso a través de los anillos en marcha. */
  private sweep: { t: number; at: (h: number, out: THREE.Vector3) => THREE.Vector3 } | null = null
  /** Permite pasar a la vista del suelo: se niega en rayos X, en el recorrido y en el comparador. */
  canLand = true
  /** Mundo al que está unida la vista del suelo. */
  geoBody = 'earth'
  /** Mantiene la cámara del lado de la Tierra, o del contrario, hasta que el usuario gira. */
  private face: Face | null = null
  geo: GeoSpot = { lon: 0, lat: 0, alt: 1 }
  private geoGoal: GeoSpot = { lon: 0, lat: 0, alt: 1 }
  private geoFlight: GeoFlight | null = null
  private geoFrom = new THREE.Quaternion()
  private geoBlend = 1
  private introTime = 0
  /** Fuera del sistema solar: distancia buscada en pársecs y vuelo en marcha. */
  private pcGoal = 1
  private deepFlight: DeepFlight | null = null
  get deepGoal(): number { return this.deepFlight?.pc[1] ?? this.pcGoal }
  /** Lugar lejano al que se va, o en el que se está. */
  get deepHeading(): DeepTarget | null { return this.deepFlight ? this.deepFlight.to : deep.target }
  /** El que se ve ahora: en un vuelo, el de salida o el de llegada. */
  get deepTarget(): DeepTarget | null { const f = this.deepFlight; return f ? (f.s > 0.5 ? f.to : f.from) : deep.target }
  /** Avisa de que la cámara ha soltado el cuerpo que seguía. */
  onLeave: (() => void) | null = null
  /** Con la nave o fuera de ella, quien decide la posición y la mirada en lugar de la cámara libre. */
  pilot: { step: (dt: number, clearance: number) => void; turn: (dx: number, dy: number) => void; pos: () => Vec3; put: (p: Vec3) => void; hit: () => void; eye: THREE.Quaternion; frame: () => string } | null = null
  private flight: Flight | null = null
  private freePos: Vec3 = [0, 0, 0]
  private freeVel = V()
  private freeYaw = 0
  private freePitch = 0
  private a = V()
  private b = V()
  private m = new THREE.Matrix4()
  private q = new THREE.Quaternion()
  private qf = new THREE.Quaternion()
  private e = new THREE.Euler(0, 0, 0, 'YXZ')

  targetPos(id = this.target): Vec3 {
    return id === CENTER ? [0, 0, 0] : world.get(id).pos
  }
  targetRadius(id = this.target): number {
    if (id !== CENTER) return world.get(id).radius
    return world.mode === 'compare' ? 1 : world.get('sun').radius
  }
  get aspectFit(): number {
    return Math.max(1, 1.15 / this.camera.aspect)
  }
  overviewDist(): number {
    if (world.mode === 'compare') {
      const t = Math.tan((45 * Math.PI) / 360)
      return Math.max((world.compareWidth / (2 * t * this.camera.aspect)) * 1.25, 14 * Math.min(1, world.compareMaxR) * this.aspectFit)
    }
    return this.overview().dist
  }
  /** Al añadir o quitar mundos, la fila entera vuelve a caber en pantalla. */
  refitCompare(): void {
    if (world.mode === 'compare' && this.target === CENTER) this.goal.dist = this.overviewDist()
  }
  /** Paneles que tapan la escena, en píxeles. Redondeados para no reaccionar a cambios mínimos. */
  setPanels(list: readonly Box[]): void {
    this.panels = list.map((p) => ({ x: Math.round(p.x / 6) * 6, y: Math.round(p.y / 6) * 6, w: Math.round(p.w / 6) * 6, h: Math.round(p.h / 6) * 6 }))
  }
  private get screen(): { w: number; h: number; fov: number; radius: number } {
    return { w: this.width, h: this.height, fov: 45, radius: world.mode === 'real' ? EDGE_AU * REAL_AU : visualDistance(EDGE_AU) }
  }
  /** Encuadre de la vista general; solo se recalcula si cambian la pantalla o los paneles. */
  private overview(): Fit {
    const key = `${world.mode}|${this.width}x${this.height}|${this.panels.map((p) => `${p.x},${p.y},${p.w},${p.h}`).join(';')}`
    if (key !== this.fitKey) {
      this.fitKey = key
      this.fit = fitOverview(this.screen, this.panels)
    }
    return this.fit
  }
  /** Giro con el que los planetas se tapan menos entre sí y con el Sol. */
  private overviewYaw(yaw: number): number {
    const pts = world.bodies.filter((b) => b.visible && (b.data.kind === 'planet' || b.data.kind === 'star')).map((b) => b.pos)
    return clearestYaw(pts, this.screen, this.overview(), yaw)
  }
  private get wide(): boolean { return this.target === CENTER && world.mode !== 'compare' && this.mode !== 'free' && this.mode !== 'intro' && !(this.mode === 'deep' && deep.pc > 0.1) }
  minDist(): number {
    if (this.target === CENTER) return world.mode === 'compare' ? 2 * Math.min(1, world.compareMaxR) : world.get('sun').radius * 1.35
    const s = world.get(this.target)
    return s.radius * (s.data.kind === 'star' ? 1.35 : 1.18 * s.reach)
  }
  maxDist(): number {
    return world.mode === 'real' ? 4e9 : world.mode === 'compare' ? 1500 : 1.5e5
  }
  focusDist(id: string): number {
    if (id === CENTER) return this.overviewDist()
    const s = world.get(id)
    // Sin coma ni cola no hay nada que encuadrar alrededor.
    if (id === 'oumuamua') return this.targetRadius(id) * 8
    const k = id === 'saturn' ? 6.4 : id === 'uranus' ? 5.2 : id === 'haumea' ? 7.4 : (s.data.kind === 'comet' || s.data.kind === 'interstellar' ? cometFocus(id, Math.hypot(...s.au)) : FOCUS_K[s.data.kind]) * s.reach
    return s.radius * k * this.aspectFit
  }

  /** Suelta el cuerpo sin mover la cámara. En pleno vuelo o a ras de suelo, al llegar o al despegar. */
  release(): void {
    if (this.mode === 'geo') { this.flyTo(this.geoBody, { duration: 1.6, done: () => this.release() }); return }
    if (this.mode === 'flight') { this.looseSoon = true; return }
    if (this.mode !== 'orbit' || this.target === CENTER || this.loose) return
    this.loose = [...this.targetPos()]
    this.framed = this.hold = false
    this.face = this.sweep = null
    this.drift = 0
    this.glide = null
  }
  /** Suelta el cuerpo que se sigue y pasa a girar en torno al Sol, sin que la imagen salte. */
  private rebase(): void {
    if (this.target === CENTER) return
    const p = this.loose ?? this.targetPos()
    this.pan.add(this.a.set(...p))
    this.target = CENTER
    this.panGoal.set(0, 0, 0)
    this.framed = this.hold = false
    this.face = null
    this.onLeave?.()
  }
  /** Vuela fuera del sistema solar: a un lugar o, con `null`, a mirar desde lejos el nuestro. */
  flyDeep(to: DeepTarget | null, pc: number, opts: { yaw?: number; pitch?: number; duration?: number; travel?: boolean; part?: readonly [number, number]; done?: () => void } = {}): void {
    if (world.mode === 'compare') return
    if (this.mode === 'geo') { this.flyTo(this.geoBody, { duration: 1.4, done: () => this.flyDeep(to, pc, opts) }); return }
    this.stopFlights()
    this.sweep = null
    if (this.mode !== 'deep') {
      if (this.mode !== 'orbit') {
        const p = this.camera.position, d = Math.max(1e-6, p.length())
        this.pan.set(0, 0, 0)
        this.cur = { ...anglesOf(p.clone().divideScalar(d)), dist: d }
        this.target = CENTER
        this.onLeave?.()
      } else this.rebase()
      deep.target = null
      deep.pc = pcOf(this.cur.dist, world.mode)
      deepFrame(deep.pc, this.level)
      this.mode = 'deep'
    }
    this.framed = false
    this.panGoal.set(0, 0, 0)
    const from = deep.target, a = focusAt(from, deep.pc), b = focusAt(to, pc), gap = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
    const peak = Math.max(deep.pc, pc, gap * 0.9), span = Math.log10(peak / deep.pc) + Math.log10(peak / pc)
    const f: DeepFlight = { s: 0, pc: [deep.pc, pc], peak, from, to, yaw: [this.cur.yaw, opts.yaw === undefined ? this.cur.yaw + 0.35 * Math.min(2, span) : nearTurn(this.cur.yaw, opts.yaw)], pitch: [this.cur.pitch, opts.pitch ?? THREE.MathUtils.clamp(this.cur.pitch, 0.18, 0.62)], travel: !!opts.travel && !this.reduced, part: opts.part ?? WHOLE, tween: null, done: opts.done }
    this.deepFlight = f
    f.tween = gsap.to(f, { s: 1, duration: this.reduced ? 0.01 : (opts.duration ?? THREE.MathUtils.clamp(2.2 + Math.min(span, 9) * 0.75 + Math.max(0, span - 9) * 0.15, 2.4, 11)), ease: 'sine.inOut', onComplete: () => {
      if (this.deepFlight !== f) return
      this.deepFlight = null
      deep.target = to
      this.pcGoal = deep.pc = pc
      this.goal.yaw = this.cur.yaw = f.yaw[1]
      this.goal.pitch = this.cur.pitch = f.pitch[1]
      f.done?.()
    } })
  }
  private updateDeep(dt: number): void {
    const f = this.deepFlight
    let focus: Vec3
    if (f) {
      const up = smooth(0, 0.62, f.s), down = smooth(0.38, 1, f.s), pc = Math.exp(Math.log(f.pc[0]) + Math.log(f.peak / f.pc[0]) * up + Math.log(f.pc[1] / f.peak) * down)
      // El traslado ocurre cuando todo se ve desde más lejos.
      const a = focusAt(f.from, pc), b = focusAt(f.to, pc), w = smooth(0.3, 0.72, f.s), k = smooth(0, 1, f.s)
      focus = [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w]
      this.pcGoal = deep.pc = pc
      this.cur.yaw = this.goal.yaw = f.yaw[0] + (f.yaw[1] - f.yaw[0]) * k
      this.cur.pitch = this.goal.pitch = f.pitch[0] + (f.pitch[1] - f.pitch[0]) * k
    } else {
      const k = 1 - Math.exp(-dt * 7)
      if (this.glide) {
        this.goal.yaw += this.glide.yaw * dt
        this.goal.pitch = THREE.MathUtils.clamp(this.goal.pitch + this.glide.pitch * dt, -1.2, 1.2)
        this.pcGoal *= Math.exp(-this.glide.zoom * dt)
      }
      this.pcGoal = THREE.MathUtils.clamp(this.pcGoal, deep.target ? deep.target.radius * (deep.target.close ?? 1.25) : LEAVE_PC * 0.5, FAR_PC)
      this.cur.yaw += (this.goal.yaw - this.cur.yaw) * k
      this.cur.pitch += (this.goal.pitch - this.cur.pitch) * k
      deep.pc *= Math.pow(this.pcGoal / deep.pc, k)
      focus = focusAt(deep.target, deep.pc)
    }
    this.pan.lerp(this.panGoal, 1 - Math.exp(-dt * 3))
    // Junto a otra estrella, la escala real no aporta nada y resta precisión.
    this.cur.dist = this.goal.dist = sceneDist(deep.pc, Math.hypot(...focus) > 0.5 ? 'visual' : world.mode)
    world.origin = [0, 0, 0]
    // El plano de referencia cambia con la escala: se sigue con calma para que el horizonte no gire de golpe.
    const frame = this.qf.copy(this.level.slerp(deepFrame(deep.pc, this.q), this.reduced ? 1 : 1 - Math.exp(-dt * 2.6)))
    dirOf(this.cur.yaw, this.cur.pitch, this.a).applyQuaternion(frame)
    setDeep(focus, deep.pc, this.a)
    this.camera.position.copy(this.a).multiplyScalar(this.cur.dist).add(this.pan)
    this.look(this.pan, this.camera.quaternion, this.b.set(0, 1, 0).applyQuaternion(frame))
    // De vuelta cerca del Sol, la cámara normal toma el relevo a la misma distancia.
    if (!f && !deep.target && this.pcGoal < LEAVE_PC * 0.93 && deep.pc < LEAVE_PC) this.mode = 'orbit'
  }

  /** Vuela a un cuerpo eligiendo un ángulo bien iluminado y con el mínimo rodeo. */
  flyTo(id: string, opts: FlyOptions = {}): void {
    if (this.mode === 'deep') {
      // Primero se vuelve junto al Sol; desde ahí el vuelo es el de siempre.
      const near = pcOf(Math.max(this.overviewDist() * 1.5, this.targetRadius(CENTER) * 6), world.mode)
      this.flyDeep(null, near, { travel: opts.travel, part: [0, 0.6], duration: this.reduced ? 0.01 : opts.travel ? 7 : THREE.MathUtils.clamp(1.2 + Math.log10(deep.pc / near) * 0.5, 1.2, 6.5), done: () => { this.mode = 'orbit'; this.goal.dist = this.cur.dist; const { hold } = this; this.flyTo(id, opts.travel ? { ...opts, part: [0.6, 1], duration: 5 } : opts); this.hold = hold } })
      return
    }
    this.hold = false
    this.sweep = null
    // Desde cerca del suelo, primero se gana altura en vertical.
    if (this.mode === 'geo' && this.geo.alt < 0.45 && !this.reduced) {
      this.geoFly({ ...this.geo, alt: 0.55 }, 0.5 + 0.12 * Math.log(0.55 / this.geo.alt), () => this.flyTo(id, opts))
      return
    }
    this.stopFlights()
    const tp = this.targetPos(id)
    const cam = this.camera.position
    const rel = V(cam.x + world.origin[0] - tp[0], cam.y + world.origin[1] - tp[1], cam.z + world.origin[2] - tp[2])
    const fromDist = Math.max(rel.length(), 1e-6)
    const fromDir = rel.clone().divideScalar(fromDist)
    const end = fromDir.clone()
    if (opts.from) end.copy(opts.from.dir).normalize()
    else if (world.get(id === CENTER ? 'sun' : id).host) {
      // Posada en el suelo: de lado, algo por encima y con el Sol a un costado.
      const s = world.get(id), up = V(0, 1, 0).applyQuaternion(s.quat)
      end.copy(s.sunDir).addScaledVector(up, -up.dot(s.sunDir))
      if (end.lengthSq() < 1e-4) end.set(1, 0, 0).applyQuaternion(s.quat)
      end.normalize().applyAxisAngle(up, 0.8).addScaledVector(up, 0.3).normalize()
    }
    else if (opts.face) this.faceDir(id, opts.face, end)
    else if (id === 'webb') end.set(0.45, -0.38, -0.85).applyQuaternion(world.get(id).quat).normalize() // Su espejo da siempre la espalda al Sol.
    else if (id === CENTER || id === 'sun') {
      end.y = 0
      if (end.lengthSq() < 1e-6) end.set(1, 0, 0)
      const { yaw } = anglesOf(end.normalize())
      if (id === CENTER && world.mode === 'compare') dirOf(-Math.PI / 2, 0.06, end)
      else if (id === CENTER) dirOf(this.overviewYaw(yaw), this.overview().pitch, end)
      else dirOf(yaw, 0.12, end)
    } else {
      const sun = world.get(id).sunDir
      const maxPhase = opts.phase ?? 0.95
      const ang = end.angleTo(sun)
      // Una fase pedida expresamente se respeta también cuando se llega desde el lado iluminado.
      if (ang > maxPhase || opts.phase !== undefined) {
        const axis = V().crossVectors(sun, end)
        if (axis.lengthSq() < 1e-8) axis.copy(Y)
        end.copy(sun).applyAxisAngle(axis.normalize(), maxPhase)
      } else if (ang < 0.45) end.applyAxisAngle(Y, 0.6)
      const an = anglesOf(end)
      const pitch = id === 'saturn' ? THREE.MathUtils.clamp(an.pitch, 0.2, 0.42) : THREE.MathUtils.clamp(an.pitch, -0.2, 0.32)
      dirOf(an.yaw, pitch, end)
      if (id === 'saturn') {
        // Muestra la cara iluminada de los anillos con una apertura favorable.
        const pole = V(0, 1, 0).applyQuaternion(world.get(id).quat)
        const side = pole.dot(sun) < 0 ? -1 : 1
        end.addScaledVector(pole, -pole.dot(end)).normalize().multiplyScalar(Math.cos(0.36)).addScaledVector(pole, side * Math.sin(0.36))
      }
      this.clearView(id, end, this.focusDist(id) * (opts.zoom ?? 1))
    }
    const to = { ...anglesOf(end.applyQuaternion(this.frameOf(id, this.q).invert())), dist: opts.from ? opts.from.dist * this.targetRadius(id) : Math.max(this.focusDist(id) * (opts.zoom ?? 1), this.targetRadius(id) * 1.4) }
    this.mode = 'flight'
    this.target = id
    this.framed = id === CENTER && !opts.from
    this.face = opts.face ?? null
    this.pan.set(0, 0, 0)
    this.panGoal.set(0, 0, 0)
    this.drift = 0
    const span = Math.abs(Math.log(fromDist / to.dist)), turn = Math.acos(THREE.MathUtils.clamp(-fromDir.dot(V(0, 0, -1).applyQuaternion(this.camera.quaternion)), -1, 1))
    const duration = this.reduced ? 0.01 : (opts.duration ?? (opts.travel ? 8.5 : THREE.MathUtils.clamp(1.9 + span * 0.35 + turn * 0.5, 2, 5)))
    const f: Flight = { s: 0, fromDir, fromDist, off: null, to, travel: !!opts.travel && !this.reduced, part: opts.part ?? WHOLE, done: opts.done, tween: null }
    this.flight = f
    f.tween = gsap.to(f, { s: 1, duration, ease: 'power2.inOut', onComplete: () => this.land(f) })
  }

  /**
   * Vuela hasta tener un punto de la superficie en el borde del disco, con el Sol detrás y a un lado.
   * Con `above` se mira desde arriba y con el Sol a la espalda: para penachos oscuros sobre suelo claro.
   */
  flyToLimb(id: string, lon: number, lat: number, dist: number, above = false): void {
    const e = world.get(id), p = V(...localDirection(lon, lat)).applyQuaternion(e.quat), s = e.sunDir
    if (above) {
      // Desde el norte o el sur, porque el viento sopla hacia el este.
      const n = V(0, 1, 0).applyQuaternion(e.quat)
      n.addScaledVector(p, -n.dot(p)).normalize().multiplyScalar(n.dot(s) < 0 ? -1 : 1)
      this.flyTo(id, { from: { dir: n.multiplyScalar(Math.sin(0.12)).addScaledVector(p, Math.cos(0.12)), dist: dist * this.aspectFit } })
      this.hold = true
      return
    }
    const back = s.clone().negate().addScaledVector(p, s.dot(p))
    if (back.lengthSq() < 1e-4) back.crossVectors(p, Y)
    back.normalize()
    const side = V().crossVectors(p, back)
    this.flyTo(id, { from: { dir: back.multiplyScalar(Math.cos(1)).addScaledVector(side, Math.sin(1)).addScaledVector(p, 0.12), dist: dist * this.aspectFit } })
    this.hold = true
  }

  /** Se aparta de un cuerpo hasta que se ve también otro cercano, de lado y con luz. */
  flyToPair(id: string, other: string, done?: () => void): void {
    const a = world.get(id), b = world.get(other), d = V(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1], b.pos[2] - a.pos[2]), far = d.length(), side = V().crossVectors(d.normalize(), Y).normalize()
    // El otro queda siempre a la derecha, donde no lo tapan los menús; si el Sol está detrás, se mira más desde arriba.
    const back = side.dot(a.sunDir) < 0
    this.flyTo(id, { from: { dir: side.addScaledVector(Y, back ? 1.5 : 0.3).normalize(), dist: (far * 2.3 * this.aspectFit) / a.radius }, ...(done ? { done } : {}) })
    this.hold = true
  }

  /** Vuela a un cuerpo mirándolo desde una dirección fija; `dist` en radios. */
  flyToView(id: string, dir: THREE.Vector3, dist: number): void {
    this.flyTo(id, { from: { dir, dist: dist * this.aspectFit } })
    this.hold = true
  }

  /** Se acerca a los anillos de Saturno por su cara iluminada y los cruza despacio. */
  crossRings(): void {
    const e = world.get('saturn'), pole = V(0, 1, 0).applyQuaternion(e.quat), side = pole.dot(e.sunDir) < 0 ? -1 : 1
    const flat = e.sunDir.clone().addScaledVector(pole, -pole.dot(e.sunDir)).normalize().applyAxisAngle(pole, 0.95)
    const at = (h: number, out: THREE.Vector3): THREE.Vector3 => out.copy(flat).multiplyScalar(Math.cos(h)).addScaledVector(pole, side * Math.sin(h))
    this.flyTo('saturn', { from: { dir: at(this.reduced ? 0.03 : CROSS, V()), dist: 1.93 }, done: () => { if (!this.reduced) this.sweep = { t: 0, at } } })
    this.hold = true
  }

  /** Ejes en los que se mide el giro: los del suelo si la nave está posada, para que su horizonte quede recto. */
  private frameOf(id: string, out: THREE.Quaternion): THREE.Quaternion {
    const s = id === CENTER ? null : world.get(id)
    return s?.host && world.mode !== 'compare' ? out.copy(s.quat) : out.identity()
  }

  private faceDir(id: string, face: Face, out: THREE.Vector3): void {
    const p = this.targetPos(id), e = world.get(world.get(id).data.parent ?? 'sun').pos
    out.set(e[0] - p[0], e[1] - p[1], e[2] - p[2]).normalize()
    if (face === 'far') out.negate()
  }

  private stopFlights(): void {
    this.looseSoon = false
    this.glide = null
    this.flight?.tween?.kill()
    this.geoFlight?.tween?.kill()
    this.deepFlight?.tween?.kill()
    this.flight = this.geoFlight = this.deepFlight = null
  }

  /** Vuela a un lugar de la superficie. Desde otro mundo, primero llega a ese. */
  flyToGround(id: string, to: GeoSpot, done?: () => void, arrived = false): void {
    const e = world.get(id), low = this.mode === 'geo' && this.geoBody === id
    // En vertical el planeta se encuadra desde más lejos: tras el primer vuelo se baja sin volver a medir.
    if (!arrived && !low && !(this.mode === 'orbit' && this.target === id && this.cur.dist < e.radius * 9)) {
      this.flyTo(id, { done: () => this.flyToGround(id, to, done, true) })
      return
    }
    this.hold = false
    this.sweep = null
    if (!low) this.enterGeo(id)
    const arc = arcBetween(this.geo.lon, this.geo.lat, to.lon, to.lat)
    this.geoFly(to, 2.4 + arc * 1.1 + Math.abs(Math.log(this.geo.alt / to.alt)) * 0.42, done)
  }
  private geoFly(to: GeoSpot, seconds: number, done?: () => void): void {
    this.stopFlights()
    const from = { ...this.geo }
    // Entre lugares lejanos se sube lo suficiente para ver el recorrido.
    const peak = Math.max(from.alt, to.alt, Math.min(1.3, arcBetween(from.lon, from.lat, to.lon, to.lat) * 0.6))
    const f: GeoFlight = { s: 0, from, to: { ...to, lat: THREE.MathUtils.clamp(to.lat, -MAX_LAT, MAX_LAT) }, peak, tween: null, done }
    this.geoFlight = f
    f.tween = gsap.to(f, { s: 1, duration: this.reduced ? 0.01 : Math.min(8, seconds), ease: 'sine.inOut', onComplete: () => {
      if (this.geoFlight !== f) return
      this.geoFlight = null
      this.geo = { ...f.to }
      this.geoGoal = { ...f.to }
      done?.()
    } })
  }
  /** Une la cámara a la superficie sin que la imagen salte. */
  private enterGeo(id: string): void {
    const e = world.get(id), min = lowest(id)
    this.geoBody = id
    this.face = null
    const d = world.relative(e.pos, this.a).negate().add(this.camera.position).applyQuaternion(this.q.copy(e.quat).invert())
    this.geo = { ...lonLat(d.x, d.y, d.z), alt: Math.max(min, d.length() / e.radius - 1) }
    this.geoGoal = { ...this.geo, alt: Math.max(min, this.goal.dist / e.radius - 1) }
    this.geoFrom.copy(this.camera.quaternion)
    this.geoBlend = 0
    this.pan.set(0, 0, 0)
    this.panGoal.set(0, 0, 0)
    this.drift = 0
    this.mode = 'geo'
  }
  /** Lugar bajo un punto de la pantalla, o nulo si ahí no hay suelo. */
  groundAt(x: number, y: number): { lon: number; lat: number } | null {
    const e = world.get(this.geoBody)
    if (!e.visible) return null
    const cam = this.camera, o = world.relative(e.pos, V()).negate().add(cam.position)
    const d = V((x / this.width) * 2 - 1, 1 - (y / this.height) * 2, 0.5).applyMatrix4(cam.projectionMatrixInverse).transformDirection(cam.matrixWorld)
    const b = o.dot(d), h = b * b - (o.lengthSq() - e.radius * e.radius)
    if (h < 0 || -b - Math.sqrt(h) < 0) return null
    o.addScaledVector(d, -b - Math.sqrt(h)).applyQuaternion(this.q.copy(e.quat).invert())
    return lonLat(o.x, o.y, o.z)
  }

  /** Gira la dirección de llegada lo mínimo para que ningún satélite tape el objetivo. */
  private clearView(id: string, dir: THREE.Vector3, dist: number): void {
    const R = this.targetRadius(id)
    const tp = this.targetPos(id)
    const moons = world.bodies.filter((b) => b.data.parent === id && b.visible && b.radius > R * 0.03)
    if (!moons.length) return
    const base = dir.clone()
    let best = Infinity
    for (const off of [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6, 0.85, -0.85, 1.1, -1.1]) {
      const d = base.clone().applyAxisAngle(Y, off)
      let cost = Math.abs(off) * 0.25
      for (const m of moons) {
        const p = V(m.pos[0] - tp[0], m.pos[1] - tp[1], m.pos[2] - tp[2])
        const t = p.dot(d)
        if (t < 0 || t > dist) continue
        const k = dist / Math.max(dist - t, 1e-6)
        const gap = p.addScaledVector(d, -t).length() * k - (m.radius * k + R * 1.15)
        if (gap < 0) cost += 1 + (m.radius * k) / R
      }
      if (cost < best) {
        best = cost
        dir.copy(d)
      }
    }
  }

  private land(f: Flight): void {
    if (this.flight !== f) return
    this.flight = null
    this.cur = { ...f.to }
    this.goal = { ...f.to }
    this.mode = 'orbit'
    f.done?.()
  }
  get travelProgress(): number {
    const f = this.flight ?? this.deepFlight
    return f?.travel ? f.part[0] + (f.part[1] - f.part[0]) * f.s : 0
  }
  get flying(): boolean {
    return this.flight !== null || this.geoFlight !== null || this.deepFlight !== null
  }

  /** Colocación instantánea (cambio de escala). */
  /** Coloca la cámara fuera del sistema solar sin vuelo previo largo. */
  placeDeep(yaw: number, pitch: number, pc: number): void {
    const f = this.deepFlight
    if (f) { f.yaw[1] = yaw; f.pitch[1] = pitch; f.pc[1] = pc; f.peak = Math.max(f.peak, pc) }
    else if (this.mode === 'deep') { this.goal.yaw = yaw; this.goal.pitch = pitch; this.pcGoal = pc }
  }
  jumpTo(id: string, yaw = this.cur.yaw, pitch = this.cur.pitch): void {
    this.stopFlights()
    this.target = id
    this.framed = id === CENTER
    this.face = null
    this.pan.set(0, 0, 0)
    this.panGoal.set(0, 0, 0)
    this.drift = 0
    if (id === CENTER && world.mode !== 'compare') {
      yaw = this.overviewYaw(yaw)
      pitch = this.overview().pitch
    }
    this.cur = { yaw, pitch, dist: this.focusDist(id) }
    this.goal = { ...this.cur }
    this.mode = 'orbit'
  }

  /** Vuela hasta una posición guardada, con los ángulos en los ejes del objetivo y la distancia en radios. */
  flyToAngles(id: string, yaw: number, pitch: number, dist: number, duration?: number, done?: () => void): void {
    this.flyTo(id, { from: { dir: dirOf(yaw, pitch, V()).applyQuaternion(this.frameOf(id, this.q)), dist }, duration, done })
    this.hold = true
  }

  /** Coloca la cámara donde dice un enlace, sin vuelo y dentro de los límites del objetivo. */
  place(yaw: number, pitch: number, dist: number): void {
    this.stopFlights()
    this.framed = false
    this.face = null
    this.hold = true
    this.cur = { yaw, pitch: THREE.MathUtils.clamp(pitch, -1.52, 1.52), dist: THREE.MathUtils.clamp(dist, this.minDist(), this.maxDist()) }
    this.goal = { ...this.cur }
    this.mode = 'orbit'
  }

  rotate(dx: number, dy: number): void {
    if (this.mode === 'free') {
      if (this.pilot) { this.pilot.turn(dx, dy); return }
      this.freeYaw -= dx
      this.freePitch = THREE.MathUtils.clamp(this.freePitch - dy, -1.5, 1.5)
      return
    }
    if (this.mode === 'sky') {
      const k = this.sky.fov / 3.4
      this.sky.yaw = (this.sky.yaw - dx * k + 360) % 360
      this.sky.pitch = THREE.MathUtils.clamp(this.sky.pitch + dy * k, -25, 85)
      return
    }
    if (this.mode === 'geo') {
      this.slide(dx / 3.4, dy / 3.4)
      return
    }
    if (this.mode === 'deep') {
      if (this.deepFlight) return
      this.goal.yaw -= dx
      this.goal.pitch = THREE.MathUtils.clamp(this.goal.pitch + dy, -1.52, 1.52)
      return
    }
    if (this.mode !== 'orbit') return
    this.framed = false
    this.face = null
    this.sweep = null
    const near = THREE.MathUtils.clamp((this.cur.dist - this.targetRadius()) / this.cur.dist + 0.12, 0.08, 1)
    this.goal.yaw -= dx * near
    this.goal.pitch = THREE.MathUtils.clamp(this.goal.pitch + dy * near, this.target !== CENTER && world.get(this.target).host ? 0.05 : -1.52, 1.52)
  }
  /** Desplaza el suelo lo mismo que el puntero, en fracciones de la altura de la pantalla. */
  private slide(dx: number, dy: number): void {
    if (this.geoFlight) return
    const k = Math.min(1.1, this.geo.alt) * 2 * Math.tan((45 * Math.PI) / 360) * THREE.MathUtils.RAD2DEG
    this.geoGoal.lon = wrapLon(this.geoGoal.lon - (dx * k) / Math.max(0.12, Math.cos(this.geo.lat * THREE.MathUtils.DEG2RAD)))
    this.geoGoal.lat = THREE.MathUtils.clamp(this.geoGoal.lat + dy * k, -MAX_LAT, MAX_LAT)
  }
  /** `at`: punto de la pantalla hacia el que acercarse en la vista del suelo. */
  zoom(f: number, at?: { x: number; y: number }): void {
    if (this.mode === 'sky') { this.sky.fov = THREE.MathUtils.clamp(this.sky.fov * f, 8, 75); return }
    if (this.mode === 'geo') {
      if (this.geoFlight) return
      const g = this.geoGoal, before = g.alt
      g.alt = THREE.MathUtils.clamp(g.alt * f, lowest(this.geoBody), 1.2)
      const p = at && g.alt < before ? this.groundAt(at.x, at.y) : null
      if (p) {
        const k = 1 - g.alt / before
        g.lon = wrapLon(g.lon + wrapLon(p.lon - this.geo.lon) * k)
        g.lat = THREE.MathUtils.clamp(g.lat + (p.lat - this.geo.lat) * k, -MAX_LAT, MAX_LAT)
      }
      return
    }
    if (this.mode === 'deep') {
      // Fuera del sistema solar hay veinte órdenes de magnitud por recorrer: cada paso cunde más.
      if (!this.deepFlight) this.pcGoal *= f ** 1.7
      return
    }
    if (this.mode !== 'orbit') return
    this.framed = false
    this.sweep = null
    const min = this.minDist()
    this.goal.dist = THREE.MathUtils.clamp(min + (this.goal.dist - min) * f + (f > 1 ? min * 0.02 : 0), min, this.maxDist())
    if (f <= 1 || world.mode === 'compare') return
    // Al alejarse de un mundo se acaba mirando el sistema entero, y al alejarse de este se sale de él.
    if (this.target !== CENTER) {
      const p = this.targetPos(), sun = Math.hypot(p[0], p[1], p[2])
      if (this.goal.dist > Math.max(sun * 0.8, this.minDist() * 9)) this.rebase()
    } else if (this.goal.dist > sceneDist(LEAVE_PC, world.mode)) {
      deep.target = null
      deep.pc = pcOf(this.cur.dist, world.mode)
      this.pcGoal = LEAVE_PC
      this.mode = 'deep'
    }
  }
  panBy(dx: number, dy: number): void {
    if (this.mode === 'geo') this.slide(dx, dy)
    if (this.mode !== 'orbit') return
    this.framed = false
    const k = this.cur.dist * 0.9
    this.a.set(1, 0, 0).applyQuaternion(this.camera.quaternion).multiplyScalar(-dx * k)
    this.b.set(0, 1, 0).applyQuaternion(this.camera.quaternion).multiplyScalar(dy * k)
    this.panGoal.add(this.a).add(this.b)
    const lim = this.target === CENTER || this.loose ? Math.max(world.mode === 'real' ? 2.4e6 : 1600, this.cur.dist) : this.targetRadius() * 12
    if (this.panGoal.length() > lim) this.panGoal.setLength(lim)
  }
  resetView(): void {
    if (this.mode === 'geo') {
      this.flyTo(this.geoBody)
      return
    }
    if (this.mode === 'deep') {
      this.goal.pitch = 0.45
      if (deep.target) this.pcGoal = deep.target.fit ? deep.target.fit * this.aspectFit : deep.target.radius * 5
      return
    }
    if (this.loose) { this.flyTo(CENTER); return }
    this.drift = 0
    this.panGoal.set(0, 0, 0)
    this.goal.dist = this.focusDist(this.target)
    this.framed = this.target === CENTER
    this.goal.pitch = this.target === CENTER ? (world.mode === 'compare' ? 0.06 : this.overview().pitch) : 0.18
  }

  enterFree(): void {
    if (this.mode === 'deep') this.jumpTo(CENTER)
    this.stopFlights()
    const p = this.camera.position
    this.freePos = [world.origin[0] + p.x, world.origin[1] + p.y, world.origin[2] + p.z]
    this.a.set(0, 0, -1).applyQuaternion(this.camera.quaternion)
    this.freeYaw = Math.atan2(-this.a.x, -this.a.z)
    this.freePitch = Math.asin(THREE.MathUtils.clamp(this.a.y, -1, 1))
    this.freeVel.set(0, 0, 0)
    this.mode = 'free'
  }

  resize(w: number, h: number): void {
    this.width = w
    this.height = h
    this.camera.aspect = w / Math.max(1, h)
  }

  update(dt: number): void {
    const cam = this.camera
    if (this.mode === 'intro') this.updateIntro(dt)
    else if (this.mode === 'free') this.updateFree(dt)
    else if (this.mode === 'geo') this.updateGeo(dt)
    else if (this.mode === 'sky') this.updateSky()
    else if (this.mode === 'deep') this.updateDeep(dt)
    else if (this.mode === 'flight' && this.flight) this.updateFlight(this.flight, dt)
    else this.updateOrbit(dt)

    deep.solar = this.mode !== 'deep' || (deep.pc < SOLAR_PC && deep.off < 0.01)
    if (this.mode !== 'deep') {
      // Dentro del sistema solar la posición real se deduce de la escala: las estrellas cercanas ya se mueven un poco.
      const p = this.a.set(world.origin[0], world.origin[1], world.origin[2]).add(cam.position), r = p.length()
      deep.target = null
      if (world.mode === 'compare' || r < 1e-9) setDeep([0, 0, 0], 1e-9, this.b.set(1, 0, 0))
      else setDeep([0, 0, 0], pcOf(r, world.mode), p.divideScalar(r))
    }

    const trip = this.travelProgress, bell = Math.max(0, Math.sin(Math.PI * smooth(0.04, 0.96, trip))) ** 1.6
    this.warp += (bell - this.warp) * Math.min(1, dt * 6)
    cam.fov = this.mode === 'sky' ? this.sky.fov : optics.fov + this.warp * 26

    const k = Math.min(1, dt * 3.2)
    let { gx, gy } = this.shift
    if (this.wide) {
      const f = this.overview()
      // Centra el dibujo en el hueco libre. Al acercarse, lo que se centra es el Sol.
      const drop = ringDrop(this.screen, Math.max(this.cur.dist, f.dist), this.cur.pitch) * smooth(0.45, 1, this.cur.dist / f.dist)
      gx = 0.5 - f.cx / this.width
      gy = 0.5 - (f.cy - drop) / this.height
    }
    this.shift.x += (gx - this.shift.x) * k
    this.shift.y += (gy - this.shift.y) * k
    if (Math.abs(this.shift.x) + Math.abs(this.shift.y) > 1e-4) cam.setViewOffset(this.width, this.height, this.shift.x * this.width, this.shift.y * this.height, this.width, this.height)
    else cam.clearViewOffset()

    this.measure()
    cam.near = THREE.MathUtils.clamp(this.nearest * 0.25, 5e-5, Math.max(world.mode === 'real' ? 50 : 1, this.cur.dist * 1e-3))
    // Desde muy lejos, la nube de Oort debe caber entera.
    cam.far = Math.max(world.mode === 'real' ? 1.2e7 : 9000, this.cur.dist * 4)
    if (deep.near) { cam.near = this.cur.dist * 0.02; cam.far = this.cur.dist * 3e5 }
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
  }

  /** Distancias, tamaños aparentes y holgura respecto a las superficies. */
  private measure(): void {
    const p = this.camera.position
    const k = this.height / Math.tan((this.camera.fov * Math.PI) / 360)
    let clear = Infinity
    for (const s of world.bodies) {
      if (!s.visible) {
        s.px = 0
        continue
      }
      const d = world.relative(s.pos, this.a).distanceTo(p)
      s.camDist = d
      s.px = (s.radius / Math.max(d, 1e-9)) * k
      clear = Math.min(clear, Math.max(d - s.radius * s.reach * 1.03, s.radius * 0.02))
    }
    // Sobre el suelo no hay más obstáculo que él.
    if (this.mode === 'geo') clear = this.geo.alt * this.targetRadius(this.geoBody)
    this.clearance = this.nearest = clear
    if (this.mode === 'geo') return
    // Sobre los anillos de Saturno manda la altura respecto a su plano, no la distancia al planeta.
    const s = world.get('saturn')
    if (!s.visible) return
    const rel = world.relative(s.pos, this.a).sub(p).divideScalar(-s.radius)
    const h = Math.abs(rel.dot(this.b.set(0, 1, 0).applyQuaternion(s.quat)))
    const r = Math.sqrt(Math.max(0, rel.lengthSq() - h * h))
    if (r < 1.1 || r > 2.5) return
    this.clearance = Math.min(clear, Math.max(h, 0.06) * s.radius)
    this.nearest = Math.min(clear, Math.max(h, 0.004) * s.radius)
  }

  private updateOrbit(dt: number): void {
    if (this.looseSoon) { this.looseSoon = false; this.release() }
    if (this.drift) this.goal.yaw += this.drift * dt
    if (this.glide) {
      this.goal.yaw += this.glide.yaw * dt
      this.goal.pitch = THREE.MathUtils.clamp(this.goal.pitch + this.glide.pitch * dt, -1.2, 1.2)
      this.goal.dist *= Math.exp(-this.glide.zoom * dt)
    }
    if (this.framed && this.wide) {
      const f = this.overview()
      this.goal.dist = f.dist
      this.goal.pitch = f.pitch
    }
    if (this.face) {
      this.faceDir(this.target, this.face, this.a)
      const an = anglesOf(this.a)
      this.goal.pitch = an.pitch
      // Por el camino corto: el giro acumulado puede pasar de una vuelta.
      this.goal.yaw += Math.atan2(Math.sin(an.yaw - this.goal.yaw), Math.cos(an.yaw - this.goal.yaw))
    }
    if (this.sweep) {
      const w = this.sweep, x = 1 - (2 * (w.t += dt)) / CROSS_S
      // Más despacio cerca del plano, para ver pasar los fragmentos.
      const an = anglesOf(w.at(CROSS * (0.1 * x + 0.9 * x ** 3), this.a))
      this.goal.pitch = an.pitch
      this.goal.yaw += Math.atan2(Math.sin(an.yaw - this.goal.yaw), Math.cos(an.yaw - this.goal.yaw))
      if (w.t >= CROSS_S) this.sweep = null
    }
    const k = 1 - Math.exp(-dt * 7)
    this.goal.dist = Math.max(this.goal.dist, this.minDist())
    this.cur.yaw += (this.goal.yaw - this.cur.yaw) * k
    this.cur.pitch += (this.goal.pitch - this.cur.pitch) * k
    this.cur.dist *= Math.pow(this.goal.dist / this.cur.dist, k)
    this.pan.lerp(this.panGoal, k)
    world.origin = [...(this.loose ?? this.targetPos())]
    const frame = this.frameOf(this.target, this.qf)
    dirOf(this.cur.yaw, this.cur.pitch, this.a).applyQuaternion(frame).multiplyScalar(this.cur.dist).add(this.pan)
    this.camera.position.copy(this.a)
    this.avoid(this.camera.position, this.target)
    this.look(this.pan, this.camera.quaternion, this.b.set(0, 1, 0).applyQuaternion(frame))
    if (this.canLand && !this.loose && !this.face && autoLand(this.target) && this.goal.dist < (1 + GEO_IN) * this.targetRadius() && this.cur.dist < (1.1 + GEO_IN) * this.targetRadius()) this.enterGeo(this.target)
  }

  private updateGeo(dt: number): void {
    const e = world.get(this.geoBody), g = this.geo, to = this.geoGoal, f = this.geoFlight
    if (f) {
      const { s, from, peak } = f
      const up = smooth(0, 0.45, s), down = smooth(0.28, 1, s), turn = smooth(0.06, 0.74, s)
      g.alt = Math.exp(Math.log(from.alt) + Math.log(peak / from.alt) * up + Math.log(f.to.alt / peak) * down)
      // Por el círculo máximo, como un avión.
      const a = this.a.set(...localDirection(from.lon, from.lat)), b = this.b.set(...localDirection(f.to.lon, f.to.lat))
      const ang = a.angleTo(b), sn = Math.sin(ang)
      if (sn > 1e-4) a.multiplyScalar(Math.sin((1 - turn) * ang) / sn).addScaledVector(b, Math.sin(turn * ang) / sn)
      else a.lerp(b, turn)
      Object.assign(g, lonLat(a.x, a.y, a.z))
      Object.assign(to, g)
    } else {
      const k = 1 - Math.exp(-dt * 8)
      g.lon = wrapLon(g.lon + wrapLon(to.lon - g.lon) * k)
      g.lat += (to.lat - g.lat) * k
      g.alt *= Math.pow(to.alt / g.alt, k)
    }
    world.origin = [...e.pos]
    const dist = (1 + g.alt) * e.radius
    this.camera.position.set(...localDirection(g.lon, g.lat)).applyQuaternion(e.quat).multiplyScalar(dist)
    // Lejos manda el norte de la eclíptica, como en el resto de vistas; cerca, el norte geográfico.
    const up = this.b.set(0, 1, 0).applyQuaternion(e.quat).lerp(Y, smooth(0.3, 0.85, g.alt)).normalize()
    this.look(this.a.set(0, 0, 0), this.camera.quaternion, up)
    if (this.geoBlend < 1) {
      this.geoBlend = Math.min(1, this.geoBlend + dt / 0.8)
      this.camera.quaternion.slerpQuaternions(this.geoFrom, this.q.copy(this.camera.quaternion), smooth(0, 1, this.geoBlend))
    }
    // La órbita queda al día, para salir sin saltos.
    this.cur = { ...anglesOf(this.a.copy(this.camera.position).divideScalar(dist)), dist }
    this.goal = { ...this.cur, dist: (1 + to.alt) * e.radius }
    if (!f && ((to.alt > GEO_OUT && g.alt > GEO_IN + 0.04) || !this.canLand)) this.mode = 'orbit'
  }

  /** De pie en un punto de la superficie. `yaw` es el rumbo desde el norte; los dos ángulos y el campo, en grados. */
  sky = { lon: 0, lat: 0, yaw: 0, pitch: 8, fov: 55 }
  /** Ejes del lugar en la escena: este, cenit y sur. */
  readonly skyFrame = new THREE.Matrix4()
  enterSky(id: string, lon: number, lat: number, yaw: number): void {
    this.stopFlights()
    this.geoBody = this.target = id
    this.face = null
    this.sky = { lon, lat, yaw, pitch: 7, fov: 55 }
    this.mode = 'sky'
  }
  /** Vuelve a la vista desde arriba, sobre el mismo punto. */
  leaveSky(): void {
    const s = surfaceOf(this.geoBody), alt = (s.minKm * 6) / s.km
    this.geo = { lon: this.sky.lon, lat: this.sky.lat, alt }
    this.geoGoal = { ...this.geo }
    this.geoBlend = 1
    this.mode = 'geo'
  }
  private updateSky(): void {
    const e = world.get(this.geoBody), { lon, lat, yaw, pitch } = this.sky, up = V(...localDirection(lon, lat)), a = (lon * Math.PI) / 180
    const east = V(-Math.sin(a), 0, -Math.cos(a))
    this.skyFrame.makeBasis(east, up, V().crossVectors(east, up)).premultiply(this.m.makeRotationFromQuaternion(e.quat))
    world.origin = [...e.pos]
    this.camera.position.copy(up).applyQuaternion(e.quat).multiplyScalar(e.radius * 1.0001)
    this.camera.quaternion.setFromRotationMatrix(this.skyFrame).multiply(this.q.setFromEuler(this.e.set(pitch * THREE.MathUtils.DEG2RAD, -yaw * THREE.MathUtils.DEG2RAD, 0)))
  }

  private updateFlight(f: Flight, dt: number): void {
    world.origin = [...this.targetPos()]
    const s = f.s
    if (this.framed && this.wide && s < 0.4) {
      const o = this.overview()
      f.to.dist = o.dist
      f.to.pitch = o.pitch
    }
    const frame = this.frameOf(this.target, this.qf), end = dirOf(f.to.yaw, f.to.pitch, this.a).applyQuaternion(frame)
    // Interpolación esférica de la dirección y logarítmica de la distancia.
    const ang = f.fromDir.angleTo(end)
    const dir = this.b.copy(f.fromDir)
    if (ang > 1e-4) {
      const sn = Math.sin(ang)
      if (sn > 1e-3) dir.multiplyScalar(Math.sin((1 - s) * ang) / sn).addScaledVector(end, Math.sin(s * ang) / sn)
      else dir.applyAxisAngle(Y, s * ang)
    }
    dir.normalize()
    const dist = Math.exp(THREE.MathUtils.lerp(Math.log(f.fromDist), Math.log(f.to.dist), s))
    this.camera.position.copy(dir).multiplyScalar(dist)
    this.avoid(this.camera.position, this.target)
    this.look(this.a.set(0, 0, 0), this.q, this.b.set(0, 1, 0).applyQuaternion(frame))
    // El giro va con el tiempo, no con el avance: el recorrido se acelera mucho a mitad y sería un latigazo.
    // La desviación inicial se reduce poco a poco y con el tiempo. Mezclar dos orientaciones que cambian podría invertir el giro de golpe.
    f.off ??= this.q.clone().invert().multiply(this.camera.quaternion)
    const t = f.tween?.progress() ?? 1, want = this.q.multiply(this.turnTo.identity().slerp(f.off, 1 - smooth(0, 0.85, t)))
    // Al esquivar un cuerpo el destino cambia de lado muy deprisa: la vista lo sigue con un tope de velocidad.
    this.camera.quaternion.rotateTowards(want, Math.min(dt, 0.05) * 2.6).slerp(want, smooth(0.88, 1, t))
  }

  private updateFree(dt: number): void {
    if (this.pilot) {
      this.pilot.step(dt, this.clearance)
      const at = this.pilot.pos(), off = this.b.set(0, 0, 0)
      world.origin = [...at]
      this.avoid(off, this.pilot.frame())
      if (off.lengthSq() > 0) { this.pilot.hit(); world.origin = [at[0] + off.x, at[1] + off.y, at[2] + off.z]; this.pilot.put([...world.origin]) }
      this.freePos = [...world.origin]
      this.camera.position.set(0, 0, 0)
      this.camera.quaternion.copy(this.pilot.eye)
      return
    }
    const K = MOVE_KEYS
    this.e.set(this.freePitch, this.freeYaw, 0)
    const q = this.camera.quaternion.setFromEuler(this.e)
    this.a.set(+K.right - +K.left + PAD.x, 0, +K.back - +K.forward + PAD.z).applyQuaternion(q)
    this.a.y += +K.up - +K.down + PAD.y
    const max = world.mode === 'real' ? 60_000 : 90
    const speed = Math.min(max, Math.max(this.clearance * 0.7, world.get('phobos').radius * 0.5)) * (K.fast ? 4 : 1 + PAD.fast * 3) * (K.slow ? 0.2 : 1 - PAD.slow * 0.8)
    this.a.clampLength(0, 1).multiplyScalar(speed)
    this.freeVel.lerp(this.a, 1 - Math.exp(-dt * 3.5))
    const rel = this.b.copy(this.freeVel).multiplyScalar(dt)
    world.origin = [...this.freePos]
    this.avoid(rel, '')
    this.freePos = [this.freePos[0] + rel.x, this.freePos[1] + rel.y, this.freePos[2] + rel.z]
    world.origin = [...this.freePos]
    this.camera.position.set(0, 0, 0)
  }

  private updateIntro(dt: number): void {
    this.introTime += dt
    this.target = 'earth'
    const e = world.get('earth')
    world.origin = [...e.pos]
    const R = e.radius
    const d = R * 2.55
    const limb = Math.asin(1 / 2.55)
    // Amanecer orbital: el Sol asoma lentamente tras el limbo.
    const t = this.reduced ? 1 : smooth(0, 14, this.introTime)
    const ang = limb - 0.13 + t * 0.09 + Math.sin(this.introTime * 0.05) * 0.012
    const s = e.sunDir
    const axis = V(0.42, 0.9, 0.1).cross(s).normalize()
    const c = s.clone().negate().applyAxisAngle(axis, -ang)
    this.camera.position.copy(c).multiplyScalar(d)
    // Encuadre: la Tierra abajo y el limbo iluminado hacia el tercio superior.
    const up = c.clone().add(s).normalize()
    const at = up.clone().multiplyScalar(R * (this.camera.aspect < 1 ? 0.95 : 0.94))
    this.look(at, this.camera.quaternion, up)
    this.cur = { ...anglesOf(c), dist: d }
    this.goal = { ...this.cur }
  }

  private look(at: THREE.Vector3, out: THREE.Quaternion, up: THREE.Vector3 = Y): void {
    this.m.lookAt(this.camera.position, at, up)
    out.setFromRotationMatrix(this.m)
  }

  /** Empuja la cámara fuera de cualquier cuerpo que se interponga. */
  private avoid(p: THREE.Vector3, except: string): void {
    const c = V(), under = except && except !== CENTER ? world.get(except).over : undefined
    for (const s of world.bodies) {
      if (!s.visible) continue
      world.relative(s.pos, c)
      const own = s.data.id === except
      const lim = s.radius * s.reach * (s.data.id === under ? 1.008 : own ? 1.12 : s.data.kind === 'star' ? 1.7 : 1.45)
      const d2 = c.distanceToSquared(p)
      if (d2 >= lim * lim) continue
      const d = Math.sqrt(d2)
      const soft = own ? lim : lim * (0.85 + 0.15 * (d / lim))
      if (d < 1e-9) p.set(c.x, c.y + soft, c.z)
      else p.sub(c).multiplyScalar(soft / d).add(c)
    }
  }
}

export const rig = new CameraRig()

const pv = V()
export interface Projected { x: number; y: number; z: number }
/** Proyecta un cuerpo a píxeles CSS. `z` > 0 si está delante de la cámara. */
export const project = (id: string, out: Projected): Projected => projectPoint(world.get(id).pos, out)
/** Igual, para un punto cualquiera de la escena. */
export function projectPoint(p: Vec3, out: Projected): Projected {
  world.relative(p, pv)
  const cam = rig.camera
  pv.applyMatrix4(cam.matrixWorldInverse)
  const z = -pv.z
  pv.applyMatrix4(cam.projectionMatrix)
  out.x = (pv.x * 0.5 + 0.5) * rig.width
  out.y = (-pv.y * 0.5 + 0.5) * rig.height
  out.z = z
  return out
}

/** Cuerpo bajo el puntero, con un radio mínimo cómodo para ratón o dedo. */
export function pick(x: number, y: number, slack: number): string | null {
  let best: string | null = null
  let score = Infinity
  if (!deep.solar) return null
  const o = { x: 0, y: 0, z: 0 }
  for (const s of world.bodies) {
    if (!s.visible) continue
    // Lunas y naves solo cuando su planeta se ve de cerca.
    const parent = s.data.parent && s.data.parent !== 'sun' ? world.get(s.data.parent) : null
    if (parent && parent.px < 26 && s.px < 4) continue
    if (s.px < 4 && !world.crafts && s.data.id !== rig.target && isMinorCraft(s.data.id)) continue
    project(s.data.id, o)
    if (o.z <= 0) continue
    const r = s.px / 2
    const d = Math.hypot(o.x - x, o.y - y)
    if (d > Math.max(r, slack)) continue
    // Prioriza el disco realmente tocado y más cercano; luego el centro más próximo.
    const sc = d <= r ? s.camDist * 1e-9 : 1 + d
    if (sc < score) {
      score = sc
      best = s.data.id
    }
  }
  return best
}
