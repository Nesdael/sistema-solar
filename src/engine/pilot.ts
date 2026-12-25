/**
 * Vuelo con la nave y paseos espaciales. La posición de la nave vive en la escena (doble precisión);
 * la persona, fuera de ella, se mide en metros respecto a la nave.
 */
import * as THREE from 'three'
import { create } from 'zustand'
import { AU_KM, type Vec3 } from '@/astronomy/constants'
import { brakeSpeed, heading, type Ball } from '@/astronomy/flight'
import { MOVE_KEYS, PAD } from './camera'
import { KM_TO_REAL, visualDistance } from './scale'
import { world, type BodyState } from './world'

export type Craft = 'ship' | 'suit'
export type Auto = 'go' | 'orbit' | 'home' | null
/** Lo que se ve en los mandos. Se renueva unas ocho veces por segundo. */
interface PilotState {
  craft: Craft; view: 'first' | 'third'; assist: boolean; helmet: boolean; dest: string; auto: Auto; power: number
  /** Velocidad en km/s (en m/s fuera de la nave), cuerpo más cercano y altura sobre él. */
  speed: number; near: string; alt: number; toDest: number; inside: boolean
  /** Fuera de la nave: metros hasta ella y propelente que queda, de 0 a 1. */
  away: number; fuel: number; thrust: number; warn: 'far' | 'empty' | 'close' | null
}
export const usePilot = create<PilotState>(() => ({ craft: 'ship', view: 'first', assist: true, helmet: true, dest: 'mars', auto: null, power: 0.6, speed: 0, near: 'earth', alt: 0, toDest: 0, inside: true, away: 0, fuel: 1, thrust: 0, warn: null }))
const P = usePilot

const V = (): THREE.Vector3 => new THREE.Vector3()
/** Empuje total del traje, en m/s: más del doble que el de la mochila MMU de 1984. */
export const FUEL = 60
/** Escotilla lateral, por donde se sale y se entra, en metros. */
export const HATCH = new THREE.Vector3(-4.6, 0.2, 1.2)
/** Distancia a la que el traje vuelve solo. */
export const LEASH = 1500

export const pilot = {
  /** Orientación de la nave y de la cámara. */
  q: new THREE.Quaternion(), want: new THREE.Quaternion(), eye: new THREE.Quaternion(),
  /** Velocidad en unidades de escena por segundo, respecto al cuerpo más cercano. */
  vel: V(), kmPerUnit: 1,
  /** Giro alrededor del eje de vista, de −1 a 1. */
  roll: 0,
  /** Empuje en los ejes propios, suavizado: lo usan las llamas y el sonido. */
  push: V(),
  frame: '', framePos: [0, 0, 0] as Vec3, pos: [0, 0, 0] as Vec3,
  orbit: { r: 0, u: V(), n: V(), rate: 0 }, look: { yaw: 0, pitch: 0 },
  suit: { p: V(), v: V(), q: new THREE.Quaternion(), w: V() },
  stick: { x: 0, y: 0, z: 0 }, ui: 0,
}
const a = V(), b = V(), c = V(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), ORIGIN = V(), UP = new THREE.Vector3(0, 1, 0)
const smooth = (e0: number, e1: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t) }

/** Cuerpo que manda en la zona: el que se ve más grande. */
function nearest(p: Vec3): { s: BodyState; ratio: number } {
  let s = world.get('sun'), ratio = Infinity
  for (const x of world.bodies) {
    if (!x.visible || x.data.kind === 'probe' || x.data.kind === 'station') continue
    const r = Math.hypot(x.pos[0] - p[0], x.pos[1] - p[1], x.pos[2] - p[2]) / x.radius
    if (r < ratio) { ratio = r; s = x }
  }
  return { s, ratio }
}

/** Posición heliocéntrica en UA de un punto de la escena, deshaciendo la escala. */
export function auOf(p: Vec3): Vec3 {
  const r = Math.hypot(...p) || 1e-9, k = world.mode === 'real' ? KM_TO_REAL ** -1 / AU_KM : (r / visualDistance(1)) ** (1 / 0.55) / r
  return [p[0] * k, -p[2] * k, p[1] * k]
}

/** Kilómetros hasta la superficie de un cuerpo. Cerca se mide en radios; lejos, con las posiciones reales. */
export function kmTo(id: string, p: Vec3): number {
  const s = world.get(id), d = Math.hypot(s.pos[0] - p[0], s.pos[1] - p[1], s.pos[2] - p[2]), close = Math.max(0, d / s.radius - 1) * s.data.radiusKm
  if (world.mode === 'real') return Math.max(0, d / KM_TO_REAL - s.data.radiusKm)
  const w = smooth(6, 40, d / s.radius)
  if (!w) return close
  const at = auOf(p), far = Math.hypot(at[0] - s.au[0], at[1] - s.au[1], at[2] - s.au[2]) * AU_KM
  return close ** (1 - w) * Math.max(close, far) ** w
}

/** Cuántos kilómetros vale aquí una unidad de escena. */
function unitKm(p: Vec3, s: BodyState, ratio: number): number {
  if (world.mode === 'real') return 1 / KM_TO_REAL
  const near = s.data.radiusKm / s.radius, r = Math.max(12, Math.hypot(...p)), far = ((r / visualDistance(1)) ** (1 / 0.55) / r / 0.55) * AU_KM, w = smooth(6, 40, ratio)
  return near ** (1 - w) * far ** w
}

const facing = (dir: THREE.Vector3, up: THREE.Vector3, out: THREE.Quaternion): THREE.Quaternion => out.setFromRotationMatrix(m.lookAt(ORIGIN, dir, Math.abs(dir.dot(up)) > 0.995 ? c.set(up.z, up.x, up.y) : up))
const clearKeys = (): void => { for (const k of Object.keys(MOVE_KEYS) as (keyof typeof MOVE_KEYS)[]) MOVE_KEYS[k] = false; pilot.roll = 0; pilot.stick.x = pilot.stick.y = pilot.stick.z = 0 }

/** Coloca la nave en un punto de la escena, mirando a donde miraba la cámara. */
export function boardShip(craft: Craft, at: Vec3, view: THREE.Quaternion): void {
  clearKeys()
  pilot.pos = [...at]; pilot.vel.set(0, 0, 0); pilot.push.set(0, 0, 0)
  pilot.q.copy(view); pilot.want.copy(view); pilot.eye.copy(view)
  pilot.look.yaw = pilot.look.pitch = 0
  const n = nearest(at)
  pilot.frame = n.s.data.id; pilot.framePos = [...n.s.pos]
  P.setState((s) => ({ craft: 'ship', auto: null, inside: true, fuel: 1, warn: null, thrust: 0, near: pilot.frame, dest: s.dest === pilot.frame ? (pilot.frame === 'mars' ? 'earth' : 'mars') : s.dest }))
  if (craft === 'suit') leaveShip()
}
export function leaveShip(): void {
  const s = pilot.suit
  clearKeys()
  pilot.vel.set(0, 0, 0)
  // Se sale por la escotilla, mirando a la nave.
  s.p.set(HATCH.x - 9, HATCH.y + 2.4, HATCH.z + 7).applyQuaternion(pilot.q)
  a.copy(s.p).negate().normalize()
  facing(a, b.copy(UP).applyQuaternion(pilot.q), s.q)
  s.v.copy(s.p).normalize().multiplyScalar(0.25); s.w.set(0, 0, 0)
  P.setState({ craft: 'suit', auto: null, inside: false, warn: null, fuel: 1 })
}
export function enterShip(): void {
  clearKeys()
  pilot.want.copy(pilot.q)
  P.setState({ craft: 'ship', auto: null, inside: true, warn: null, fuel: 1 })
}

/** El ratón o el dedo giran la nave o a la persona. */
export function turn(dx: number, dy: number): void {
  const s = P.getState()
  if (s.craft === 'suit') { if (s.auto !== 'home') { pilot.suit.w.y -= dx * 2.2; pilot.suit.w.x -= dy * 2.2 } return }
  if (s.auto) { pilot.look.yaw -= dx; pilot.look.pitch = THREE.MathUtils.clamp(pilot.look.pitch - dy, -1.4, 1.4); return }
  pilot.want.multiply(q.setFromEuler(new THREE.Euler(-dy, -dx, 0, 'YXZ')))
}
export function setAuto(v: Auto): void {
  const s = P.getState()
  if (s.craft === 'suit' && v !== null && v !== 'home') return
  if (v === 'orbit') startOrbit(s.near)
  if (v === null) { pilot.want.copy(pilot.eye); if (s.auto === 'orbit') pilot.vel.set(0, 0, 0) }
  pilot.look.yaw = pilot.look.pitch = 0
  P.setState({ auto: v })
}
/** Pone delante el destino; fuera, la nave. */
export function focus(): void {
  const s = P.getState()
  if (s.craft === 'suit') { facing(a.copy(pilot.suit.p).negate().normalize(), b.copy(UP).applyQuaternion(pilot.suit.q), pilot.suit.q); pilot.suit.w.set(0, 0, 0); return }
  if (s.auto) setAuto(null)
  const d = world.get(s.dest).pos
  facing(a.set(d[0] - pilot.pos[0], d[1] - pilot.pos[1], d[2] - pilot.pos[2]).normalize(), b.copy(UP).applyQuaternion(pilot.q), pilot.want)
}
export function brake(): void { if (P.getState().craft === 'suit') { pilot.suit.v.set(0, 0, 0); pilot.suit.w.set(0, 0, 0) } else { if (P.getState().auto) setAuto(null); pilot.vel.set(0, 0, 0) } }

function startOrbit(id: string): void {
  const s = world.get(id), o = pilot.orbit, rel = a.set(pilot.pos[0] - s.pos[0], pilot.pos[1] - s.pos[1], pilot.pos[2] - s.pos[2])
  // Fuera de los anillos si los hay, y siempre a una altura desde la que se ve el mundo entero moverse.
  const low = s.data.id === 'saturn' ? 2.7 : s.data.kind === 'star' ? 2 : 1.45
  o.r = THREE.MathUtils.clamp(rel.length(), s.radius * s.reach * low, s.radius * s.reach * 6)
  o.u.copy(rel).normalize()
  b.set(0, 0, -1).applyQuaternion(pilot.q)
  o.n.crossVectors(o.u, b)
  if (o.n.lengthSq() < 0.02) o.n.crossVectors(o.u, UP)
  o.n.normalize()
  // Cerca se va más rápido, como en una órbita de verdad (tercera ley de Kepler).
  o.rate = ((Math.PI * 2) / 70) * (1.45 / (o.r / s.radius)) ** 1.5
  pilot.frame = id; pilot.framePos = [...s.pos]
}

/** Un paso de vuelo. Devuelve el desplazamiento de este fotograma; `clearance` es la holgura con lo más cercano. */
export function stepPilot(dt: number, clearance: number): void {
  const s = P.getState(), K = MOVE_KEYS, st = pilot.stick
  // La nave acompaña al cuerpo más cercano en su órbita.
  const home = world.get(pilot.frame || 'earth')
  if (home.visible) pilot.pos = [pilot.pos[0] + home.pos[0] - pilot.framePos[0], pilot.pos[1] + home.pos[1] - pilot.framePos[1], pilot.pos[2] + home.pos[2] - pilot.framePos[2]]
  const n = nearest(pilot.pos)
  if (s.auto !== 'orbit') pilot.frame = n.s.data.id
  pilot.framePos = [...world.get(pilot.frame).pos]
  pilot.kmPerUnit = unitKm(pilot.pos, n.s, n.ratio)
  const want = c.set(+K.right - +K.left + st.x + PAD.x, +K.up - +K.down + st.y + PAD.y, +K.back - +K.forward + st.z + PAD.z).clampLength(0, 1), moving = want.lengthSq() > 0.01
  const go = want.clone()
  let level = 0
  if (s.craft === 'suit') { stepSuit(dt, go, moving); level = pilot.push.length() } else {
    if (s.auto && moving) { setAuto(null); pilot.vel.multiplyScalar(0.3) }
    const auto = P.getState().auto, cap = world.mode === 'real' ? 60_000 : 90, floor = world.get('phobos').radius * 0.5
    const top = Math.min(cap, Math.max(clearance * 0.7, floor)) * (0.15 + s.power * 1.45)
    if (auto === 'go') level = stepGo(dt, s.dest, top, cap)
    else if (auto === 'orbit') { stepOrbit(dt); level = 0.25 }
    else {
      pilot.want.multiply(q.setFromAxisAngle(a.set(0, 0, 1), -(pilot.roll + PAD.roll) * dt * 1.3)).normalize()
      pilot.q.slerp(pilot.want, 1 - Math.exp(-dt * 5))
      const max = top * (K.fast ? 4 : 1 + PAD.fast * 3)
      a.copy(go).applyQuaternion(pilot.q).multiplyScalar(max)
      if (s.assist) pilot.vel.lerp(a, 1 - Math.exp(-dt * (K.slow ? 4 : 1.7)))
      else {
        pilot.vel.addScaledVector(a, dt * 0.45)
        // Cerca de algo se limita lo que se conserva, para no cruzarlo en un solo fotograma.
        pilot.vel.clampLength(0, Math.max(clearance, floor) * 6)
      }
      if (K.slow || PAD.slow > 0.04) pilot.vel.multiplyScalar(Math.exp(-dt * 2.6 * (K.slow ? 1 : PAD.slow)))
      if (pilot.vel.length() < floor * 1e-3) pilot.vel.set(0, 0, 0)
      level = moving ? (K.fast ? 1 : 0.55 + PAD.fast * 0.45) : 0
      pilot.pos = [pilot.pos[0] + pilot.vel.x * dt, pilot.pos[1] + pilot.vel.y * dt, pilot.pos[2] + pilot.vel.z * dt]
    }
    pilot.push.lerp(moving ? go.multiplyScalar(level) : a.set(0, 0, -level), 1 - Math.exp(-dt * 5))
  }
  aimEye(dt)
  if ((pilot.ui += dt) < 0.12) return
  pilot.ui = 0
  const x = P.getState(), out = x.craft === 'suit', away = pilot.suit.p.length(), alt = kmTo(n.s.data.id, pilot.pos)
  P.setState({
    speed: out ? Math.round(pilot.suit.v.length() * 100) / 100 : pilot.vel.length() * pilot.kmPerUnit, near: n.s.data.id, alt, toDest: kmTo(x.dest, pilot.pos), away: out ? away : 0, thrust: level,
    warn: out ? (x.fuel <= 0 ? 'empty' : away > LEASH * 0.7 ? 'far' : null) : n.ratio < 1.3 ? 'close' : null,
  })
}

const balls: Ball[] = []
function stepGo(dt: number, id: string, top: number, cap: number): number {
  const s = world.get(id), stop = s.radius * s.reach * (id === 'saturn' ? 3.4 : s.data.kind === 'star' ? 2.4 : 2.6), d = Math.hypot(s.pos[0] - pilot.pos[0], s.pos[1] - pilot.pos[1], s.pos[2] - pilot.pos[2]), gap = d - stop
  if (gap < s.radius * 0.05) { P.setState({ near: id }); setAuto('orbit'); return 0.2 }
  balls.length = 0
  for (const x of world.bodies) if (x !== s && x.visible && x.data.kind !== 'probe' && x.data.kind !== 'station' && (x.data.id === 'sun' || x.data.id !== s.data.parent)) balls.push({ c: x.pos, r: x.radius * x.reach * (x.data.kind === 'star' ? 2.2 : 1.6) })
  const parent = s.data.parent && s.data.parent !== 'sun' ? world.get(s.data.parent) : null
  if (parent) balls.push({ c: parent.pos, r: Math.min(parent.radius * 1.6, Math.hypot(...s.rel) ? Math.hypot(parent.pos[0] - s.pos[0], parent.pos[1] - s.pos[1], parent.pos[2] - s.pos[2]) * 0.8 : 1) })
  const h = heading(pilot.pos, s.pos, balls), dir = a.set(h[0], h[1], h[2])
  facing(dir, b.copy(UP).applyQuaternion(pilot.q), q)
  pilot.want.rotateTowards(q, dt * 1.3)
  pilot.q.slerp(pilot.want, 1 - Math.exp(-dt * 5))
  const aligned = Math.max(0, b.set(0, 0, -1).applyQuaternion(pilot.q).dot(dir)) ** 6
  const speed = Math.min(cap, top * 1.5, Math.max(gap * 0.8, s.radius * 0.02)) * aligned
  pilot.vel.lerp(dir.multiplyScalar(speed), 1 - Math.exp(-dt * 4))
  pilot.pos = [pilot.pos[0] + pilot.vel.x * dt, pilot.pos[1] + pilot.vel.y * dt, pilot.pos[2] + pilot.vel.z * dt]
  return 0.3 + aligned * 0.7 * Math.min(1, gap / (s.radius * 8))
}

function stepOrbit(dt: number): void {
  const o = pilot.orbit, s = world.get(pilot.frame), old = pilot.pos
  if (!s.visible) { setAuto(null); return }
  o.u.applyAxisAngle(o.n, o.rate * dt).normalize()
  const at: Vec3 = [s.pos[0] + o.u.x * o.r, s.pos[1] + o.u.y * o.r, s.pos[2] + o.u.z * o.r]
  // Se entra en la órbita poco a poco.
  const k = 1 - Math.exp(-dt * 2.5)
  pilot.pos = [old[0] + (at[0] - old[0]) * k, old[1] + (at[1] - old[1]) * k, old[2] + (at[2] - old[2]) * k]
  // El morro sigue la órbita, inclinado para que el borde del planeta cruce la vista.
  const down = Math.asin(Math.min(1, (s.radius * s.reach) / o.r)) * 0.92 + 0.09
  a.crossVectors(o.n, o.u); b.copy(a).addScaledVector(o.u, 0.4).normalize()
  a.multiplyScalar(Math.sin(down)).addScaledVector(o.u, -Math.cos(down)).normalize()
  facing(a, b, q)
  pilot.want.rotateTowards(q, dt * 0.9)
  pilot.q.slerp(pilot.want, 1 - Math.exp(-dt * 4))
  if (dt > 0) pilot.vel.set(pilot.pos[0] - old[0], pilot.pos[1] - old[1], pilot.pos[2] - old[2]).divideScalar(dt)
}

function stepSuit(dt: number, want: THREE.Vector3, moving: boolean): void {
  const s = P.getState(), u = pilot.suit, K = MOVE_KEYS, dist = u.p.length()
  if (!s.auto && (dist > LEASH || s.fuel <= 0)) P.setState({ auto: 'home' })
  if (P.getState().auto === 'home') {
    // El regreso siempre tiene propelente reservado. Frena a tiempo y rodea la nave si la escotilla queda detrás.
    const hatch = a.set(HATCH.x - 2.2, HATCH.y, HATCH.z).applyQuaternion(pilot.q), gap = hatch.distanceTo(u.p)
    if (gap < 1.4) { enterShip(); return }
    const h = heading([u.p.x, u.p.y, u.p.z], [hatch.x, hatch.y, hatch.z], [{ c: [0, 0, 0], r: 6 }])
    const dir = b.set(h[0], h[1], h[2]), v = Math.min(gap > 60 ? 45 : 9, brakeSpeed(gap, gap > 60 ? 6 : 0.9) + 0.35)
    facing(dir, UP, q)
    u.q.slerp(q, 1 - Math.exp(-dt * 1.8))
    u.v.lerp(c.copy(dir).multiplyScalar(v), 1 - Math.exp(-dt * 1.6))
    u.w.set(0, 0, 0)
    pilot.push.lerp(a.set(0, 0, -0.5), 1 - Math.exp(-dt * 5))
  } else {
    u.w.z -= (pilot.roll + PAD.roll) * dt * 2.2
    u.w.clampLength(0, 2.4)
    // Con ayuda, los propulsores frenan solos el giro y el avance; sin ella, todo se conserva.
    if (s.assist) u.w.multiplyScalar(Math.exp(-dt * 5.5)); else if (K.slow) u.w.multiplyScalar(Math.exp(-dt * 3))
    const acc = (K.fast ? 3.2 : 1.1) * (s.fuel > 0 ? 1 : 0), before = a.copy(u.v)
    if (moving) u.v.addScaledVector(b.copy(want).applyQuaternion(u.q), acc * dt)
    if (K.slow) u.v.multiplyScalar(Math.exp(-dt * 1.6))
    else if (s.assist && !moving) u.v.multiplyScalar(Math.exp(-dt * 0.7))
    if (!moving && s.assist && u.v.length() < 0.02) u.v.set(0, 0, 0)
    u.v.clampLength(0, 25)
    const used = before.distanceTo(u.v) / FUEL
    if (used > 1e-7) P.setState({ fuel: Math.max(0, s.fuel - used) })
    pilot.push.lerp(moving && s.fuel > 0 ? want.multiplyScalar(K.fast ? 1 : 0.6) : c.set(0, 0, 0), 1 - Math.exp(-dt * 8))
    const spin = u.w.length() * dt
    if (spin > 1e-6) u.q.multiply(q.setFromAxisAngle(a.copy(u.w).normalize(), spin)).normalize()
  }
  u.p.addScaledVector(u.v, dt)
  // La nave es sólida: se aparta a quien la toca, como una cápsula a lo largo del casco.
  const local = a.copy(u.p).applyQuaternion(q.copy(pilot.q).invert()), z = THREE.MathUtils.clamp(local.z, -7, 6), off = b.set(local.x * 0.62, local.y, local.z - z), d = off.length()
  if (d < 2.9 && P.getState().auto !== 'home') {
    off.set(local.x, local.y, local.z - z).normalize()
    local.addScaledVector(off, 2.9 - d); u.p.copy(local.applyQuaternion(pilot.q))
    off.applyQuaternion(pilot.q)
    const into = u.v.dot(off)
    if (into < 0) u.v.addScaledVector(off, -into * 1.3)
  }
}

function aimEye(dt: number): void {
  const s = P.getState()
  if (s.craft === 'suit') { if (s.view === 'first') pilot.eye.copy(pilot.suit.q); else pilot.eye.slerp(pilot.suit.q, 1 - Math.exp(-dt * 4)); return }
  q.copy(pilot.q)
  if (s.auto) q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pilot.look.pitch, pilot.look.yaw, 0, 'YXZ')))
  if (s.view === 'first') pilot.eye.copy(q); else pilot.eye.slerp(q, 1 - Math.exp(-dt * 3.2))
}
