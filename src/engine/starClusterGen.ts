/** Estrellas representativas de un cúmulo: ninguna corresponde a una real. */
import { blackbody } from '@/astronomy/starPhysics'
import type { StarCluster } from '@/data/starClusters'
import { rng } from './cosmosGen'

export interface ClusterStars { /** Pársecs desde el centro. */ pos: Float32Array<ArrayBuffer>; col: Float32Array<ArrayBuffer>; /** Luminosidad relativa, de 0 a 1. */ lum: Float32Array<ArrayBuffer> }
export function clusterStars(c: StarCluster, count = c.n): ClusterStars {
  const old = c.globular || c.old === true, flat = 1 - (c.flat ?? 0)
  const r = rng(c.ra * 131 + 7), pos = new Float32Array(count * 3), col = new Float32Array(count * 3), lum = new Float32Array(count), scale = c.half / 1.305, max = c.half * (c.globular ? 7 : 4)
  for (let i = 0; i < count; i++) {
    // Esfera de Plummer: densa en el centro y sin borde claro.
    let d = Infinity
    while (d > max) d = scale / Math.sqrt((r() * 0.999 + 1e-4) ** (-2 / 3) - 1)
    const u = r() * 2 - 1, f = r() * 2 * Math.PI, q = Math.sqrt(1 - u * u), side = c.twin ? (r() < 0.5 ? -0.5 : 0.5) : 0
    pos.set([d * q * Math.cos(f) + side * (c.twin?.[0] ?? 0), d * q * Math.sin(f) + side * (c.twin?.[1] ?? 0), d * u * flat + side * (c.twin?.[2] ?? 0)], i * 3)
    const m = r() ** (old ? 9 : 5)
    let temp: number
    if (old) temp = m > 0.25 ? 3700 + 1300 * r() : r() < 0.05 ? c.hot * (0.75 + 0.25 * r()) : 4300 + 1900 * r()
    // En un cúmulo joven, cuanto más luminosa, más caliente; alguna ya es una gigante fría.
    else temp = m > 0.35 && r() < 0.06 ? 3600 + 800 * r() : 3100 + (c.hot - 3100) * Math.min(1, m * 1.6) ** 0.6
    const k = blackbody(temp)
    col.set([k[0] ** 1.7, k[1] ** 1.7, k[2] ** 1.7], i * 3)
    lum[i] = m
  }
  return { pos, col, lum }
}
