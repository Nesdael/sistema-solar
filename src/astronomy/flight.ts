/** Cálculos de vuelo: órbitas circulares, rodeos y regreso. Puro, sin escena. */
import type { Vec3 } from './constants'

const G_KM = 6.6743e-20

/** Velocidad (km/s) y duración (horas) de una órbita circular. */
export function circularOrbit(massKg: number, radiusKm: number, altKm: number): { speed: number; hours: number } {
  const r = radiusKm + altKm, speed = Math.sqrt((G_KM * massKg) / r)
  return { speed, hours: (2 * Math.PI * r) / speed / 3600 }
}

export interface Ball { c: Vec3; r: number }
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const add = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]

/**
 * Hacia dónde apuntar para ir de `from` a `to` sin atravesar ninguna esfera: la más cercana que
 * corta el camino se rodea por el lado por el que ya se pasa. Devuelve un vector unitario.
 */
export function heading(from: Vec3, to: Vec3, balls: readonly Ball[]): Vec3 {
  const d = add(to, from, -1), L = Math.hypot(...d) || 1, u: Vec3 = [d[0] / L, d[1] / L, d[2] / L]
  let first = Infinity, out = u
  for (const b of balls) {
    const c = add(b.c, from, -1), along = dot(c, u), dist = Math.hypot(...c)
    if (along <= 0 || along >= L || along - b.r > first) continue
    const near = add(c, u, -along), miss = Math.hypot(...near)
    if (miss >= b.r) continue
    first = along - b.r
    // Punto del borde por el que pasar; si se va derecho al centro, cualquier lado sirve.
    const side: Vec3 = miss > b.r * 1e-3 ? [-near[0] / miss, -near[1] / miss, -near[2] / miss] : Math.abs(u[1]) < 0.9 ? norm([-u[0] * u[1], 1 - u[1] * u[1], -u[2] * u[1]]) : [1, 0, 0]
    const reach = Math.max(b.r * 1.15, dist < b.r * 1.15 ? b.r * 2 : 0)
    out = norm(add(c, side, reach))
  }
  return out
}
const norm = (a: Vec3): Vec3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }

/** Rapidez con la que se puede ir para frenar a tiempo con una desaceleración dada. */
export const brakeSpeed = (gap: number, decel: number): number => Math.sqrt(2 * decel * Math.max(0, gap))
