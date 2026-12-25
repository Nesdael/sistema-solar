/**
 * Choque de dos galaxias con el método de los Toomre (1972): dos centros de masa que se atraen y miles de
 * estrellas sin masa propia que los siguen. Una fricción entre los centros hace que acaben por juntarse.
 */
import { rng } from './cosmosGen'

export const FRAMES = 80
export interface Crash { n: number; /** Posiciones de todas las estrellas en cada fotograma. */ frames: Float32Array[]; /** Centros en cada fotograma: seis números. */ cores: Float32Array; /** Color y tamaño de cada estrella. */ info: Float32Array }
const HALO = 0.085, STEP = 0.0028, SUB = 14

/** Aceleración hacia un centro con halo: a lo lejos, la de una masa; dentro, más suave. */
const pull = (d2: number, m: number, soft: number): number => { const q = d2 + soft; return -m / (q * Math.sqrt(q)) }

export function crash(n: number): Crash {
  const r = rng(4038), p = new Float64Array(n * 3), v = new Float64Array(n * 3), info = new Float32Array(n * 4), frames: Float32Array[] = [], cores = new Float32Array(FRAMES * 6)
  const M = [1, 0.75] as const, c = [-0.62, 0.05, -0.27, 0.8, -0.07, 0.36], w = [0.36, 0, 0.27, -0.48, 0, -0.36]
  // Cada disco, con su inclinación.
  const tilt = [[0.35, 0.2], [-0.7, 1.1]] as const
  for (let i = 0; i < n; i++) {
    const g = i < n * 0.56 ? 0 : 1, m = M[g], size = g ? 0.3 : 0.36, bulge = r() < 0.16
    const q = bulge ? 0.05 * r() ** 0.7 + 0.004 : size * Math.sqrt(0.02 + 0.98 * r()) * (0.55 + 0.45 * r()), a = r() * 2 * Math.PI, arm = bulge ? 0 : 0.32 * Math.sin(2 * (a - Math.log(q + 0.02) * 3.4))
    const th = a + arm, speed = Math.sqrt(q * q * m / (q * q + HALO * 0.35) ** 1.5), up = (r() - 0.5) * (bulge ? 0.05 : 0.014)
    const x = [Math.cos(th) * q, up, Math.sin(th) * q], u = [-Math.sin(th) * speed, 0, Math.cos(th) * speed], [i1, i2] = tilt[g]
    for (const [src, to, k] of [[x, p, c], [u, v, w]] as const) {
      const y = src[1]! * Math.cos(i1) - src[2]! * Math.sin(i1), z = src[1]! * Math.sin(i1) + src[2]! * Math.cos(i1)
      to[i * 3] = src[0]! * Math.cos(i2) - y * Math.sin(i2) + k[g * 3]!
      to[i * 3 + 1] = src[0]! * Math.sin(i2) + y * Math.cos(i2) + k[g * 3 + 1]!
      to[i * 3 + 2] = z + k[g * 3 + 2]!
    }
    // Núcleo dorado, brazos azules y nubes rosadas.
    const pink = !bulge && r() < 0.06, t = bulge ? 0 : Math.min(1, q / size)
    info.set(pink ? [1, 0.42, 0.55, 1.5] : [1 - 0.42 * t, 0.8 - 0.08 * t, 0.55 + 0.45 * t, 0.6 + r() * 0.8], i * 4)
  }
  for (let f = 0; f < FRAMES; f++) {
    frames.push(Float32Array.from(p))
    cores.set(c, f * 6)
    for (let s = 0; s < SUB; s++) {
      const dx = c[3]! - c[0]!, dy = c[4]! - c[1]!, dz = c[5]! - c[2]!, d2 = dx * dx + dy * dy + dz * dz, k = pull(d2, 1, 0.02), rub = 1.5 * Math.exp(-Math.sqrt(d2) / 0.22)
      for (let a = 0; a < 3; a++) {
        const d = [dx, dy, dz][a]!, rel = w[3 + a]! - w[a]!
        w[a]! += STEP * 2.2 * (-k * M[1] * d + rub * rel * M[1])
        w[3 + a]! += STEP * 2.2 * (k * M[0] * d - rub * rel * M[0])
      }
      for (let a = 0; a < 6; a++) c[a]! += w[a]! * STEP * 2.2
      for (let i = 0; i < n * 3; i += 3) {
        for (let g = 0; g < 2; g++) {
          const x = p[i]! - c[g * 3]!, y = p[i + 1]! - c[g * 3 + 1]!, z = p[i + 2]! - c[g * 3 + 2]!, a = pull(x * x + y * y + z * z, M[g]!, HALO * 0.35) * STEP * 2.2
          v[i]! += a * x; v[i + 1]! += a * y; v[i + 2]! += a * z
        }
        p[i]! += v[i]! * STEP * 2.2; p[i + 1]! += v[i + 1]! * STEP * 2.2; p[i + 2]! += v[i + 2]! * STEP * 2.2
      }
    }
  }
  return { n, frames, cores, info }
}
