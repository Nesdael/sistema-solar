/**
 * Geometría de las regiones del sistema solar: heliosfera, puntos de Lagrange y magnetosferas.
 * Son modelos sencillos y publicados, no simulaciones. Fuentes en SCIENTIFIC_SOURCES.md.
 */
import { DEG, type Vec3 } from './constants'

const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k]
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const unit = (a: Vec3): Vec3 => scale(a, 1 / Math.hypot(...a))
const eclipticDir = (lon: number, lat: number): Vec3 => [Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG)]

/** De dónde llega el medio interestelar (IBEX, McComas et al. 2015): la proa de la heliosfera. */
export const NOSE: Vec3 = eclipticDir(255.7, 5.1)
export const FLOW_KM_S = 25.4
/** Distancia de la proa a la heliopausa, en UA. Ajustada a los cruces de las dos Voyager. */
export const PAUSE_AU = 112

/**
 * Heliopausa como semicuerpo de Parker (1961): una fuente dentro de una corriente uniforme.
 * `c` es el coseno del ángulo con la proa.
 */
export const heliopause = (c: number): number => PAUSE_AU / Math.sqrt(Math.max(1e-4, (1 + c) / 2))
/** Choque de terminación: casi redondo y algo más lejos por la cola. */
export const terminationShock = (c: number): number => 86 + 22 * (1 - c)

/** Corriente interestelar que rodea la heliopausa, desde `from` hasta salir por la cola. En UA. */
export function streamline(from: Vec3, step = 6, reach = 620): Vec3[] {
  const out: Vec3[] = [from]
  let p = from
  for (let i = 0; i < 600; i++) {
    const v = (q: Vec3): Vec3 => {
      const r = Math.hypot(...q)
      return unit(add(scale(NOSE, -1), scale(q, PAUSE_AU ** 2 / r ** 3)))
    }
    p = add(p, scale(v(add(p, scale(v(p), step / 2))), step))
    out.push(p)
    if (dot(p, NOSE) < -reach) break
  }
  return out
}

export type LPoint = 'L1' | 'L2' | 'L3' | 'L4' | 'L5'
/** Masa del cuerpo menor respecto al total del par. */
export const MASS_RATIO = { earth: 3.0404e-6, jupiter: 9.5388e-4, moon: 0.0121506 } as const

/** Distancia del cuerpo menor a L1 (`side` −1) o a L2 (+1), en fracciones de la separación. */
export function collinear(mu: number, side: 1 | -1): number {
  let g = Math.cbrt(mu / 3)
  for (let i = 0; i < 60; i++) {
    // Equilibrio entre las dos gravedades y el giro, medido desde el cuerpo menor.
    const f = (x: number): number => { const R = 1 + side * x; return (1 - mu) / R ** 2 + (side * mu) / x ** 2 - (R - mu) }
    const h = g * 1e-6, d = f(g) / ((f(g + h) - f(g - h)) / (2 * h))
    g -= d
    if (Math.abs(d) < 1e-14) break
  }
  return g
}

/** Los cinco puntos de Lagrange respecto al cuerpo principal. `next`: posición un poco después. */
export function lagrangePoints(p: Vec3, next: Vec3, mu: number): Record<LPoint, Vec3> {
  const n = unit(cross(p, next)), side = cross(n, p), c = 0.5, s = Math.sqrt(3) / 2
  return {
    L1: scale(p, 1 - collinear(mu, -1)), L2: scale(p, 1 + collinear(mu, 1)), L3: scale(p, -(1 - (7 / 12) * mu)),
    L4: add(scale(p, c), scale(side, s)), L5: add(scale(p, c), scale(side, -s)),
  }
}

export interface MagnetModel {
  /** Distancia del centro a la magnetopausa y al arco de choque hacia el Sol, en radios del planeta. */
  pause: number
  shock: number
  /** Dónde sale el polo norte magnético: inclinación respecto al eje y longitud este, en grados. */
  tilt: number
  lon: number
  /** Centro magnético respecto al del planeta, en radios: hacia el meridiano 0, hacia 90° este y hacia el norte. */
  offset: Vec3
}
export const MAGNETS: Record<string, MagnetModel> = {
  mercury: { pause: 1.45, shock: 1.96, tilt: 0, lon: 0, offset: [0, 0, 0.2] },
  earth: { pause: 10, shock: 13.5, tilt: 9.2, lon: -72.7, offset: [0, 0, 0] },
  jupiter: { pause: 75, shock: 90, tilt: 10, lon: 163.6, offset: [0, 0, 0] },
  saturn: { pause: 22, shock: 27, tilt: 0, lon: 0, offset: [0, 0, 0.037] },
  uranus: { pause: 18, shock: 23, tilt: 59, lon: 0, offset: [-0.02, 0.02, -0.31] },
  neptune: { pause: 25, shock: 34.9, tilt: 47, lon: 0, offset: [0.17, 0.46, -0.24] },
}
/** Magnetopausa en radios según el coseno del ángulo con el Sol (forma de Shue et al. 1997). */
export const magnetopause = (m: MagnetModel, c: number): number => m.pause * (2 / (1 + Math.max(c, -0.99))) ** 0.58
