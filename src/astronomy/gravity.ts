/**
 * Motor de gravedad del laboratorio: varios cuerpos que se atraen según Newton.
 * Distancias en UA, tiempo en días y masas en masas solares. No conoce nada de la simulación principal.
 */
import { AU_KM, type Vec3 } from './constants'

/** Constante de Gauss al cuadrado: G en UA³ / (masa solar · día²). */
export const G = 0.01720209895 ** 2
export const SUN_KG = 1.98847e30, EARTH_KG = 5.9722e24, EARTH_SUN = EARTH_KG / SUN_KG
/** De UA/día a km/s. */
export const KMS = AU_KM / 86400

export interface Mass { id: string; /** Masas solares. */ m: number; /** Radio en km. */ r: number; p: Vec3; v: Vec3 }
export interface Impact { t: number; into: string; gone: string; /** Velocidad del choque, en km/s. */ speed: number }

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = (a: Vec3): number => Math.hypot(a[0], a[1], a[2])

/** Aceleración de cada cuerpo, en UA/día², escrita en `out` de tres en tres. */
export function accelerations(b: readonly Mass[], out: Float64Array): void {
  out.fill(0, 0, b.length * 3)
  for (let i = 0; i < b.length; i++) {
    const A = b[i]!, a = A.p
    for (let j = i + 1; j < b.length; j++) {
      const B = b[j]!
      if (A.m === 0 && B.m === 0) continue
      const x = B.p[0] - a[0], y = B.p[1] - a[1], z = B.p[2] - a[2], d2 = x * x + y * y + z * z, k = G / (d2 * Math.sqrt(d2) || 1e-30), f = k * B.m, g = k * A.m
      out[i * 3]! += f * x; out[i * 3 + 1]! += f * y; out[i * 3 + 2]! += f * z
      out[j * 3]! -= g * x; out[j * 3 + 1]! -= g * y; out[j * 3 + 2]! -= g * z
    }
  }
}

// Integrador simpléctico de cuarto orden (Yoshida, 1990): el error de energía oscila en vez de acumularse.
const C = Math.cbrt(2), W1 = 1 / (2 - C), W0 = -C / (2 - C)
const DRIFT = [W1 / 2, (W0 + W1) / 2, (W0 + W1) / 2, W1 / 2] as const, KICK = [W1, W0, W1] as const
/** Pasos por vuelta de la pareja más rápida. */
const PER_TURN = 160

/** Conjunto de cuerpos que avanza en el tiempo. */
export class Gravity {
  /** Días transcurridos. */
  t = 0
  impacts: Impact[] = []
  /** Energía perdida en choques: se convierte en calor. */
  heat = 0
  private acc = new Float64Array(0)
  constructor(public bodies: Mass[]) {}

  /** Cuadrado de la vuelta más corta entre los cuerpos de `a` y los de `b`, en días². */
  private fastest(a: readonly Mass[], b: readonly Mass[]): number {
    let best = Infinity
    for (let i = 0; i < a.length; i++) for (let j = a === b ? i + 1 : 0; j < b.length; j++) {
      const A = a[i]!, B = b[j]!, m = A.m + B.m
      if (m === 0) continue
      const x = B.p[0] - A.p[0], y = B.p[1] - A.p[1], z = B.p[2] - A.p[2], d2 = x * x + y * y + z * z, u = B.v[0] - A.v[0], v = B.v[1] - A.v[1], w = B.v[2] - A.v[2]
      // La vuelta a esa distancia, o el tiempo en cruzarla si se pasa deprisa.
      best = Math.min(best, (39.478 * d2 * Math.sqrt(d2)) / (G * m), (39.478 * d2) / (u * u + v * v + w * w || 1e-30))
    }
    return best
  }
  /** Paso adecuado, en días: una parte de la vuelta más corta. En potencias de dos, para que cambie pocas veces. */
  step(b: readonly Mass[] = this.bodies): number {
    const best = this.fastest(b, b)
    return Number.isFinite(best) ? 2 ** Math.max(-22, Math.min(5, Math.floor(Math.log2(Math.sqrt(best) / PER_TURN)))) : 32
  }

  private leap(b: readonly Mass[], h: number): void {
    const n = b.length
    if (this.acc.length < n * 3) this.acc = new Float64Array(n * 3)
    const a = this.acc
    for (let s = 0; s < 4; s++) {
      const d = DRIFT[s]! * h
      for (const o of b) { o.p[0] += o.v[0] * d; o.p[1] += o.v[1] * d; o.p[2] += o.v[2] * d }
      if (s === 3) break
      accelerations(b, a)
      const k = KICK[s]! * h
      for (let i = 0; i < n; i++) { const v = b[i]!.v; v[0] += a[i * 3]! * k; v[1] += a[i * 3 + 1]! * k; v[2] += a[i * 3 + 2]! * k }
    }
    this.t += h
  }
  /** Empuja los cuerpos sin masa durante `h` días con la gravedad de los demás en este instante. */
  private push(light: readonly Mass[], heavy: readonly Mass[], h: number): void {
    for (const o of light) for (const b of heavy) {
      const x = b.p[0] - o.p[0], y = b.p[1] - o.p[1], z = b.p[2] - o.p[2], d2 = x * x + y * y + z * z, k = (G * b.m * h) / (d2 * Math.sqrt(d2) || 1e-30)
      o.v[0] += k * x; o.v[1] += k * y; o.v[2] += k * z
    }
  }

  /**
   * Avanza (o retrocede) `days`. Devuelve los días avanzados: menos si harían falta más de `max` pasos.
   * Los cuerpos sin masa no tiran de nadie: van aparte, con pasos más largos y un método más sencillo (salto de rana).
   */
  advance(days: number, max = 4000): number {
    const dir = Math.sign(days)
    let left = Math.abs(days), heavy = this.bodies.filter((b) => b.m > 0), light = this.bodies.filter((b) => b.m === 0), due = 0, wait = 0, count = this.bodies.length
    const begin = (): void => { if (!light.length) return; due = 0; wait = Math.sqrt(this.fastest(light, heavy)) / 60; this.push(light, heavy, (dir * Math.min(wait, left)) / 2) }
    // El primer medio empujón ya cuenta con lo que durará el tramo.
    let span = Math.min((begin(), wait), left)
    for (let k = 0; k < max && left > 1e-12; k++) {
      const h = Math.min(left, this.step(heavy), light.length ? span - due : Infinity)
      this.leap(heavy, h * dir)
      left -= h
      due += h
      this.collide(heavy, null, h)
      if (light.length && (span - due < 1e-12 || left <= 1e-12 || k === max - 1 || this.bodies.length !== count)) {
        for (const o of light) { o.p[0] += o.v[0] * due * dir; o.p[1] += o.v[1] * due * dir; o.p[2] += o.v[2] * due * dir }
        // Si el tramo se ha cortado antes de tiempo, se devuelve lo que sobró del primer medio empujón.
        this.push(light, heavy, dir * (due / 2 - (span - due) / 2))
        this.collide(light, heavy, due)
      } else if (this.bodies.length === count) continue
      if (this.bodies.length !== count) { heavy = this.bodies.filter((b) => b.m > 0); light = this.bodies.filter((b) => b.m === 0); count = this.bodies.length }
      if (left > 1e-12 && k < max - 1) { begin(); span = Math.min(wait, left) }
    }
    return days - left * dir
  }

  /** Junta los cuerpos que se han tocado durante el último paso de `h` días, sin perder masa ni momento. Sin `others`, compara la lista consigo misma. */
  private collide(list: readonly Mass[], others: readonly Mass[] | null, h: number): void {
    for (let i = 0; i < list.length; i++) for (let j = others ? 0 : i + 1; j < (others ?? list).length; j++) {
      const A = list[i]!, B = (others ?? list)[j]!, touch = (A.r + B.r) / AU_KM, x = B.p[0] - A.p[0], y = B.p[1] - A.p[1], z = B.p[2] - A.p[2], u = B.v[0] - A.v[0], v = B.v[1] - A.v[1], w = B.v[2] - A.v[2], v2 = u * u + v * v + w * w
      // Menor distancia en línea recta durante el paso.
      const back = v2 ? Math.max(-h, Math.min(0, -(x * u + y * v + z * w) / v2)) : 0
      if ((x + u * back) ** 2 + (y + v * back) ** 2 + (z + w * back) ** 2 > touch * touch) continue
      this.join(A, B, Math.sqrt(v2) * KMS)
      // Puede haber más: se repasa con los que quedan.
      const here = (q: readonly Mass[]): Mass[] => q.filter((b) => this.bodies.includes(b))
      this.collide(here(list), others && here(others), h)
      return
    }
  }
  private join(A: Mass, B: Mass, speed: number): void {
    const [big, small] = A.m > B.m || (A.m === B.m && A.r >= B.r) ? [A, B] : [B, A], before = energy(this.bodies).total, m = big.m + small.m
    if (m > 0) for (let a = 0; a < 3; a++) { big.p[a] = (big.p[a]! * big.m + small.p[a]! * small.m) / m; big.v[a] = (big.v[a]! * big.m + small.v[a]! * small.m) / m }
    big.m = m
    big.r = Math.cbrt(big.r ** 3 + small.r ** 3)
    this.bodies = this.bodies.filter((b) => b !== small)
    this.heat += before - energy(this.bodies).total
    this.impacts.push({ t: this.t, into: big.id, gone: small.id, speed })
  }

  clone(): Gravity {
    const g = new Gravity(this.bodies.map((b) => ({ ...b, p: [...b.p], v: [...b.v] })))
    g.t = this.t
    return g
  }

  /** Camino futuro de cada cuerpo: `n` puntos a lo largo de `days`, sin tocar el estado. */
  predict(days: number, n: number, maxSteps = 6000): Map<string, Float32Array> {
    const g = this.clone(), out = new Map(g.bodies.map((b) => [b.id, new Float32Array(n * 3).fill(NaN)]))
    for (let k = 0; k < n; k++) {
      for (const b of g.bodies) out.get(b.id)!.set(b.p, k * 3)
      if (Math.abs(g.advance(days / (n - 1), maxSteps / n)) < Math.abs(days / (n - 1)) * 0.999) break
    }
    return out
  }
}

/** Energía en masas solares · UA²/día². */
export function energy(b: readonly Mass[]): { kinetic: number; potential: number; total: number } {
  let kinetic = 0, potential = 0
  for (let i = 0; i < b.length; i++) {
    kinetic += 0.5 * b[i]!.m * dot(b[i]!.v, b[i]!.v)
    for (let j = i + 1; j < b.length; j++) if (b[i]!.m && b[j]!.m) potential -= (G * b[i]!.m * b[j]!.m) / len(sub(b[i]!.p, b[j]!.p))
  }
  return { kinetic, potential, total: kinetic + potential }
}
export function momentum(b: readonly Mass[]): { linear: Vec3; angular: Vec3 } {
  const linear: Vec3 = [0, 0, 0], angular: Vec3 = [0, 0, 0]
  for (const o of b) { const l = cross(o.p, o.v); for (let a = 0; a < 3; a++) { linear[a]! += o.m * o.v[a]!; angular[a]! += o.m * l[a]! } }
  return { linear, angular }
}
/** Lleva el centro de masas al origen y lo deja quieto. */
export function recenter(b: readonly Mass[]): void {
  const M = b.reduce((s, o) => s + o.m, 0)
  if (!M) return
  for (const k of ['p', 'v'] as const) for (let a = 0; a < 3; a++) { const c = b.reduce((s, o) => s + o.m * o[k][a]!, 0) / M; for (const o of b) o[k][a]! -= c }
}

export interface Orbit { /** Semieje mayor en UA; negativo si no está atado. */ a: number; e: number; /** Días; infinito si no vuelve. */ period: number; peri: number; /** Inclinación en grados. */ i: number }
/** Órbita de `b` alrededor de `c` si solo existieran los dos. */
export function orbitOf(b: Mass, c: Mass): Orbit {
  const mu = G * (b.m + c.m), r = sub(b.p, c.p), v = sub(b.v, c.v), d = len(r), h = cross(r, v), a = 1 / (2 / d - dot(v, v) / mu), vh = cross(v, h)
  const e = len([vh[0] / mu - r[0] / d, vh[1] / mu - r[1] / d, vh[2] / mu - r[2] / d])
  return { a, e, period: a > 0 ? 2 * Math.PI * Math.sqrt(a ** 3 / mu) : Infinity, peri: a * (1 - e), i: (Math.acos(Math.max(-1, Math.min(1, h[2] / (len(h) || 1)))) * 180) / Math.PI }
}
/** El cuerpo que más manda sobre `b`: el de menor órbita que lo ata; si ninguno, el que más tira de él. */
export function hostOf(b: Mass, all: readonly Mass[]): Mass | null {
  let best: Mass | null = null, a = Infinity, pull = 0, strong: Mass | null = null
  for (const c of all) {
    if (c === b || c.m <= b.m) continue
    const d = len(sub(b.p, c.p)), o = orbitOf(b, c), f = c.m / (d * d)
    if (f > pull) { pull = f; strong = c }
    // Solo cuenta si está dentro de la zona donde ese cuerpo gana a los mayores.
    const inside = all.every((k) => k === c || k === b || k.m <= c.m || d < hill(c, k) * 0.9)
    if (o.a > 0 && o.a < a && inside) { a = o.a; best = c }
  }
  return best ?? strong
}
/** Radio de Hill de `b` alrededor de `c`, en UA: hasta dónde puede retener lunas. */
export const hill = (b: Mass, c: Mass): number => len(sub(b.p, c.p)) * Math.cbrt(b.m / (3 * (c.m || 1e-30)))
/** Límite de Roche de un cuerpo fluido, en km: más cerca, se deshace. */
export const roche = (c: Mass, moon: Mass): number => 2.44 * c.r * Math.cbrt(density(c) / density(moon))
/** Densidad en g/cm³. */
export const density = (b: Pick<Mass, 'm' | 'r'>): number => (b.m * SUN_KG * 1e3) / ((4 / 3) * Math.PI * (b.r * 1e5) ** 3)
/** Gravedad en la superficie, en m/s². */
export const surfaceG = (b: Pick<Mass, 'm' | 'r'>): number => (6.6743e-11 * b.m * SUN_KG) / (b.r * 1e3) ** 2
export const escapeKms = (b: Pick<Mass, 'm' | 'r'>): number => Math.sqrt((2 * 6.6743e-11 * b.m * SUN_KG) / (b.r * 1e3)) / 1e3
/** Radio de un agujero negro de esa masa, en km. */
export const horizonKm = (m: number): number => 2.95325 * m

/** Luminosidad de una estrella de la secuencia principal, en soles. Fórmula aproximada masa-luminosidad. */
export const starLum = (m: number): number => (m < 0.43 ? 0.23 * m ** 2.3 : m < 2 ? m ** 4 : m < 55 ? 1.4 * m ** 3.5 : 32000 * m)
/** Radio aproximado de una estrella de la secuencia principal, en soles. */
export const starRadius = (m: number): number => (m < 1 ? m ** 0.8 : m ** 0.57)
/** Temperatura de la superficie a partir de luminosidad y radio en soles. */
export const starTemp = (lum: number, r: number): number => 5772 * (lum / (r * r)) ** 0.25
/** Temperatura de equilibrio, en K, con la luz de varias estrellas: sin contar el efecto invernadero. */
export const equilibrium = (stars: readonly { lum: number; d: number }[], albedo = 0.3): number => 278.6 * (stars.reduce((s, x) => s + x.lum / (x.d * x.d), 0) * (1 - albedo)) ** 0.25
/** Zona habitable aproximada para una luminosidad, en UA (límites prudentes de Kopparapu y otros, 2013, para el Sol). */
export const habitable = (lum: number): [near: number, far: number] => [0.99 * Math.sqrt(lum), 1.67 * Math.sqrt(lum)]
/** Distancia mínima estable alrededor de dos estrellas (Holman y Wiegert, 1999), en separaciones. `mu`: parte de la masa de la menor. */
export const binaryLimit = (e: number, mu: number): number => 1.6 + 5.1 * e - 2.22 * e * e + 4.12 * mu - 4.27 * e * mu - 5.09 * mu * mu + 4.61 * e * e * mu * mu

/** Posición (UA) y velocidad (UA/día) relativas al centro para una órbita dada. `q`: distancia mínima; `nu`: anomalía verdadera; ángulos en grados. */
export function stateOf(o: { q: number; e: number; i?: number; node?: number; peri?: number; nu?: number }, mu: number): { p: Vec3; v: Vec3 } {
  const D = Math.PI / 180, nu = (o.nu ?? 0) * D, P = o.q * (1 + o.e), r = P / (1 + o.e * Math.cos(nu)), h = Math.sqrt(mu / P)
  const w = (o.peri ?? 0) * D, N = (o.node ?? 0) * D, i = (o.i ?? 0) * D, cw = Math.cos(w), sw = Math.sin(w), cn = Math.cos(N), sn = Math.sin(N), ci = Math.cos(i), si = Math.sin(i)
  const turn = (x: number, y: number): Vec3 => [(cw * cn - sw * sn * ci) * x + (-sw * cn - cw * sn * ci) * y, (cw * sn + sw * cn * ci) * x + (-sw * sn + cw * cn * ci) * y, sw * si * x + cw * si * y]
  return { p: turn(r * Math.cos(nu), r * Math.sin(nu)), v: turn(-h * Math.sin(nu), h * (o.e + Math.cos(nu))) }
}
