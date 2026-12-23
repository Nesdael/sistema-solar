/** Estado vivo de los satélites artificiales: posiciones para dibujarlos, señalarlos y rotularlos. */
import * as THREE from 'three'
import type { Vec3 } from '@/astronomy/constants'
import { clock } from './clock'
import { projectPoint, rig } from './camera'
import { EARTH_KM } from './geo'
import type { Sat, SatGroup } from './satellites'
import { world } from './world'

export const SAT_COLOR: Record<SatGroup, string> = { visual: '#f8fafc', gnss: '#fbbf24', weather: '#4ade80', geo: '#c084fc' }
/** Cálculos completos por fotograma; el resto avanza por su órbita circular. */
const BATCH = 60
const Y = new THREE.Vector3(0, 1, 0)

class SatLayer {
  sats: Sat[] = []
  pos = new Float32Array(0)
  vel = new Float32Array(0)
  color = new Float32Array(0)
  time = new Float32Array(0)
  on = new Float32Array(0)
  /** Cambia cuando hay que rehacer los búferes. */
  version = 0
  /** Se muestran ahora mismo. */
  visible = false
  /** Segundos desde `base`: en simple precisión no caben los días julianos. */
  now = 0
  readonly spin = new THREE.Quaternion()
  private base = clock.jd
  private next = 0
  private jumps = -1
  private lib: typeof import('./satellites') | null = null

  use(lib: typeof import('./satellites'), sats: Sat[]): void {
    this.lib = lib
    this.sats = sats
    const n = sats.length
    this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.color = new Float32Array(n * 3); this.time = new Float32Array(n); this.on = new Float32Array(n)
    const c = new THREE.Color()
    sats.forEach((s, i) => c.set(SAT_COLOR[s.group]).toArray(this.color, i * 3))
    this.jumps = -1
    this.version++
  }
  update(): void {
    const lib = this.lib, n = this.sats.length
    if (!lib || !n) return
    // Un salto de fecha obliga a calcularlos todos de una vez.
    const all = this.jumps !== clock.jumps || Math.abs(clock.jd - this.base) > 1
    if (all) { this.base = clock.jd; this.jumps = clock.jumps }
    this.now = (clock.jd - this.base) * 86400
    for (let k = all ? n : Math.min(n, BATCH); k > 0; k--) {
      const i = this.next = (this.next + 1) % n
      this.on[i] = lib.propagateSat(this.sats[i]!, clock.jd, this.pos, i * 3, this.vel) ? 1 : 0
      this.time[i] = this.now
    }
    this.spin.setFromAxisAngle(Y, -lib.siderealAngle(clock.jd))
  }
  /** Posición actual en los ejes del modelo, en radios terrestres. */
  private local(i: number, out: THREE.Vector3): THREE.Vector3 {
    const k = i * 3, r = Math.hypot(this.pos[k]!, this.pos[k + 1]!, this.pos[k + 2]!), w = Math.hypot(this.vel[k]!, this.vel[k + 1]!, this.vel[k + 2]!) / r, t = (this.now - this.time[i]!) * w
    const c = Math.cos(t), s = Math.sin(t) / w
    return out.set(this.pos[k]! * c + this.vel[k]! * s, this.pos[k + 1]! * c + this.vel[k + 1]! * s, this.pos[k + 2]! * c + this.vel[k + 2]! * s)
  }
  /** Posición de escena; nula si no se ve. */
  scene(i: number): Vec3 | null {
    if (!this.visible || !this.on[i]) return null
    const e = world.get('earth')
    this.local(i, v).applyQuaternion(this.spin).applyQuaternion(e.quat).multiplyScalar(e.radius)
    return [e.pos[0] + v.x, e.pos[1] + v.y, e.pos[2] + v.z]
  }
  /** Altura sobre el suelo en km y velocidad en km/s. */
  facts(i: number): { km: number; speed: number } {
    const k = i * 3
    return { km: (this.local(i, v).length() - 1) * EARTH_KM, speed: Math.hypot(this.vel[k]!, this.vel[k + 1]!, this.vel[k + 2]!) * EARTH_KM }
  }
  indexOf(id: string): number { return this.sats.findIndex((s) => s.id === id) }
  /** Satélite más próximo al puntero que no quede detrás de la Tierra. */
  pick(x: number, y: number, slack: number): string | null {
    if (!this.visible) return null
    let best: string | null = null, bd = slack
    for (let i = 0; i < this.sats.length; i++) {
      const p = this.scene(i)
      if (!p) continue
      projectPoint(p, o)
      const d = Math.hypot(o.x - x, o.y - y)
      if (o.z <= 0 || d >= bd || behindEarth(p)) continue
      bd = d
      best = this.sats[i]!.id
    }
    return best
  }
}
const v = new THREE.Vector3(), o = { x: 0, y: 0, z: 0 }
const a = new THREE.Vector3(), b = new THREE.Vector3()

/** Si el planeta tapa un punto de la escena visto desde la cámara. */
export function behindEarth(p: Vec3): boolean {
  const e = world.get('earth')
  world.relative(e.pos, a).sub(cam()).negate()
  world.relative(p, b).sub(cam())
  const len = b.length(), t = -a.dot(b) / len
  return t > 0 && t < len && a.lengthSq() - t * t < e.radius * e.radius
}
const cam = (): THREE.Vector3 => rig.camera.position
export const satLayer = new SatLayer()
