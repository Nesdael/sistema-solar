import { DEG, type Vec3 } from './constants'

export interface OrbitalElements {
  /** Semieje mayor (unidad libre: UA o km). */
  a: number
  e: number
  /** Ángulos en grados. */
  i: number
  node: number
  peri: number
  M: number
}

export interface EpochElements extends OrbitalElements {
  epoch: number
  /** Movimiento medio en grados/día. */
  n: number
}

/** Resuelve M = E − e·sen E (radianes) por Newton-Raphson con arranque robusto. */
export function solveKepler(M: number, e: number): number {
  const tau = 2 * Math.PI
  const m = ((((M + Math.PI) % tau) + tau) % tau) - Math.PI
  let E = e < 0.8 ? m + e * Math.sin(m) : Math.PI * Math.sign(m || 1)
  for (let k = 0; k < 50; k++) {
    const d = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E))
    E -= d
    if (Math.abs(d) < 1e-12) break
  }
  return E
}

/** Posición en el plano de la eclíptica J2000 para una anomalía excéntrica dada. */
export function positionFromEccentric(el: OrbitalElements, E: number): Vec3 {
  const x = el.a * (Math.cos(E) - el.e)
  const y = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E)
  const cw = Math.cos(el.peri * DEG), sw = Math.sin(el.peri * DEG)
  const cO = Math.cos(el.node * DEG), sO = Math.sin(el.node * DEG)
  const ci = Math.cos(el.i * DEG), si = Math.sin(el.i * DEG)
  return [
    (cw * cO - sw * sO * ci) * x + (-sw * cO - cw * sO * ci) * y,
    (cw * sO + sw * cO * ci) * x + (-sw * sO + cw * cO * ci) * y,
    sw * si * x + cw * si * y,
  ]
}

export const positionFromElements = (el: OrbitalElements): Vec3 => positionFromEccentric(el, solveKepler(el.M * DEG, el.e))

export const propagate = (el: EpochElements, jd: number): OrbitalElements => ({ ...el, M: el.M + el.n * (jd - el.epoch) })

/** Rapidez orbital instantánea (vis-viva), en km/s, para una órbita heliocéntrica. */
export function visViva(rAu: number, aAu: number): number {
  const GM_AU = 887.1243 // GM☉ / 1 UA, en km²/s²
  return Math.sqrt(Math.max(0, GM_AU * (2 / rAu - 1 / aAu)))
}
