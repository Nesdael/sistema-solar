/**
 * Giro libre de un cuerpo que se tambalea: no gira alrededor de un eje fijo, sino que su eje
 * también da vueltas en torno al momento angular. Ángulos de Euler y ecuaciones de Kaasalainen (2001).
 */
import { DEG, type Vec3 } from './constants'

export interface TumbleModel {
  /** Dirección del momento angular en la eclíptica J2000 (grados). */
  lon: number
  lat: number
  /** Período medio de precesión, en horas. */
  precessionH: number
  /** Fecha juliana de los ángulos iniciales: precesión, rotación e inclinación (grados). */
  jd: number
  phi: number
  psi: number
  theta: number
  /** Momentos de inercia menores, con el mayor igual a 1. */
  i1: number
  i2: number
}

/** Apofis: modelo de 2026 (Ďurech y otros; DAMIT). Deja de valer el 13 de abril de 2029: la marea terrestre lo cambiará. */
export const APOPHIS: TumbleModel = { lon: 246.8, lat: -87.2, precessionH: 27.3743, jd: 2456300.555, phi: 133, psi: 21, theta: 19.9, i1: 0.607, i2: 0.9724 }

/** ʻOumuamua: disco de 115 × 111 × 19 m (Mashchenko 2019) que se tambalea. Orientación e inclinación, ilustrativas. */
export const OUMUAMUA: TumbleModel = { lon: 60, lat: 35, precessionH: 8.67, jd: 2458051.5, phi: 0, psi: 0, theta: 52, i1: 0.496, i2: 0.532 }

type Angles = readonly [phi: number, theta: number, psi: number]
const TAU = Math.PI * 2, STEPS = 720

/** Un ciclo completo de rotación tabulado; el movimiento se repite, girado, en cada ciclo. */
export class Tumble {
  /** Duración de una vuelta sobre el eje corto, en horas. */
  readonly rotationH: number
  private readonly table: Angles[]
  private readonly turn: number
  private readonly basis: readonly [Vec3, Vec3, Vec3]

  constructor(private readonly m: TumbleModel) {
    const { i1, i2 } = m
    // Tiempo en unidades de 1/L: el módulo del momento angular se ajusta después al período de precesión.
    const rate = ([, th, ps]: Angles): Angles => {
      const s = Math.sin(ps), c = Math.cos(ps), dPhi = (s * s) / i1 + (c * c) / i2
      return [dPhi, (1 / i1 - 1 / i2) * Math.sin(th) * s * c, Math.cos(th) * (1 - dPhi)]
    }
    const step = (a: Angles, h: number): Angles => {
      const add = (d: Angles, k: number): Angles => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k]
      const k1 = rate(a), k2 = rate(add(k1, h / 2)), k3 = rate(add(k2, h / 2)), k4 = rate(add(k3, h))
      return [0, 1, 2].map((i) => a[i]! + (h / 6) * (k1[i]! + 2 * k2[i]! + 2 * k3[i]! + k4[i]!)) as unknown as Angles
    }
    const start: Angles = [m.phi * DEG, m.theta * DEG, m.psi * DEG]
    let a = start, t = 0
    const h = 0.05
    for (;;) {
      const b = step(a, h)
      if (Math.abs(b[2] - start[2]) >= TAU) {
        t += (h * (TAU - Math.abs(a[2] - start[2]))) / Math.abs(b[2] - a[2])
        break
      }
      a = b
      t += h
    }
    this.table = [start]
    for (let i = 0; i < STEPS; i++) this.table.push(step(this.table[i]!, t / STEPS))
    this.turn = this.table[STEPS]![0] - start[0]
    this.rotationH = (m.precessionH * this.turn) / TAU
    const l = m.lon * DEG, b = m.lat * DEG, cl = Math.cos(l), sl = Math.sin(l), sb = Math.sin(b), cb = Math.cos(b)
    this.basis = [[cl * sb, sl * sb, -cb], [-sl, cl, 0], [cl * cb, sl * cb, sb]]
  }

  /** Ejes largo y corto del cuerpo, en la eclíptica J2000. */
  axes(jd: number): { long: Vec3; short: Vec3 } {
    const c = ((jd - this.m.jd) * 24) / this.rotationH, n = Math.floor(c), x = (c - n) * STEPS, i = Math.min(STEPS - 1, Math.floor(x)), f = x - i
    const p = this.table[i]!, q = this.table[i + 1]!
    const phi = p[0] + (q[0] - p[0]) * f + n * this.turn, th = p[1] + (q[1] - p[1]) * f, ps = p[2] + (q[2] - p[2]) * f
    const cf = Math.cos(phi), sf = Math.sin(phi), ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(ps), sp = Math.sin(ps)
    return { long: this.world([cf * cp - sf * ct * sp, sf * cp + cf * ct * sp, st * sp]), short: this.world([sf * st, -cf * st, ct]) }
  }

  private world(v: Vec3): Vec3 {
    const [x, y, z] = this.basis
    return [0, 1, 2].map((k) => v[0] * x[k]! + v[1] * y[k]! + v[2] * z[k]!) as unknown as Vec3
  }
}
