/**
 * Estado del universo en doble precisión, fuera de React.
 * Los componentes 3D solo leen de aquí y restan `world.origin` (origen flotante),
 * lo que evita temblores de precisión a distancias astronómicas.
 */
import * as THREE from 'three'
import { apophisFromEarth, flybyWeight } from '@/astronomy/flyby'
import { APOPHIS, OUMUAMUA, Tumble } from '@/astronomy/tumbling'
import { DART_IMPACT } from '@/astronomy/dart'
import { AU_KM, J2000, type Vec3 } from '@/astronomy/constants'
import { orbitalPeriod, relativePosition } from '@/astronomy/ephemeris'
import { around, probeState, type ProbeState } from '@/astronomy/probes'
import { meridianAngle, poleFrame, ROTATION } from '@/astronomy/rotation'
import { BODIES, childrenOf, getBody, reachOf, type BodyData } from '@/data'
import { clock } from './clock'
import { localDirection } from './cyclones'
import { reliefNow } from './relief'
import { bodyRadius, compareLayout, heliocentricToScene, nearEarthToScene, probeToScene, satelliteToScene, toScene, type ScaleMode } from './scale'

export interface Occluder { center: THREE.Vector3; radius: number; penumbra: number }

export interface BodyState {
  data: BodyData
  /** Posición heliocéntrica real en UA (eclíptica J2000). */
  au: Vec3
  /** Relativa al padre, UA. */
  rel: Vec3
  /** Posición de escena en doble precisión. */
  pos: Vec3
  radius: number
  /** Lo que sobresale de `radius`; más de 1 en los cuerpos alargados. */
  reach: number
  exists: boolean
  visible: boolean
  quat: THREE.Quaternion
  sunDir: THREE.Vector3
  occluders: Occluder[]
  /** Diámetro aparente en píxeles y distancia a la cámara (los calcula el motor). */
  px: number
  camDist: number
  /** Día juliano «visual»: se retrasa cuando el giro sería demasiado rápido para verse. */
  spinJd: number
  orbitJd: number
  /** Mundo sobre el que está posada, y mundo que casi roza en una órbita baja. */
  host?: string
  over?: string
  period: number
}

/** Rapidez angular máxima mostrada (rad por segundo real). */
const MAX_SPIN = 0.9
const MAX_ORBIT = 1.6
const TAU = Math.PI * 2

const frames = new Map(Object.entries(ROTATION).map(([id, m]) => {
  const f = poleFrame(m)
  const pole = new THREE.Vector3(...toScene(f.pole)), node = new THREE.Vector3(...toScene(f.node))
  return [id, { m, pole, node, side: new THREE.Vector3().crossVectors(pole, node) }] as const
}))

const tumbles: Record<string, { spin: Tumble; hours: number }> = Object.fromEntries(Object.entries({ apophis: APOPHIS, oumuamua: OUMUAMUA }).map(([id, m]) => [id, { spin: new Tumble(m), hours: m.precessionH }]))
const wobble = new THREE.Quaternion()

const vx = new THREE.Vector3(), vy = new THREE.Vector3(), vz = new THREE.Vector3(), va = new THREE.Vector3()
const mat = new THREE.Matrix4()
const Y = new THREE.Vector3(0, 1, 0)

/** Altura del suelo donde están posadas, en km, y del centro del modelo sobre él, en radios de la nave. */
const ELEVATION: Record<string, number> = { curiosity: -4.3, perseverance: -2.5, ingenuity: -2.5, apollo11: -1.9 }
const STANDS: Record<string, number> = { curiosity: 0.5, perseverance: 0.5, ingenuity: 0.36, apollo11: 0.66 }

class World {
  readonly bodies: BodyState[]
  readonly index = new Map<string, BodyState>()
  mode: ScaleMode = 'visual'
  compareIds: readonly string[] = []
  compareWidth = 10
  compareMaxR = 1
  origin: Vec3 = [0, 0, 0]
  /** Se están enseñando las misiones: todas las sondas llevan nombre y se pueden pulsar. */
  crafts = false
  /** Verdadero cuando algún giro u órbita se muestra ralentizado. */
  limited = false
  private lastJump = -1

  constructor() {
    this.bodies = BODIES.map((data) => ({
      data, au: [0, 0, 0], rel: [0, 0, 0], pos: [0, 0, 0], radius: bodyRadius(data, 'visual'), reach: reachOf(data), exists: true, visible: true,
      quat: new THREE.Quaternion(), sunDir: new THREE.Vector3(1, 0, 0), occluders: [], px: 0, camDist: 1, spinJd: clock.jd, orbitJd: clock.jd, period: orbitalPeriod(data.id),
    }))
    for (const b of this.bodies) this.index.set(b.data.id, b)
    this.update(0)
  }

  get(id: string): BodyState {
    const s = this.index.get(id)
    if (!s) throw new Error(`Cuerpo desconocido: ${id}`)
    return s
  }

  /** Vector de escena relativo al origen flotante. */
  relative(p: Vec3, out: THREE.Vector3): THREE.Vector3 {
    return out.set(p[0] - this.origin[0], p[1] - this.origin[1], p[2] - this.origin[2])
  }

  /** Avanza un reloj visual limitado para que el movimiento sea legible. */
  private follow(current: number, daysPerTurn: number, max: number, dt: number, jumped: boolean): number {
    const target = clock.jd
    if (jumped || dt <= 0) return target
    const rate = clock.paused ? 0 : clock.rate / 86400
    const limit = (max / TAU) * daysPerTurn
    if (Math.abs(rate) > limit) {
      this.limited = true
      return current + Math.sign(rate) * limit * dt
    }
    // Reengancha con la fase real por el camino más corto.
    let diff = (target - current) % daysPerTurn
    if (diff > daysPerTurn / 2) diff -= daysPerTurn
    if (diff < -daysPerTurn / 2) diff += daysPerTurn
    return Math.abs(diff) < limit * dt * 1.5 ? target : target - diff + Math.sign(diff) * limit * dt * 1.5
  }

  update(dt: number): void {
    const jumped = clock.jumps !== this.lastJump
    this.lastJump = clock.jumps
    this.limited = false
    const jd = clock.jd
    for (const s of this.bodies) {
      const { data } = s
      const sat = data.parent !== undefined && data.parent !== 'sun'
      if (sat) s.orbitJd = this.follow(s.orbitJd, s.period, MAX_ORBIT, dt, jumped)
      else s.orbitJd = jd
      const craft = data.kind === 'probe' ? probeState(data.id, jd) : null
      const rel = data.kind === 'probe' ? (craft && craft.au) : relativePosition(data.id, s.orbitJd)
      s.exists = rel !== null
      s.host = craft?.ground && craft.ground.w > 0.9 ? craft.ground.body : undefined
      s.over = s.host ?? (data.kind === 'station' ? data.parent : craft?.near?.moon && Math.hypot(...craft.near.moon.rel) * AU_KM < 2400 ? 'moon' : craft?.near?.planet === 'earth' && Math.hypot(...craft.near.rel) * AU_KM < 8500 ? 'earth' : undefined)
      if (!rel) { s.visible = false; continue }
      s.rel = rel
      s.radius = bodyRadius(data, this.mode)
      if (sat) {
        const p = this.get(data.parent!)
        s.au = [p.au[0] + rel[0], p.au[1] + rel[1], p.au[2] + rel[2]]
        const o = satelliteToScene(rel, data, this.mode)
        s.pos = [p.pos[0] + o[0], p.pos[1] + o[1], p.pos[2] + o[2]]
      } else if (craft) {
        s.au = rel
        s.pos = probeToScene(craft, jd, this.mode)
        if (craft.ground) this.land(s, craft.ground)
        else if (craft.near && this.mode === 'visual' && !craft.near.moon) this.clearMoons(s, craft.near.planet)
      } else {
        s.au = rel
        s.pos = heliocentricToScene(rel, this.mode)
        const near = data.id === 'apophis' && this.mode === 'visual' ? apophisFromEarth(jd) : null
        if (near) {
          const e = this.get('earth'), o = nearEarthToScene(near, e.au, this.mode)
          // Lejos de la Tierra vuelve sin saltos a su sitio en la órbita.
          const w = flybyWeight(jd)
          s.pos = [0, 1, 2].map((k) => s.pos[k]! + (e.pos[k]! + o[k]! - s.pos[k]!) * w) as unknown as Vec3
        }
      }
      s.visible = s.exists
      const sd = toScene(s.au)
      if (data.id !== 'sun') s.sunDir.set(-sd[0], -sd[1], -sd[2]).normalize()
      this.orient(s, dt, jumped)
      if (craft?.ground) this.stand(s, craft.ground)
      else if (craft?.near?.planet === 'earth' && craft.near.stay && data.id !== 'webb') this.level(s, craft)
    }
    if (this.mode === 'compare') this.applyCompare()
    else for (const s of this.bodies) this.computeOccluders(s)
  }

  /** Posa la nave en el suelo que se ve, que puede llevar el giro ralentizado. */
  private land(s: BodyState, g: NonNullable<ProbeState['ground']>): void {
    const b = this.get(g.body), up = va.set(...localDirection(g.lon, g.lat)).applyQuaternion(b.quat)
    // El terreno va exagerado: el suelo baja con él.
    const r = b.radius * (1 + ((ELEVATION[s.data.id] ?? 0) * (reliefNow[g.body] ?? 0)) / b.data.radiusKm) + s.radius * (STANDS[s.data.id] ?? 0.5)
    const p = around([s.pos[0] - b.pos[0], s.pos[1] - b.pos[1], s.pos[2] - b.pos[2]], [up.x * r, up.y * r, up.z * r], g.w)
    s.pos = [b.pos[0] + p[0], b.pos[1] + p[1], b.pos[2] + p[2]]
    // Ampliados, el helicóptero quedaría dentro del róver: se aparta hacia el este.
    if (s.data.id !== 'ingenuity') return
    const rover = this.get('perseverance'), gap = (rover.radius + s.radius) * 1.25, d = Math.hypot(s.pos[0] - rover.pos[0], s.pos[1] - rover.pos[1], s.pos[2] - rover.pos[2])
    if (!rover.host || d >= gap) return
    vy.copy(va).normalize()
    vx.set(0, 1, 0).applyQuaternion(b.quat).cross(vy).normalize().multiplyScalar(gap)
    s.pos = [rover.pos[0] + vx.x, rover.pos[1] + vx.y, rover.pos[2] + vx.z]
  }
  /** De pie sobre el suelo, mirando al este. */
  private stand(s: BodyState, g: NonNullable<ProbeState['ground']>): void {
    const b = this.get(g.body)
    vy.set(s.pos[0] - b.pos[0], s.pos[1] - b.pos[1], s.pos[2] - b.pos[2]).normalize()
    vx.set(0, 1, 0).applyQuaternion(b.quat).cross(vy).normalize()
    vz.crossVectors(vx, vy)
    s.quat.setFromRotationMatrix(mat.makeBasis(vx, vy, vz))
  }
  /** Alrededor de la Tierra o de la Luna: la proa hacia donde va y el suelo debajo. */
  private level(s: BodyState, st: ProbeState): void {
    const near = st.near!, next = probeState(s.data.id, clock.jd + 2e-4)?.near ?? near, byMoon = near.moon && near.moon.w > 0.5 && next.moon
    const r = toScene(byMoon ? near.moon!.rel : near.rel), q = toScene(byMoon ? next.moon!.rel : next.rel)
    vz.set(q[0] - r[0], q[1] - r[1], q[2] - r[2])
    if (vz.lengthSq() < 1e-24) return
    vz.normalize()
    vy.set(r[0], r[1], r[2]).addScaledVector(vz, -(r[0] * vz.x + r[1] * vz.y + r[2] * vz.z)).normalize()
    vx.crossVectors(vy, vz)
    s.quat.setFromRotationMatrix(mat.makeBasis(vx, vy, vz))
  }

  /** Las lunas también están ampliadas: al pasar rozando una, la sonda quedaría dentro. */
  private clearMoons(s: BodyState, planet: string): void {
    for (const c of childrenOf(planet)) {
      const m = this.get(c.id), d = [s.pos[0] - m.pos[0], s.pos[1] - m.pos[1], s.pos[2] - m.pos[2]], r = Math.hypot(...d), min = m.radius * 1.5
      if (!m.exists || c.kind !== 'moon' || r > min * 4 || r === 0) continue
      const k = (r ** 4 + min ** 4) ** 0.25 / r
      s.pos = [0, 1, 2].map((i) => m.pos[i]! + d[i]! * k) as unknown as Vec3
    }
  }

  private orient(s: BodyState, dt: number, jumped: boolean): void {
    const f = frames.get(s.data.id), free = tumbles[s.data.id]
    if (f) {
      const daysPerTurn = 360 / Math.abs(f.m.w1)
      s.spinJd = this.follow(s.spinJd, daysPerTurn, MAX_SPIN, dt, jumped)
      const w = meridianAngle(f.m, s.spinJd) % TAU
      vx.copy(f.node).multiplyScalar(Math.cos(w)).addScaledVector(f.side, Math.sin(w))
      vy.copy(f.pole)
    } else if (free) {
      s.spinJd = this.follow(s.spinJd, free.hours / 24, MAX_SPIN, dt, jumped)
      const { long, short } = free.spin.axes(s.spinJd)
      vx.set(...toScene(long))
      vy.set(...toScene(short))
    } else if (s.data.tidallyLocked || s.data.id === 'dimorphos') {
      const r = toScene(s.rel)
      vx.set(-r[0], -r[1], -r[2]).normalize()
      const next = relativePosition(s.data.id, s.orbitJd + s.period * 0.05)
      const n = toScene(next ?? [0, 1, 0])
      vy.set(r[0], r[1], r[2]).cross(va.set(n[0], n[1], n[2])).normalize()
      // El norte de una luna es el de su planeta, gire hacia donde gire: así son los mapas de Tritón y de las lunas de Urano.
      const north = frames.get(s.data.parent!)?.pole
      if (north && vy.dot(north) < 0) vy.negate()
    } else {
      const spin = s.data.rotationH ? (clock.elapsed * 0.08) : s.data.kind === 'station' ? 0 : 0.4
      if (s.data.kind === 'station') {
        // Actitud LVLH: siempre con la misma cara hacia la Tierra.
        const r = toScene(s.rel), n = toScene(relativePosition(s.data.id, s.orbitJd + s.period * 0.05) ?? [0, 1, 0])
        vy.set(r[0], r[1], r[2]).normalize()
        vz.set(n[0], n[1], n[2]).normalize()
        vx.crossVectors(vz, vy).normalize()
      } else {
        vx.set(Math.cos(spin), 0, -Math.sin(spin))
        vy.set(0.25, 0.95, 0.15).normalize()
        if (s.data.kind === 'probe') vy.copy(s.sunDir) // antena hacia el Sol/Tierra
        vx.addScaledVector(vy, -vx.dot(vy)).normalize()
      }
    }
    vz.crossVectors(vx, vy)
    s.quat.setFromRotationMatrix(mat.makeBasis(vx, vy, vz))
    if (s.data.id === 'dimorphos' && s.orbitJd > DART_IMPACT) this.tumble(s)
  }

  /** Tambaleo de Dimorphos desde el choque. Es ilustrativo: la ESA lo ha visto, pero no ha publicado el giro. */
  private tumble(s: BodyState): void {
    const d = s.orbitJd - DART_IMPACT, k = 1 - Math.exp(-d / 1.5)
    s.quat.multiply(wobble.setFromAxisAngle(vx.set(1, 0, 0), k * d * TAU * 0.83)).multiply(wobble.setFromAxisAngle(vx.set(0, 0, 1), k * 0.6 * Math.sin(d * TAU * 1.31)))
  }

  /**
   * Eclipses: solo se proyecta sombra si la geometría REAL la produce, aunque
   * las distancias mostradas estén comprimidas.
   */
  private computeOccluders(s: BodyState): void {
    s.occluders.length = 0
    if (s.data.id === 'sun' || !s.exists) return
    const candidates = s.data.parent && s.data.parent !== 'sun' ? [this.get(s.data.parent)] : childrenOf(s.data.id).filter((c) => c.kind !== 'station').map((c) => this.get(c.id))
    const sunDist = Math.hypot(...s.au)
    for (const o of candidates) {
      const dx = (o.au[0] - s.au[0]) * AU_KM, dy = (o.au[1] - s.au[1]) * AU_KM, dz = (o.au[2] - s.au[2]) * AU_KM
      const L: Vec3 = [-s.au[0] / sunDist, -s.au[1] / sunDist, -s.au[2] / sunDist]
      const t = dx * L[0] + dy * L[1] + dz * L[2]
      if (t <= 0) continue
      const miss = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - t * t))
      const penumbraKm = (t * 0.00465) / sunDist
      if (miss > o.data.radiusKm + s.data.radiusKm + penumbraKm) continue
      // Reproduce la distancia de paso real en radios del cuerpo sombreado.
      const c = this.relative(o.pos, new THREE.Vector3())
      const mine = this.relative(s.pos, va)
      const d = c.clone().sub(mine)
      const along = d.dot(s.sunDir)
      const perp = d.addScaledVector(s.sunDir, -along)
      const want = (miss / s.data.radiusKm) * s.radius
      if (perp.lengthSq() > 1e-14) perp.setLength(want)
      const ratio = s.radius / s.data.radiusKm
      s.occluders.push({ center: mine.clone().addScaledVector(s.sunDir, Math.max(along, s.radius * 1.5)).add(perp), radius: o.data.radiusKm * ratio, penumbra: Math.max(penumbraKm * ratio, s.radius * 0.004) })
      if (s.occluders.length === 4) break
    }
  }

  private applyCompare(): void {
    const { slots, width, maxR } = compareLayout(this.compareIds)
    this.compareWidth = width
    this.compareMaxR = maxR
    for (const s of this.bodies) {
      const slot = slots.find((c) => c.id === s.data.id)
      s.visible = slot !== undefined
      s.occluders.length = 0
      if (!slot) continue
      s.pos = [slot.x, 0, 0]
      s.radius = bodyRadius(s.data, 'compare')
      s.sunDir.set(-0.45, 0.35, 0.82).normalize()
      // Presenta los planetas erguidos con su inclinación real en el plano de la vista.
      // Los alargados, de lado: tumbados solo enseñarían su cara estrecha.
      const tilt = s.data.axesKm ? 0 : ((s.data.tilt ?? 0) * Math.PI) / 180
      vy.set(Math.sin(tilt), Math.cos(tilt), 0.12).normalize()
      const spin = clock.elapsed * 0.12
      vx.set(Math.cos(spin), 0, -Math.sin(spin))
      vx.addScaledVector(vy, -vx.dot(vy)).normalize()
      vz.crossVectors(vx, vy)
      s.quat.setFromRotationMatrix(mat.makeBasis(vx, vy, vz))
    }
  }

  /** Distancia real entre dos cuerpos en km. */
  distanceKm(a: string, b: string): number {
    const p = this.get(a).au, q = this.get(b).au
    return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * AU_KM
  }
}

/** Sondas que solo se señalan al buscarlas: junto a los planetas, sus nombres estorbarían. */
export const isMinorCraft = (id: string): boolean => getBody(id).kind === 'probe' && !id.startsWith('voyager')
export const world = new World()
export const yearsSinceJ2000 = (): number => (clock.jd - J2000) / 365.25
export { Y as WORLD_UP }
