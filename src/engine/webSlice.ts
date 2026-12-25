/** Rebanada de red cósmica para la lámina «Evolución»: aproximación de Zeldóvich en dos dimensiones. Es un modelo, no un mapa. */
import { rng } from './cosmosGen'

export interface WebSlice { /** Posición inicial y desplazamiento de hoy, de 0 a 1: x, y, dx, dy. */ pts: Float32Array; /** Cuántos vecinos tiene hoy cada punto, de 0 a 1. */ crowd: Float32Array; n: number }
export function webSlice(n: number, seed = 1933): WebSlice {
  const r = rng(seed), waves: [kx: number, ky: number, amp: number, phase: number][] = [], TAU = 2 * Math.PI
  for (let kx = -11; kx <= 11; kx++) for (let ky = 0; ky <= 11; ky++) {
    const k = Math.hypot(kx, ky)
    if (k === 0 || k > 11 || (ky === 0 && kx < 0)) continue
    // Las ondas largas pesan más, como en el universo.
    waves.push([kx, ky, (Math.sqrt(-2 * Math.log(1 - r())) / k ** 1.5) * 0.0136, r() * TAU])
  }
  const pts = new Float32Array(n * n * 4), crowd = new Float32Array(n * n), m = 48, cell = new Uint16Array(m * m), wrap = (v: number): number => ((v % 1) + 1) % 1
  const at = (i: number): number => Math.min(m - 1, Math.floor(wrap(pts[i * 4 + 1]! + pts[i * 4 + 3]!) * m)) * m + Math.min(m - 1, Math.floor(wrap(pts[i * 4]! + pts[i * 4 + 2]!) * m))
  for (let i = 0; i < n * n; i++) {
    const x = ((i % n) + 0.5 + (r() - 0.5) * 0.6) / n, y = (Math.floor(i / n) + 0.5 + (r() - 0.5) * 0.6) / n
    let dx = 0, dy = 0
    for (const [kx, ky, a, p] of waves) { const s = Math.sin(TAU * (kx * x + ky * y) + p) * a, k = Math.hypot(kx, ky); dx += (kx / k) * s; dy += (ky / k) * s }
    pts.set([x, y, dx, dy], i * 4)
    cell[at(i)]!++
  }
  // Recuento suavizado entre casillas vecinas, para que no se noten los cuadros.
  const mean = (n * n) / (m * m), near = (x: number, y: number): number => cell[((y + m) % m) * m + ((x + m) % m)]!
  for (let i = 0; i < n * n; i++) {
    const u = wrap(pts[i * 4]! + pts[i * 4 + 2]!) * m - 0.5, v = wrap(pts[i * 4 + 1]! + pts[i * 4 + 3]!) * m - 0.5, a = Math.floor(u), b = Math.floor(v), p = u - a, q = v - b
    crowd[i] = Math.min(1, ((near(a, b) * (1 - p) + near(a + 1, b) * p) * (1 - q) + (near(a, b + 1) * (1 - p) + near(a + 1, b + 1) * p) * q) / mean / 4)
  }
  return { pts, crowd, n }
}
