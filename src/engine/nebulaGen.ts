/**
 * Forma de cada nebulosa en un cubo de densidades. Ejes: X a la derecha, Y arriba y Z hacia la Tierra, de -1 a 1,
 * tal como se ven en las fotos. La profundidad es una interpretación: casi nunca está medida.
 * Con la misma semilla sale siempre igual. Sin Three: se ejecuta en `cosmos.worker.ts`.
 */
import { rng } from './cosmosGen'

export const NEBULA_IDS = ['orion', 'eagle', 'pillars', 'crab', 'helix', 'horsehead', 'carina', 'tarantula', 'ring', 'lagoon', 'trifid', 'bubble', 'veil', 'rosette', 'catseye'] as const
export type NebulaId = (typeof NEBULA_IDS)[number]
type P = readonly [number, number, number]
/** Gas principal (hidrógeno), gas secundario (oxígeno, sincrotrón o luz reflejada) y polvo. */
type Mix = [a: number, b: number, dust: number]
interface Shape {
  seed: number
  /** De dónde llega la luz y hasta dónde alcanza. Sin ella, el gas brilla por igual y no hay sombras. */
  lamp?: P
  reach?: number
  /** Cuánto tapa el polvo la luz de la lámpara. */
  shade?: number
  at: (x: number, y: number, z: number, n: Noise, out: Mix) => void
}
interface Noise {
  /** Ruido por capas: suave, de 0 a 1. */
  f: (x: number, y: number, z: number, octaves: number) => number
  /** Láminas: cerca de 1 donde el ruido pasa por su valor medio. Vistas de canto parecen hilos, como en las nebulosas de verdad. */
  r: (x: number, y: number, z: number, octaves: number) => number
}

const clamp = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x)
const ss = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const bell = (x: number, w: number): number => Math.exp(-(x * x) / (w * w))
const len = Math.hypot
/** Distancia a un tramo que cambia de grosor. */
function limb(x: number, y: number, z: number, a: P, b: P, ra: number, rb: number): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz))
  return len(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - (ra + (rb - ra) * t)
}

const N = 64, M = N - 1
/** Ruido periódico sobre una rejilla de 64³. */
export function lattice(seed: number): Noise & { raw: (x: number, y: number, z: number) => number } {
  const r = rng(seed), g = new Float32Array(N ** 3).map(() => r())
  const raw = (x: number, y: number, z: number): number => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k
    const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w)
    const x0 = i & M, x1 = (i + 1) & M, y0 = (j & M) * N, y1 = ((j + 1) & M) * N, z0 = (k & M) * N * N, z1 = ((k + 1) & M) * N * N
    const p = g[x0 + y0 + z0]! * (1 - a) + g[x1 + y0 + z0]! * a, q = g[x0 + y1 + z0]! * (1 - a) + g[x1 + y1 + z0]! * a
    const s = g[x0 + y0 + z1]! * (1 - a) + g[x1 + y0 + z1]! * a, t = g[x0 + y1 + z1]! * (1 - a) + g[x1 + y1 + z1]! * a
    return (p * (1 - b) + q * b) * (1 - c) + (s * (1 - b) + t * b) * c
  }
  const sum = (x: number, y: number, z: number, octaves: number): number => {
    let s = 0, w = 0, a = 1
    for (let o = 0; o < octaves; o++) {
      s += a * raw(x, y, z)
      w += a
      a *= 0.52
      // Cada capa se desplaza para que las rejillas no coincidan.
      const t = x * 2.03 + 7.1; x = y * 2.03 + 3.7; y = z * 2.03 + 11.3; z = t
    }
    return s / w
  }
  return { raw, f: (x, y, z, o) => clamp((sum(x + 31, y + 17, z + 5, o) - 0.5) * 1.75 + 0.5), r: (x, y, z, o) => bell(sum(x + 9, y + 41, z + 23, o) - 0.5, 0.05) }
}

/** Pilares: base, cabeza y grosor. */
const PILLARS: readonly [P, P, number, number][] = [
  [[-0.72, -1.15, -0.05], [-0.6, 0.45, 0], 0.2, 0.15], [[-0.6, 0.45, 0], [-0.42, 0.68, 0.06], 0.14, 0.11],
  [[0.12, -1.15, 0.2], [0.17, -0.1, 0.16], 0.19, 0.12], [[0.17, -0.1, 0.16], [0.26, 0.27, 0.12], 0.11, 0.05],
  [[0.75, -1.1, -0.15], [0.66, -0.5, -0.18], 0.12, 0.075], [[0.66, -0.5, -0.18], [0.68, -0.27, -0.2], 0.07, 0.055],
  [[0.3, -0.72, 0], [0.62, -0.6, -0.12], 0.05, 0.04], [[-0.5, -0.75, 0.05], [-0.36, -0.42, 0.08], 0.09, 0.035],
]

export const SHAPES: Record<NebulaId, Shape> = {
  // Cavidad abierta hacia la Tierra, con el Trapecio delante de la pared del fondo.
  orion: { seed: 42, lamp: [-0.1, 0.17, 0.03], reach: 0.38, shade: 5, at: (x, y, z, n, o) => {
    const big = n.f(x * 1.1, y * 1.1, z * 1.1, 2) - 0.5, w = n.f(x * 2.1, y * 2.1, z * 2.1, 4), cx = x - 0.06, cy = y + 0.1, rho = len(cx, cy * 1.08) + big * 0.55 + (w - 0.5) * 0.2, fil = n.r(x * 2.1 + w * 0.5, y * 2.1, z * 2.1, 4)
    const wall = -0.4 + 0.75 * rho * rho + (w - 0.5) * 0.6, core = len(x + 0.1, y - 0.17, z - 0.03)
    const sheet = bell(z - wall, 0.13) * ss(0.92, 0.45, rho) * (0.1 + fil * 1.2), rim = bell(rho - 0.7, 0.035) * ss(-0.4, 0, z) * ss(0.7, 0.3, z) * ss(-0.35, 0.6, x - y * 0.5)
    const m43 = ss(0.17, 0.03, len(x + 0.46, y - 0.62, z) + (w - 0.5) * 0.14)
    o[0] = sheet * 0.95 + rim * 0.5 * (0.3 + w) + m43 * 0.5
    o[1] = (sheet * 1.1 + 0.03 * w) * bell(core, 0.4)
    const lane = ss(0.06, -0.05, limb(x, y, z, [-0.98, 0.34, 0.12], [-0.27, 0.3, 0.1], 0.13, 0.03) + (w - 0.5) * 0.3), gap = ss(0.04, -0.03, limb(x, y, z, [-0.62, 0.5, 0.12], [-0.25, 0.42, 0.1], 0.05, 0.02) + (w - 0.5) * 0.2)
    o[2] = clamp(ss(0.02, 0.2, wall - z) * (0.15 + 0.4 * w) * ss(0.95, 0.6, rho) + lane * 0.8 + gap * 0.7 + bell(z - wall, 0.12) * fil * 0.1)
  } },
  // Cavidad con un cúmulo, alas de gas y los pilares saliendo de la nube de abajo.
  eagle: { seed: 16, lamp: [0.12, 0.22, 0.05], reach: 0.6, shade: 6, at: (x, y, z, n, o) => {
    const big = n.f(x * 1.2, y * 1.2, z * 1.2, 2) - 0.5, w = n.f(x * 2.3, y * 2.3, z * 2.3, 4), g = n.r(x * 2.4, y * 2.4 + w * 0.5, z * 2.4, 4)
    const wing = Math.min(len((x + 0.36) * 0.95, (y - 0.12 - x * 0.12) * 1.8, z * 1.4), len((x - 0.42) * 1.05, (y - 0.2) * 1.6, z * 1.4), len((x - 0.05) * 1.5, (y + 0.3) * 1, z * 1.4))
    const body = ss(0.7, 0.2, wing + big * 0.6 + (w - 0.5) * 0.35), hole = ss(0.05, 0.26, len(x - 0.12, (y - 0.2) * 1.1, z - 0.1) + (w - 0.5) * 0.2)
    o[0] = body * hole * (0.05 + g * 0.85)
    o[1] = body * (0.05 + g * 0.5) * bell(len(x - 0.1, y - 0.05, z), 0.42)
    let d = 9
    for (const [a, b, ra, rb] of PILLARS) d = Math.min(d, limb(x, y, z, [a[0] * 0.13 + 0.02, a[1] * 0.2 - 0.12, a[2] * 0.2 + 0.05], [b[0] * 0.13 + 0.02, b[1] * 0.2 - 0.12, b[2] * 0.2 + 0.05], ra * 0.15, rb * 0.15))
    const spire = limb(x, y, z, [-0.62, -0.02, 0.1], [-0.3, 0.1, 0.08], 0.045, 0.012), notch = len((x - 0.02) * 1.6, y - 0.62, z) - 0.2 + (w - 0.5) * 0.4
    o[2] = clamp(ss(0.02, -0.02, Math.min(d, spire) + (w - 0.5) * 0.05) + ss(0.66, 0.82, w) * body * 0.4 + ss(0.06, -0.08, notch) * 0.5)
  } },
  pillars: { seed: 95, lamp: [0.35, 1.9, 0.7], reach: 3, shade: 9, at: (x, y, z, n, o) => {
    const w = n.f(x * 2.6, y * 1.5, z * 2.6, 5), v = n.f(x * 6 + 3, y * 3, z * 6, 4), g = n.r(x * 3, y * 1.6, z * 3, 4)
    let d = 9
    for (const [a, b, ra, rb] of PILLARS) d = Math.min(d, limb(x, y, z, a, b, ra, rb))
    d = Math.min(d, y + 0.98 - 0.16 * Math.cos(x * 3 + 0.5)) + (w - 0.5) * 0.2 + (v - 0.5) * 0.1
    const edge = ss(1, 0.7, len(x * 0.92, z)) * ss(-1, -0.8, y)
    o[2] = ss(0.01, -0.03, d) * edge * (0.7 + 0.3 * v)
    // Piel ionizada, que se evapora hacia la luz.
    o[0] = (bell(d - 0.01, 0.02) * 0.9 + 0.1 * Math.exp(-Math.max(d, 0) * 10) * ss(0, 0.03, d)) * edge * (0.35 + v * 0.8)
    o[1] = (0.03 + 0.05 * w + 0.05 * g) * ss(1, 0.3, len(x * 0.95, y * 0.85, z))
  } },
  // Filamentos de la estrella que estalló, alrededor del resplandor que alimenta el púlsar.
  crab: { seed: 1054, at: (x, y, z, n, o) => {
    const u = (x * 0.84 + y * 0.54) / 0.95, v = (y * 0.84 - x * 0.54) / 0.68, q = z / 0.7, w = n.f(x * 2.6, y * 2.6, z * 2.6, 3), r = len(u, v, q) + (w - 0.5) * 0.45
    // Donde se cruzan dos láminas queda un filamento.
    const a = n.r(x * 2.4 + w * 0.4, y * 2.4, z * 2.4, 3), b = n.r(z * 2.7 + 9, x * 2.7, y * 2.7 + w * 0.4, 3), web = a * b, fine = n.r(x * 5, y * 5, z * 5, 3) * n.r(y * 5 + 4, z * 5, x * 5, 3)
    o[0] = ss(0.98, 0.86, r) * ss(0.25, 0.7, r) * (web * 1.3 + fine * 0.7 + a * 0.05) + ss(0.7, 0.2, r) * web * 0.8
    o[1] = ss(0.9, 0.1, r) * (0.05 + 0.07 * w) + ss(1, 0.85, r) * ss(0.4, 0.8, r) * fine * 0.4
    o[2] = ss(1, 0.85, r) * web * web * 0.5
  } },
  // Dos anillos inclinados entre sí; el interior, lleno de oxígeno. Nudos con cola que apuntan hacia fuera.
  helix: { seed: 7293, at: (x, y, z, n, o) => {
    const w = n.f(x * 2.5, y * 2.5, z * 2.5, 4), a = x * 0.94 - z * 0.34, c = x * 0.34 + z * 0.94, R = len(a, y * 1.06), T = Math.atan2(y, a)
    const ray = n.r(Math.cos(T) * 9, Math.sin(T) * 9, R * 1.6, 3), ring = bell(len((R - 0.47) / 1.05, c * 0.8) + (w - 0.5) * 0.12, 0.15)
    // Segundo anillo, más ancho y girado.
    const c2 = y * 0.55 + z * 0.8, b2 = y * 0.83 - z * 0.55, R2 = len(x * 0.95, b2), outer = bell(len(R2 - 0.72, c2 * 0.9) + (w - 0.5) * 0.2, 0.13)
    o[0] = ring * (0.2 + ray * 0.6) * ss(0.26, 0.5, R) * 1.1 + outer * (0.05 + ray * 0.22) + 0.02 * ss(0.95, 0.5, len(x, y, z)) * w
    o[1] = bell(len(R / 0.44, c / 0.42), 0.85) * (0.12 + 0.07 * w) + ring * ss(0.52, 0.32, R) * 0.4
    o[2] = ring * ray ** 2 * 0.1 * ss(0.3, 0.4, R)
  } },
  // Una nube fría a contraluz del telón de hidrógeno que enciende Sigma Orionis.
  horsehead: { seed: 33, lamp: [0.1, 2.4, -0.4], reach: 4, shade: 5, at: (x, y, z, n, o) => {
    const w = n.f(x * 2.5, y * 2.5, z * 2.5, 5), v = n.f(x * 6, y * 6, z * 6, 3), k = (w - 0.5) * 0.2 + (v - 0.5) * 0.07
    const L = (a: P, b: P, ra: number, rb: number): number => limb(x, y, z, a, b, ra, rb)
    const head = Math.min(L([0.05, -0.75, 0], [0.14, 0, 0], 0.27, 0.15), L([0.14, 0, 0], [0.08, 0.36, 0], 0.15, 0.13), L([0.06, 0.38, 0.02], [-0.32, 0.26, 0.05], 0.13, 0.06), L([-0.05, 0.42, 0], [-0.14, 0.53, 0], 0.07, 0.025))
    const bank = y + 0.5 - 0.1 * Math.sin(x * 2.4 + 0.6) + 0.35 * Math.abs(z), d = Math.min(head + k, bank + k * 1.8), edge = ss(1, 0.6, len(x, z)) * ss(-1, -0.7, y)
    o[2] = ss(0.03, -0.07, d) * 0.95 * edge
    const streak = n.f(x * 7, y * 0.7, z * 2, 3), veil = bell(z + 0.72, 0.13) * ss(1, 0.35, len(x, y * 0.85)) * (0.3 + 0.45 * streak)
    o[0] = veil * ss(-0.9, 0.1, y) + bell(d - 0.015, 0.03) * 0.3 * edge * ss(-0.7, 0.3, y)
    o[1] = bell(d, 0.07) * 0.09 * edge
  } },
  // Varios huecos soplados por cúmulos y una banda de polvo en V.
  carina: { seed: 3372, lamp: [-0.06, 0.02, 0.04], reach: 0.7, shade: 4, at: (x, y, z, n, o) => {
    const big = n.f(x * 1.2, y * 1.2, z * 1.2, 2) - 0.5, w = n.f(x * 2, y * 2, z * 2, 5), g = n.r(x * 2.1 + w * 0.5, y * 2.1, z * 2.1, 4), q = (w - 0.5) * 0.4 + big * 0.55
    const lobe = Math.min(len(x + 0.12, y - 0.12, z * 1.2) - 0.42, len(x - 0.42, y + 0.05, z * 1.2 + 0.1) - 0.36, len(x + 0.35, y + 0.35, z * 1.2) - 0.32, len(x - 0.16, y - 0.6, z * 1.3) - 0.28)
    const body = ss(0.12, -0.22, lobe + q), shell = bell(len(x - 0.4, y + 0.1, z) - 0.34 + q * 0.3, 0.025) + bell(len(x - 0.1, y - 0.55, z) - 0.3 + q * 0.3, 0.025)
    o[0] = body * (0.03 + g * 0.9) + shell * (0.15 + g) * 0.45
    o[1] = body * (0.03 + g * 0.6) * bell(len(x + 0.1, y - 0.1, z), 0.34)
    const v1 = limb(x, y, z, [-0.62, 0.1, 0.18], [-0.02, -0.1, 0.12], 0.06, 0.03), v2 = limb(x, y, z, [-0.02, -0.1, 0.12], [0.4, 0.3, 0.2], 0.035, 0.04), v3 = limb(x, y, z, [-0.04, -0.12, 0.12], [-0.08, -0.62, 0.2], 0.03, 0.03)
    o[2] = clamp(ss(0.04, -0.03, Math.min(v1, v2, v3) + (w - 0.5) * 0.24) * 0.8 + ss(0.68, 0.82, w) * body * 0.4)
  } },
  // Cavidades enormes alrededor del cúmulo R136, con paredes en forma de patas.
  tarantula: { seed: 2070, lamp: [0.1, -0.03, 0.05], reach: 0.5, shade: 3.5, at: (x, y, z, n, o) => {
    const big = n.f(x * 1.2, y * 1.2, z * 1.2, 2) - 0.5, w = n.f(x * 2.2, y * 2.2, z * 2.2, 4), q = (w - 0.5) * 0.3, g = n.r(x * 2 + w * 0.4, y * 2, z * 2, 4)
    const s1 = len(x - 0.1, y + 0.04, z * 0.6) - 0.24 + q, s2 = len(x + 0.27, y - 0.02, z * 0.6 - 0.1) - 0.19 + q, s3 = len(x - 0.42, y - 0.3, z) - 0.24 + q, s4 = len(x + 0.2, y + 0.45, z) - 0.22 + q, s5 = len(x + 0.1, y - 0.42, z) - 0.17 + q
    const near = Math.min(s1, s2, s3, s4, s5), wall = bell(near - 0.03, 0.04), r = len(x * 0.9, y * 1.1, z * 1.2) + big * 0.6 + q
    o[0] = (wall * (0.12 + g) + ss(0, 0.1, near) * (0.015 + g * 0.6)) * ss(0.95, 0.25, r)
    o[1] = (wall * (0.1 + 0.5 * g) + 0.15 * g * ss(0, 0.1, near)) * bell(r, 0.45)
    o[2] = clamp(wall * g * 0.35 * ss(0.9, 0.5, r) + ss(0.66, 0.8, w) * ss(0.95, 0.4, r) * ss(0, 0.1, near) * 0.4)
  } },
  // Barril de gas visto por la boca, con cientos de arcos y radios tenues por fuera.
  ring: { seed: 57, at: (x, y, z, n, o) => {
    const a = x * 0.96 + y * 0.28, b = (y * 0.96 - x * 0.28) * 1.28, w = n.f(x * 3, y * 3, z * 3, 4), R = len(a, b), T = Math.atan2(b, a), r = len(a, b, z * 0.62)
    const spoke = n.r(Math.cos(T) * 12, Math.sin(T) * 12, z * 2, 2), knot = n.r(x * 9, y * 9, z * 9, 3), k = (w - 0.5) * 0.08
    const wall = bell(R - 0.5 + z * z * 0.25 + k, 0.085) * ss(0.85, 0.5, Math.abs(z)), rim = bell(R - 0.6 + z * z * 0.25 + k, 0.045) * ss(0.8, 0.5, Math.abs(z))
    o[0] = wall * (0.14 + knot * 0.35) + rim * (0.25 + knot * 0.55) + ss(0.98, 0.55, r) * ss(0.5, 0.66, R) * spoke * 0.07
    o[1] = ss(0.56, 0.3, R + k) * ss(0.75, 0.3, Math.abs(z)) * (0.13 + 0.08 * w) + wall * 0.24
    o[2] = wall * knot ** 2 * 0.1
  } },
  // Gran nube con una región muy brillante, la laguna oscura que la cruza y glóbulos.
  lagoon: { seed: 8, lamp: [0.12, -0.02, 0.1], reach: 0.6, shade: 5, at: (x, y, z, n, o) => {
    const big = n.f(x * 1.2, y * 1.2, z * 1.2, 2) - 0.5, w = n.f(x * 2.2, y * 2.2, z * 2.2, 5), g = n.r(x * 2.2, y * 2.2 + w * 0.5, z * 2.2, 4), r = len(x * 0.88, y * 1.4, z * 1.5) + big * 0.6, body = ss(0.85, 0.2, r + (w - 0.5) * 0.4)
    const glass = bell(len(x - 0.2, y + 0.06, z - 0.02), 0.1)
    o[0] = body * (0.04 + g * 0.8) + glass * 0.35 * (0.3 + g)
    o[1] = body * (0.02 + g * 0.4) * bell(len(x - 0.14, y, z), 0.34) + glass * 0.3
    const lane = limb(x, y, z, [-0.3, 0.5, 0.22], [-0.02, -0.5, 0.2], 0.035, 0.03), glob = n.f(x * 6 + 4, y * 6, z * 6, 2)
    o[2] = clamp(ss(0.035, -0.02, lane + (w - 0.5) * 0.26) * 0.75 + ss(0.86, 0.93, glob) * body * 0.8 + ss(0.4, 0.8, r) * ss(0.6, 0.78, w) * 0.4 * ss(0.95, 0.8, r))
  } },
  // Esfera roja partida en tres por el polvo, con la nube azul que refleja la luz por fuera.
  trifid: { seed: 20, lamp: [0.02, 0, 0.02], reach: 0.7, shade: 4, at: (x, y, z, n, o) => {
    const w = n.f(x * 2.6, y * 2.6, z * 2.6, 5), g = n.r(x * 3, y * 3, z * 3, 4), v = n.f(x * 6, y * 6, z * 6, 3), r = len(x, y + 0.08, z) + (w - 0.5) * 0.3, d = len(x, y, z)
    o[0] = ss(0.5, 0.32, r) * (0.09 + 0.4 * g)
    // Aquí el segundo canal es polvo que refleja la luz azul de las estrellas.
    o[1] = ss(0.95, 0.4, d + (w - 0.5) * 0.6) * ss(0.36, 0.56, r) * (0.06 + 0.2 * w + 0.35 * g) * (0.45 + 0.55 * ss(-0.4, 0.5, y))
    let lane = 9
    for (const [a, l] of [[2.6, 0.5], [0.75, 0.46], [-1.75, 0.48], [-0.35, 0.32]] as const) lane = Math.min(lane, limb(x, y, z, [0.02, 0, 0.27], [Math.cos(a) * l, Math.sin(a) * l, 0.2], 0.006, 0.02))
    o[2] = clamp(ss(0.022, -0.012, lane + (w - 0.5) * 0.17 + (v - 0.5) * 0.07) * 0.95 + ss(0.72, 0.86, w) * ss(0.95, 0.6, d) * 0.25)
  } },
  // Pompa soplada por una estrella que no está en el centro, porque choca con una nube más densa.
  bubble: { seed: 7635, lamp: [-0.2, 0.2, 0.05], reach: 0.95, shade: 4, at: (x, y, z, n, o) => {
    const w = n.f(x * 1.8, y * 1.8, z * 1.8, 5), g = n.r(x * 2.4 + w * 0.5, y * 2.4, z * 2.4, 4), r = len(x - 0.08, y + 0.06, z), film = bell(r - 0.6 + (w - 0.5) * 0.03, 0.02), side = 0.3 + 0.7 * ss(0.5, -0.6, x - y * 0.4)
    const cloud = ss(0.1, -0.45, x * 0.75 - y * 0.8 + 0.55 + (w - 0.5) * 1.1) * ss(1, 0.6, len(x, y, z)), clump = ss(0.04, -0.03, limb(x, y, z, [-0.1, 0.3, 0.03], [0, 0.48, 0], 0.02, 0.04) + (w - 0.5) * 0.1)
    o[0] = cloud * (0.05 + g * 0.7) + film * 0.14 * side + clump * 0.5
    o[1] = film * (0.35 + 0.15 * g) * side + ss(0.6, 0.5, r) * 0.012 + cloud * g * 0.2
    o[2] = clamp(cloud * ss(0.55, 0.75, w) * 0.5 + clump * 0.3)
  } },
  // Láminas de choque de una supernova antigua: finas, onduladas y con huecos.
  veil: { seed: 6960, at: (x, y, z, n, o) => {
    const w = n.f(x * 1.5, y * 1.5, z * 1.5, 4), r = len(x * 1.04, (y - 0.02) * 0.93, z), wav = (w - 0.5) * 0.3, T = Math.atan2(y - 0.02, x), turn = (a: number): number => { const d = Math.abs(T - a); return Math.min(d, 2 * Math.PI - d) }
    // Capas de la onda de choque, onduladas; brillan por zonas, donde el gas de fuera es más denso.
    const flat = ss(0.75, 0.2, Math.abs(z)), east = bell(turn(2.8), 0.5), west = bell(turn(-0.05), 0.48), mid = bell(x - 0.2 - y * 0.14 + (w - 0.5) * 0.3, 0.16) * ss(-0.5, 0.3, y) * 0.7, top = bell(turn(1.6), 0.4) * 0.35
    const patch = (Math.max(east, west, top) * flat + mid) * (0.2 + 1.1 * w) + 0.004
    const l1 = bell(r - 0.8 + wav, 0.012), l2 = bell(r - 0.73 - wav * 0.9, 0.012), l3 = bell(r - 0.77 + wav * 1.7, 0.01), m = n.r(x * 2, y * 0.9, z * 2, 4) * ss(0.3, 0.7, w) * ss(0.7, 0.4, Math.abs(z))
    o[0] = (l1 * 0.7 + l2 * 0.55 + l3 * 0.5) * patch + mid * m * 0.16
    o[1] = (bell(r - 0.812 + wav, 0.012) * 0.8 + l3 * 0.5 + l2 * 0.2) * patch + mid * m * 0.12
    o[2] = 0
  } },
  // Corona gruesa con el centro despejado por el viento de sus estrellas.
  rosette: { seed: 2244, lamp: [0, 0, 0], reach: 0.85, shade: 4, at: (x, y, z, n, o) => {
    const big = n.f(x * 1.3, y * 1.3, z * 1.3, 2) - 0.5, w = n.f(x * 2.2, y * 2.2, z * 2.2, 5), g = n.r(x * 2.4, y * 2.4 + w * 0.5, z * 2.4, 4), R = len(x, y * 1.05), r = len(x, y * 1.05, z * 1.5) + big * 0.35 + (w - 0.5) * 0.3, hole = R + z * z * 0.2 + (w - 0.5) * 0.2 + big * 0.1
    const body = ss(0.85, 0.5, r) * ss(0.2, 0.34, hole)
    o[0] = body * (0.03 + g * 0.65) + bell(r - 0.64, 0.05) * (0.1 + g) * 0.3 * ss(0.3, 0.45, hole)
    o[1] = body * (0.03 + g * 0.5) * bell(r, 0.42)
    const dark = n.r(x * 3 + 5, y * 3, z * 3, 3) * n.r(y * 3, z * 3 + 7, x * 3, 3)
    o[2] = clamp(ss(0.35, 0.8, dark) * body * ss(0, 0.2, z) * 0.9 + ss(0.72, 0.86, w) * body * 0.3)
  } },
  // Burbujas cruzadas, chorros y las capas concéntricas que la estrella soltó antes.
  catseye: { seed: 6543, at: (x, y, z, n, o) => {
    const w = n.f(x * 3, y * 3, z * 3, 4), k = (w - 0.5) * 0.05, r = len(x, y, z), g = n.r(x * 7, y * 7, z * 7, 3)
    const rot = (a: number): [number, number] => [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)]
    const [a1, b1] = rot(0.5), [a2, b2] = rot(2.05), [a3, b3] = rot(1.25)
    const inner = bell(len(a1 / 0.17, b1 / 0.27, z / 0.2) - 1 + k * 4, 0.12), lobes = bell(len((Math.abs(a2) - 0.2) / 0.22, b2 / 0.2, z / 0.2) - 1 + k * 3, 0.1), wide = bell(len(a3 / 0.46, b3 / 0.29, z / 0.32) - 1 + k * 4, 0.075)
    const jet = bell(len(b3, z), 0.018) * ss(0.42, 0.5, Math.abs(a3)) * ss(0.62, 0.55, Math.abs(a3))
    // Once capas, una cada unos 1500 años.
    const shells = ss(0.98, 0.5, r) * ss(0.4, 0.5, r) * Math.max(0, Math.cos((r - 0.02) * 2 * Math.PI * 17)) ** 4
    o[0] = wide * (0.2 + g * 0.45) + lobes * (0.15 + g * 0.35) + jet * 0.9 + shells * 0.05
    o[1] = inner * 0.75 + lobes * 0.35 + ss(0.3, 0.05, len(a1, b1 * 0.7, z)) * 0.16 + shells * 0.05
    o[2] = lobes * g ** 2 * 0.1
  } },
}

/** Rellena el cubo: gas, segundo gas y polvo (en raíz cuadrada, para no perder lo tenue) y la luz que llega a cada punto. */
export function nebulaVolume(id: NebulaId, size: number): { data: Uint8Array<ArrayBuffer>; exposure: number } {
  const { seed, lamp, reach = 1, shade = 0, at } = SHAPES[id], noise = lattice(seed), out = new Uint8Array(size ** 3 * 4), m: Mix = [0, 0, 0]
  const pos = (i: number, n: number): number => ((i + 0.5) / n) * 2 - 1
  for (let k = 0, o = 0; k < size; k++) for (let j = 0; j < size; j++) for (let i = 0; i < size; i++, o += 4) {
    const x = pos(i, size), y = pos(j, size), z = pos(k, size), cut = ss(1, 0.93, Math.max(Math.abs(x), Math.abs(y), Math.abs(z)))
    if (cut === 0) continue
    at(x, y, z, noise, m)
    for (let c = 0; c < 3; c++) out[o + c] = Math.sqrt(clamp(m[c]! * cut)) * 255
  }
  if (!lamp) { for (let o = 3; o < out.length; o += 4) out[o] = 255; return { data: out, exposure: exposureOf(out, size) } }
  // Sombras: en una rejilla de la mitad, el polvo que hay entre cada punto y la lámpara.
  const h = size >> 1, light = new Float32Array(h ** 3), STEPS = 20
  const dust = (x: number, y: number, z: number): number => {
    if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) >= 1) return 0
    const v = out[(Math.floor((x + 1) * 0.5 * size) + (Math.floor((y + 1) * 0.5 * size) + Math.floor((z + 1) * 0.5 * size) * size) * size) * 4 + 2]! / 255
    return v * v
  }
  for (let k = 0, o = 0; k < h; k++) for (let j = 0; j < h; j++) for (let i = 0; i < h; i++, o++) {
    const x = pos(i, h), y = pos(j, h), z = pos(k, h), dx = lamp[0] - x, dy = lamp[1] - y, dz = lamp[2] - z, d = len(dx, dy, dz), run = Math.min(d, 2), s = run / d / STEPS
    let tau = 0
    for (let q = 0; q < STEPS; q++) { const t = (q + 0.8) * s; tau += dust(x + dx * t, y + dy * t, z + dz * t) }
    light[o] = Math.exp((-tau * run * shade) / STEPS) / (1 + (d / reach) ** 2)
  }
  for (let k = 0, o = 3; k < size; k++) for (let j = 0; j < size; j++) for (let i = 0; i < size; i++, o += 4) {
    const a = Math.min(h - 1.001, Math.max(0, i / 2 - 0.25)), b = Math.min(h - 1.001, Math.max(0, j / 2 - 0.25)), c = Math.min(h - 1.001, Math.max(0, k / 2 - 0.25))
    const i0 = a | 0, j0 = b | 0, k0 = c | 0, u = a - i0, v = b - j0, w = c - k0, p = i0 + (j0 + k0 * h) * h, H = h * h
    const lo = (light[p]! * (1 - u) + light[p + 1]! * u) * (1 - v) + (light[p + h]! * (1 - u) + light[p + h + 1]! * u) * v, hi = (light[p + H]! * (1 - u) + light[p + H + 1]! * u) * (1 - v) + (light[p + H + h]! * (1 - u) + light[p + H + h + 1]! * u) * v
    out[o] = Math.sqrt(clamp(lo * (1 - w) + hi * w)) * 255
  }
  return { data: out, exposure: exposureOf(out, size) }
}
/** Como un fotómetro: mide la luz de cada línea de visión y ajusta la ganancia a las más brillantes. */
function exposureOf(v: Uint8Array, size: number): number {
  const sum = new Float32Array(size * size), sq = (x: number): number => (x / 255) ** 2
  for (let k = 0, o = 0; k < size; k++) for (let i = 0; i < sum.length; i++, o += 4) sum[i]! += (sq(v[o]!) + sq(v[o + 1]!)) * (0.07 + 0.93 * sq(v[o + 3]!))
  sum.sort()
  return 1 / Math.max((sum[Math.floor(sum.length * 0.96)]! * 2) / size, 1e-4)
}
/** Ruido fino que se repite, para el detalle que no cabe en el cubo. */
export function detailVolume(size = 48): Uint8Array<ArrayBuffer> {
  const g = lattice(7), out = new Uint8Array(size ** 3)
  // Frecuencias que dividen a la rejilla de 64 para que los bordes casen.
  const wrap = (f: number, x: number, y: number, z: number): number => {
    const p = (t: number): number => (t * f) % f, a = p(x), b = p(y), c = p(z), e = (u: number, v: number, w: number): number => g.raw(u % f, v % f, w % f)
    const i = Math.floor(a), j = Math.floor(b), k = Math.floor(c), u = a - i, v = b - j, w = c - k, s = (t: number): number => t * t * (3 - 2 * t)
    let r = 0
    for (const [di, wi] of [[0, 1 - s(u)], [1, s(u)]] as const) for (const [dj, wj] of [[0, 1 - s(v)], [1, s(v)]] as const) for (const [dk, wk] of [[0, 1 - s(w)], [1, s(w)]] as const) r += wi * wj * wk * e(i + di, j + dj, k + dk)
    return r
  }
  for (let k = 0, o = 0; k < size; k++) for (let j = 0; j < size; j++) for (let i = 0; i < size; i++, o++) {
    const x = i / size, y = j / size, z = k / size
    out[o] = clamp((wrap(6, x, y, z) * 0.55 + wrap(12, x, y, z) * 0.3 + wrap(24, x, y, z) * 0.15 - 0.5) * 1.8 + 0.5) * 255
  }
  return out
}
