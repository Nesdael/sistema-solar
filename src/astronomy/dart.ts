/** Trayectoria final de DART hacia Dimorphos, el 26 de septiembre de 2022 (JPL Horizons, solución dart_v04). */
import type { Vec3 } from './constants'
import { orbitChange, relativePosition } from './ephemeris'
import { poleFrame, ROTATION } from './rotation'

export const DART_IMPACT = orbitChange('dimorphos')!
/** Velocidad respecto a Didymos, en km/s, eclíptica J2000. En la última hora apenas cambia. */
export const DART_VELOCITY: Vec3 = [3.573407, -4.996657, 0.142886]
export const DART_SPEED = Math.hypot(...DART_VELOCITY)

/** Dirección, desde el centro de Dimorphos, del punto golpeado: ejes X hacia Didymos y Z hacia el polo. */
export function impactSite(): Vec3 {
  const r = relativePosition('dimorphos', DART_IMPACT - 1e-6)!, d = Math.hypot(...r)
  const x: Vec3 = [-r[0] / d, -r[1] / d, -r[2] / d], pole = poleFrame(ROTATION.didymos!).pole
  const y: Vec3 = [pole[1] * x[2] - pole[2] * x[1], pole[2] * x[0] - pole[0] * x[2], pole[0] * x[1] - pole[1] * x[0]]
  const on = (a: Vec3): number => -(a[0] * DART_VELOCITY[0] + a[1] * DART_VELOCITY[1] + a[2] * DART_VELOCITY[2]) / DART_SPEED
  return [on(x), on(y), on(pole)]
}
/** Kilómetros que faltan para el choque en una fecha. */
export const dartDistance = (jd: number): number => (DART_IMPACT - jd) * 86400 * DART_SPEED
/** Período de Dimorphos en horas, antes y después. */
export const PERIOD_H = [11.9215, 11.3677] as const
