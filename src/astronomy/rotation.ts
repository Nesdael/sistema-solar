/**
 * Orientación de los polos y rotación según el IAU Working Group on Cartographic
 * Coordinates and Rotational Elements (Archinal et al. 2018), términos lineales.
 */
import { AU_KM, DEG, J2000, OBLIQUITY, type Vec3 } from './constants'

export interface RotationModel {
  /** Ascensión recta y declinación del polo norte (grados, ICRF). */
  ra: number
  dec: number
  /** Meridiano principal en J2000 y su tasa (grados, grados/día). */
  w0: number
  w1: number
}

export const ROTATION: Record<string, RotationModel> = {
  sun: { ra: 286.13, dec: 63.87, w0: 84.176, w1: 14.1844 },
  mercury: { ra: 281.0103, dec: 61.4155, w0: 329.5988, w1: 6.1385108 },
  venus: { ra: 272.76, dec: 67.16, w0: 160.2, w1: -1.4813688 },
  earth: { ra: 0, dec: 90, w0: 190.147, w1: 360.9856235 },
  mars: { ra: 317.68143, dec: 52.8865, w0: 176.63, w1: 350.89198226 },
  jupiter: { ra: 268.056595, dec: 64.495303, w0: 284.95, w1: 870.536 },
  saturn: { ra: 40.589, dec: 83.537, w0: 38.9, w1: 810.7939024 },
  uranus: { ra: 257.311, dec: -15.175, w0: 203.81, w1: -501.1600928 },
  neptune: { ra: 299.36, dec: 43.46, w0: 249.978, w1: 541.1397757 },
  pluto: { ra: 132.993, dec: -6.163, w0: 302.695, w1: 56.3625225 },
  ceres: { ra: 291.418, dec: 66.764, w0: 170.65, w1: 952.1532 },
  // Eris gira a la vez que Dysnomia: su polo es el de la órbita de la luna. El meridiano de origen es arbitrario.
  eris: { ra: 36.157, dec: 44.486, w0: 0, w1: 360 / 15.785899 },
  // Polo del anillo (Ortiz y otros 2017), que coincide con el de la órbita de Hiʻiaka.
  haumea: { ra: 282.9, dec: -9.7, w0: 0, w1: 360 / (3.915341 / 24) },
  // Supuesto: el polo de la órbita de su luna, que tampoco se conoce del todo.
  makemake: { ra: 271.025, dec: -8.436, w0: 0, w1: 360 / (22.8266 / 24) },
  vesta: { ra: 309.031, dec: 42.235, w0: 285.39, w1: 1617.3329428 },
  eros: { ra: 11.35, dec: 17.22, w0: 326.07, w1: 1639.38864745 },
  bennu: { ra: 85.65, dec: -60.17, w0: 140.63, w1: 2011.2 },
  // Meridiano de origen arbitrario en Ryugu. Didymos: solución de la misión DART. Pallas y Psyche: DAMIT.
  ryugu: { ra: 96.3956, dec: -66.3937, w0: 0, w1: 360 / (7.63262 / 24) },
  didymos: { ra: 69.3269, dec: -72.7246, w0: 0, w1: 360 / (2.26 / 24) },
  pallas: { ra: 44, dec: 1, w0: 41.7, w1: 1105.818241 },
  psyche: { ra: 37, dec: 4, w0: 267.8, w1: 2059.129427 },
  // 67P: polo de JPL y giro de antes del perihelio de 2015; el meridiano de origen es arbitrario.
  churyumov: { ra: 69.3, dec: 64.1, w0: 0, w1: 360 / (12.4041 / 24) },
  itokawa: { ra: 90.53, dec: -66.3, w0: 0, w1: 712.143 },
}

/** Vector del ecuador J2000 → eclíptica J2000. */
export function equatorialToEcliptic([x, y, z]: Vec3): Vec3 {
  const c = Math.cos(OBLIQUITY), s = Math.sin(OBLIQUITY)
  return [x, c * y + s * z, -s * y + c * z]
}

export function radecToEcliptic(raDeg: number, decDeg: number): Vec3 {
  const a = raDeg * DEG, d = decDeg * DEG
  return equatorialToEcliptic([Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)])
}

/** Polo norte y nodo del ecuador del cuerpo, en eclíptica J2000. */
export function poleFrame(m: RotationModel): { pole: Vec3; node: Vec3 } {
  return { pole: radecToEcliptic(m.ra, m.dec), node: radecToEcliptic(m.ra + 90, 0) }
}

export const meridianAngle = (m: RotationModel, jd: number): number => (m.w0 + m.w1 * (jd - J2000)) * DEG

/** Punto de la superficie de un planeta en una fecha, respecto a su centro: UA, eclíptica J2000. */
const SURFACE_KM: Record<string, number> = { earth: 6378.137, mars: 3389.5 }
export function surfaceRel(id: string, lonDeg: number, latDeg: number, jd: number): Vec3 | null {
  const m = ROTATION[id], km = SURFACE_KM[id]
  if (!m || !km) return null
  const { pole, node } = poleFrame(m)
  return onSphere(pole, node, meridianAngle(m, jd) + lonDeg * DEG, latDeg * DEG, km / AU_KM)
}
/** Punto a una longitud `a` contada desde `x`, sobre un ecuador perpendicular a `pole`. */
export function onSphere(pole: Vec3, x: Vec3, a: number, lat: number, r: number): Vec3 {
  const y: Vec3 = [pole[1] * x[2] - pole[2] * x[1], pole[2] * x[0] - pole[0] * x[2], pole[0] * x[1] - pole[1] * x[0]]
  const c = Math.cos(lat) * Math.cos(a), s = Math.cos(lat) * Math.sin(a), z = Math.sin(lat)
  return [0, 1, 2].map((k) => r * (c * x[k]! + s * y[k]! + z * pole[k]!)) as unknown as Vec3
}
