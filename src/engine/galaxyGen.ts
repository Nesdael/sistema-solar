/**
 * Galaxias en volumen. Ejes: X e Y en el plano del disco (X es el eje mayor visto desde la Tierra) y Z hacia su polo, de -1 a 1.
 * Imitan las fotos y las medidas generales; ninguna estrella dibujada corresponde a una real. Sin Three.
 */
import { rng } from './cosmosGen'
import { lattice } from './nebulaGen'

export const GALAXY_IDS = ['andromeda', 'triangulum', 'sombrero', 'whirlpool', 'lmc', 'smc', 'm87', 'cena', 'cigar', 'antennae', 'cartwheel'] as const
export type GalaxyId = (typeof GALAXY_IDS)[number]
/** Estrellas viejas, estrellas jóvenes, polvo, y nebulosas o chorro. */
type Mix = [old: number, young: number, dust: number, glow: number]
type Noise = ReturnType<typeof lattice>
interface Shape { seed: number; /** Altura del cubo respecto a su anchura. */ flat: number; at: (x: number, y: number, z: number, n: Noise, o: Mix) => void }

const clamp = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x)
const ss = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const bell = (x: number, w: number): number => Math.exp(-(x * x) / (w * w))
const len = Math.hypot

/** Nube de estrellas viejas: muy densa en el centro y cada vez más tenue, sin borde. */
const cloud = (r: number, core: number): number => Math.max(0, (1 + (r / core) ** 2) ** -1.25 - 0.0015) * ss(1, 0.55, r)

interface Spiral { arms: number; pitch: number; wind: 1 | -1; start: number; end: number; /** Largo del disco. */ disc: number; thin: number; bulge: number; core: number; sharp: number; patchy: number; dust: number; hii: number; phase?: number }
/** Disco con brazos: espirales logarítmicas con el polvo en su borde interior, rotas por el ruido. */
function spiral(x: number, y: number, z: number, n: Noise, o: Mix, s: Spiral): void {
  const R = len(x, y), T = Math.atan2(y, x) * s.wind, k = 1 / Math.tan((s.pitch * Math.PI) / 180), w = n.f(x * 3, y * 3, 0, 3)
  const lap = (d: number): number => { const a = s.arms * (T - k * Math.log(Math.max(R, 0.02) / s.start)) + (s.phase ?? 0) + (w - 0.5) * 2.4 + d; return Math.exp((Math.cos(a) - 1) * s.sharp) }
  // El ruido se enrolla con los brazos y sale en vetas.
  const u = T - 0.6 * k * Math.log(Math.max(R, 0.03)), vx = R * Math.cos(u), vy = R * Math.sin(u), spots = n.f(vx * 9, vy * 9, 3, 4), knots = n.f(x * 27, y * 27, z * 27, 2), veins = n.r(vx * 6 + 3, vy * 6, 5, 4)
  const arm = lap(0), on = ss(s.start * 0.75, s.start * 1.5, R) * ss(s.end, s.end * 0.8, R), fall = Math.exp(-R / s.disc), high = Math.abs(z), puff = Math.exp(-high / s.thin), fine = Math.exp(-((high / (s.thin * 0.45)) ** 1.3))
  o[0] += cloud(len(x, y, z * 1.35), s.core) * s.bulge + fall * puff * (0.1 + 0.16 * arm * on) * ss(s.end * 1.12, s.end * 0.7, R)
  o[1] += on * fine * Math.exp(-R / (s.disc * 1.9)) * (0.04 + arm * (0.12 + 0.88 * ss(0.35, 0.8, spots)) * (1 - s.patchy + s.patchy * 1.8 * ss(0.4, 0.7, w)))
  o[2] += on * Math.exp(-((high / (s.thin * 0.4)) ** 2)) * s.dust * (lap(0.75) * (0.25 + 0.75 * veins) + veins * 0.28 * fall)
  o[3] += on * fine * arm * ss(0.68, 0.86, knots) * ss(0.4, 0.7, spots) * s.hii
}

export const GALAXY_SHAPES: Record<GalaxyId, Shape> = {
  // Brazos muy cerrados y un anillo de polvo y estrellas jóvenes a unos 10 kpc.
  andromeda: { seed: 31, flat: 0.22, at: (x, y, z, n, o) => {
    spiral(x, y, z, n, o, { arms: 2, pitch: 8, wind: -1, start: 0.13, end: 0.92, disc: 0.32, thin: 0.03, bulge: 1, core: 0.034, sharp: 1.6, patchy: 0.4, dust: 0.45, hii: 0.35 })
    const R = len(x, y * 1.02) + (n.f(x * 2, y * 2, 1, 3) - 0.5) * 0.06, high = Math.abs(z), v = n.r(x * 7, y * 7, 2, 4)
    const ring = bell(R - 0.36, 0.035) * Math.exp(-high / 0.014)
    o[1] += ring * 0.28 * (0.3 + v); o[2] += (bell(R - 0.35, 0.03) + 0.7 * bell(R - 0.2, 0.02)) * Math.exp(-((high / 0.012) ** 2)) * (0.3 + v * 0.7); o[3] += ring * v * 0.12
  } },
  triangulum: { seed: 33, flat: 0.16, at: (x, y, z, n, o) => { spiral(x, y, z, n, o, { arms: 2, pitch: 27, wind: -1, start: 0.09, end: 0.9, disc: 0.3, thin: 0.035, bulge: 0.2, core: 0.02, sharp: 1.1, patchy: 0.45, dust: 0.4, hii: 0.8 }) } },
  // Bulbo inmenso y anillo de polvo en el borde del disco.
  sombrero: { seed: 104, flat: 0.62, at: (x, y, z, n, o) => {
    const R = len(x, y), high = Math.abs(z), v = n.f(x * 8, y * 8, 1, 4), e = len(x, y, z * 1.5)
    o[0] = cloud(e, 0.06) + 0.06 * Math.exp(-R / 0.6) * Math.exp(-high / 0.016) * ss(0.97, 0.8, R)
    o[1] = bell(R - 0.7, 0.07) * Math.exp(-high / 0.012) * (0.05 + 0.12 * v)
    o[2] = (bell(R - 0.72 + (v - 0.5) * 0.03, 0.055) + 0.25 * ss(0.4, 0.7, R) * ss(0.78, 0.7, R)) * bell(high, 0.02) * (0.55 + 0.6 * v)
    o[3] = 0
  } },
  // Dos brazos muy marcados; en el extremo de uno, su compañera.
  whirlpool: { seed: 51, flat: 0.2, at: (x, y, z, n, o) => {
    spiral(x + 0.02, y + 0.12, z, n, o, { arms: 2, pitch: 19, wind: -1, start: 0.07, end: 0.8, disc: 0.33, thin: 0.028, bulge: 0.9, core: 0.022, sharp: 2.6, patchy: 0.25, dust: 0.75, hii: 0.8, phase: 1.2 })
    const X = x + 0.1, Y = y - 0.78, Z = z + 0.05, e = len(X, Y * 1.1, Z * 1.4), v = n.r(x * 7, y * 7, z * 7, 3)
    o[0] += cloud(e, 0.03) * 0.9
    o[2] += bell(X + 0.09 + Y * 0.2, 0.03) * bell(Y, 0.12) * bell(z - 0.02, 0.03) * (0.4 + v) * 0.7
    // Puente de estrellas entre las dos.
    o[1] += bell(X - 0.12 + Y * 0.6, 0.05) * ss(-0.4, -0.1, Y) * ss(0.1, 0, Y) * Math.exp(-Math.abs(z) / 0.03) * 0.1
  } },
  // Una barra descentrada, un solo brazo tímido y grandes nebulosas.
  lmc: { seed: 1987, flat: 0.3, at: (x, y, z, n, o) => {
    const w = n.f(x * 2.4, y * 2.4, z * 2.4, 4), v = n.f(x * 7, y * 7, z * 7, 4), k = n.f(x * 20, y * 20, z * 20, 2), high = Math.abs(z), R = len(x, y * 1.12) + (w - 0.5) * 0.35, c = Math.exp(-high / 0.07)
    const bar = bell(len((x * 0.94 + y * 0.34) / 0.42, (y * 0.94 - x * 0.34 + 0.06) / 0.11), 1)
    o[0] = (Math.exp(-Math.max(R, 0) / 0.24) * 0.1 + bar * 0.24) * Math.exp(-high / 0.08) * ss(0.98, 0.7, len(x, y))
    o[1] = c * ss(0.95, 0.3, R) * (0.02 + 0.3 * ss(0.45, 0.85, v) * ss(0.35, 0.75, w)) + bar * c * 0.1
    o[2] = c * ss(0.8, 0.2, R) * ss(0.55, 0.8, 1 - v) * 0.3
    o[3] = c * ss(0.7, 0.84, k) * ss(0.48, 0.7, w) * ss(0.85, 0.4, R) * 0.45
  } },
  smc: { seed: 1912, flat: 0.8, at: (x, y, z, n, o) => {
    const w = n.f(x * 2.2, y * 2.2, z * 2.2, 4), v = n.f(x * 6, y * 6, z * 6, 4), k = n.f(x * 12, y * 12, z * 12, 2), e = len(x * 1.05 + y * 0.25, y * 2.1 - x * 0.2, z * 1.3) + (w - 0.5) * 0.45, wing = len((x - 0.5) * 1.4, (y + 0.28) * 2.6, z * 1.8) + (w - 0.5) * 0.5
    o[0] = Math.exp(-Math.max(e, 0.02) / 0.11) * 0.4 * ss(0.95, 0.6, len(x, y))
    o[1] = ss(0.62, 0, e) * (0.02 + 0.3 * ss(0.45, 0.85, v)) + ss(0.4, 0, wing) * 0.1 * v
    o[2] = ss(0.6, 0.1, e) * ss(0.6, 0.85, 1 - v) * 0.2
    o[3] = ss(0.7, 0.84, k) * ss(0.6, 0.2, e) * ss(0.45, 0.7, w) * 0.6
  } },
  // Una nube de estrellas viejas sin disco, y el chorro del agujero negro.
  m87: { seed: 87, flat: 1, at: (x, y, z, n, o) => {
    const e = len(x * 1.03, y, z), a = x * 0.11 - y * 0.3 + z * 0.947, d = Math.sqrt(Math.max(0, e * e - a * a)), v = n.f(a * 40, 3, 5, 2)
    o[0] = cloud(e, 0.05)
    o[1] = 0; o[2] = 0
    o[3] = a > 0 ? bell(d, 0.012 + a * 0.03) * ss(0.42, 0.25, a) * (0.4 + 0.8 * v) : 0
  } },
  // Elíptica con los restos de una espiral cruzados por delante.
  cena: { seed: 5128, flat: 1, at: (x, y, z, n, o) => {
    const e = len(x, y, z * 0.92), R = len(x, y), warp = 0.1 * Math.sin(Math.atan2(y, x) * 2 + R * 5) * R * 2, w = n.f(x * 6, y * 6, z * 6, 4), h = z - warp * 0.55 + (w - 0.5) * 0.07, v = n.r(x * 6, y * 6, z * 6, 4)
    const disc = ss(0.52, 0.4, R) * ss(0.06, 0.14, R)
    o[0] = cloud(e, 0.075)
    o[1] = disc * bell(h, 0.03) * ss(0.5, 0.75, w) * 0.5
    o[2] = disc * bell(h, 0.05) * (0.3 + 0.9 * v)
    const a = Math.abs(z * 0.98 + x * 0.2), d = Math.sqrt(Math.max(0, e * e - a * a)), puff = 0.02 + ss(0.25, 0.8, a) * 0.2
    o[3] = ss(0.03, 0.1, a) * ss(0.95, 0.5, a) * bell(d, puff) * (0.012 / (puff * 9)) * (0.15 + 2.2 * ss(0.35, 0.75, w))
  } },
  // De canto, con el viento de hidrógeno que sale por los polos.
  cigar: { seed: 82, flat: 0.85, at: (x, y, z, n, o) => {
    const R = len(x, y), high = Math.abs(z), w = n.f(x * 5, y * 5, z * 5, 4), v = n.r(x * 5, y * 5, z * 2.2, 4), h = z + (w - 0.5) * 0.08
    o[0] = (Math.exp(-R / 0.24) * 0.3 + cloud(len(x, y, z * 2), 0.05) * 0.7) * Math.exp(-high / 0.06) * ss(1, 0.7, R)
    o[1] = Math.exp(-R / 0.2) * Math.exp(-high / 0.05) * (0.1 + 0.7 * ss(0.5, 0.8, w))
    o[2] = Math.exp(-R / 0.4) * (bell(h, 0.03) * 0.6 * v + ss(0.03, 0, Math.abs(x * 0.7 + z * 0.75 + (w - 0.5) * 0.1) - 0.012) * Math.exp(-high / 0.1) * 0.5 * ss(0.5, 0.2, R))
    const cone = 0.06 + high * 0.5
    o[3] = bell(R, cone) * ss(0.03, 0.12, high) * Math.exp(-high / 0.15) * ss(0.7, 0.35, high) * v * v * 1.3
  } },
  // Dos núcleos que se funden y las dos colas que salen despedidas.
  antennae: { seed: 4038, flat: 0.5, at: (x, y, z, n, o) => {
    const w = n.f(x * 9, y * 9, z * 9, 4), k = n.f(x * 26, y * 26, z * 26, 2), v = n.r(x * 10, y * 10, z * 10, 4)
    const body = (cx: number, cy: number, r: number, turn: number): void => {
      const X = x - cx, Y = y - cy, e = len(X, Y, z * 1.8), T = Math.atan2(Y, X) * turn - 2.2 * Math.log(Math.max(e, 0.01) / r), arm = Math.exp((Math.cos(T) - 1) * 1.6)
      o[0] += cloud(e, r * 0.2) * 0.9 + Math.exp(-e / (r * 0.45)) * 0.08
      o[1] += bell(e - r * 0.75, r * 0.4) * (0.06 + arm) * (0.06 + 0.6 * ss(0.42, 0.8, w))
      o[3] += bell(e - r * 0.75, r * 0.35) * arm * ss(0.6, 0.78, k) * 0.7
      o[2] += bell(e - r * 0.5, r * 0.35) * v * 0.45
    }
    body(0, 0.11, 0.16, 1); body(0.05, -0.1, 0.15, -1)
    // Zona de choque, llena de polvo y cúmulos nuevos.
    const mid = len((x + 0.08) * 1.2, (y - 0) * 1.1, z * 2)
    o[1] += bell(mid, 0.07) * ss(0.45, 0.7, w) * 0.6; o[2] += bell(mid, 0.075) * (0.3 + v) * 0.7; o[3] += bell(mid, 0.08) * ss(0.55, 0.75, k)
    // Colas: arcos que se adelgazan hacia fuera.
    const tail = (cx: number, cy: number, r: number, from: number, to: number, rise: number): void => {
      const X = x - cx, Y = y - cy, raw = Math.atan2(Y, X), a = raw < -Math.PI * 0.75 ? raw + 2 * Math.PI : raw, t = clamp((a - from) / (to - from)), wide = 0.014 + 0.036 * t, d = len(len(X, Y) - r * (1 + 0.18 * t), z - rise * t * t), cut = a >= Math.min(from, to) && a <= Math.max(from, to) ? 1 : 0
      const g = cut * bell(d, wide) * (1 - 0.6 * t) * ss(1, 0.93, t)
      o[0] += g * 0.03; o[1] += g * 0.03 * (0.3 + w)
    }
    tail(0.12, 0.58, 0.4, -1.75, 1.35, 0.14); tail(0.16, -0.52, 0.36, 1.8, -1.2, -0.12)
  } },
  // La onda del choque: anillo exterior brillante, radios tenues y anillo interior viejo.
  cartwheel: { seed: 350, flat: 0.18, at: (x, y, z, n, o) => {
    const X = x - 0.04, R = len(X, y * 1.03), T = Math.atan2(y, X), w = n.f(x * 5, y * 5, 1, 4), k = n.f(x * 16, y * 16, 4, 2), high = Math.abs(z), c = Math.exp(-high / 0.03), r = R + (w - 0.5) * 0.06, spoke = n.r(Math.cos(T + R * 1.4) * 3.2, Math.sin(T + R * 1.4) * 3.2, R * 1.3, 3)
    const ring = bell(r - 0.78, 0.045), beads = ss(0.42, 0.7, w)
    o[0] = (cloud(len(x, y, z * 1.3), 0.03) * 0.8 + bell(r - 0.19, 0.035) * 0.2 + 0.015 * ss(0.8, 0.3, R) + ring * 0.12) * Math.exp(-high / 0.045)
    o[1] = c * (ring * (0.25 + beads) * (0.65 + 0.35 * Math.cos(T + 2.2)) + ss(0.22, 0.32, R) * ss(0.78, 0.6, R) * spoke * 0.16 + bell(r - 0.19, 0.03) * 0.06)
    o[2] = c * (bell(r - 0.17, 0.03) * 0.4 * w + ring * 0.12)
    o[3] = c * ring * ss(0.58, 0.78, k) * 0.8
  } },
}

export interface GalaxyVolume { data: Uint8Array<ArrayBuffer>; dims: [number, number, number]; exposure: number; /** Estrellas representativas: posición, color y brillo. */ pos: Float32Array<ArrayBuffer>; col: Float32Array<ArrayBuffer>; size: Float32Array<ArrayBuffer> }
/** Rellena el cubo y reparte estrellas y cúmulos globulares según él. Los planos usan más puntos en el disco y menos en altura. */
export function galaxyVolume(id: GalaxyId, base: number, count: number, globulars: number): GalaxyVolume {
  const { seed, flat, at } = GALAXY_SHAPES[id], even = (v: number): number => Math.round(v / 4) * 4, across = even(flat < 0.4 ? base * 1.5 : flat < 0.7 ? base * 1.2 : base), nz = even(flat < 0.4 ? base * 0.45 : flat < 0.7 ? base * 0.7 : base)
  const dims: [number, number, number] = [across, across, nz], out = new Uint8Array(across * across * nz * 4), noise = lattice(seed), m: Mix = [0, 0, 0, 0], column = new Float32Array(across * across), sum = new Float64Array(across * across * nz)
  let total = 0
  for (let k = 0, o = 0, c = 0; k < nz; k++) for (let j = 0, i2 = 0; j < across; j++) for (let i = 0; i < across; i++, o += 4, c++, i2++) {
    const x = ((i + 0.5) / across) * 2 - 1, y = ((j + 0.5) / across) * 2 - 1, zz = ((k + 0.5) / nz) * 2 - 1, cut = ss(1, 0.93, Math.max(len(x, y), Math.abs(zz)))
    if (cut > 0) {
      m[0] = m[1] = m[2] = m[3] = 0
      at(x, y, zz * flat, noise, m)
      for (let q = 0; q < 4; q++) out[o + q] = Math.sqrt(clamp(m[q]! * cut)) * 255
      const light = clamp(m[0]! * cut) + clamp(m[1]! * cut)
      column[i2]! += light + clamp(m[3]! * cut) * 0.5
      total += light
    }
    sum[c] = total
  }
  const lit = column.sort().filter((v) => v > 1e-3), exposure = nz / Math.max(1e-4, lit[Math.floor(lit.length * 0.95)]! * 2 * flat)
  const r = rng(seed * 13), n = count + globulars + 1, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n)
  for (let i = 0; i < count; i++) {
    let lo = 0, hi = sum.length - 1
    const t = r() * total
    while (lo < hi) { const mid = (lo + hi) >> 1; if (sum[mid]! < t) lo = mid + 1; else hi = mid }
    const q = lo % (across * across), a = (((q % across) + r()) / across) * 2 - 1, b = ((Math.floor(q / across) + r()) / across) * 2 - 1, h = ((Math.floor(lo / (across * across)) + r()) / nz) * 2 - 1
    const old = out[lo * 4]! ** 2, young = out[lo * 4 + 1]! ** 2, hot = r() * (old + young) < young, glow = out[lo * 4 + 3]! / 255
    pos.set([a, b, h * flat], i * 3)
    col.set(hot ? (r() < glow * 0.6 ? [1, 0.3, 0.42] : [0.45 + 0.25 * r(), 0.62 + 0.15 * r(), 1]) : [1, 0.68 + 0.14 * r(), 0.38 + 0.25 * r()], i * 3)
    size[i] = 0.04 + 0.3 * r() ** 6 * (hot ? 1.5 : 1)
  }
  // Cúmulos globulares: una nube esférica alrededor, más densa hacia el centro.
  for (let i = count; i < n - 1; i++) {
    const d = Math.min(0.97, 0.05 + 0.2 * -Math.log(1 - r())), u = r() * 2 - 1, f = r() * 2 * Math.PI, q = Math.sqrt(1 - u * u)
    pos.set([d * q * Math.cos(f), d * q * Math.sin(f), d * u], i * 3)
    col.set([1, 0.8, 0.55], i * 3)
    size[i] = 0.16 + 0.14 * r()
  }
  return { data: out, dims, exposure, pos: pos.subarray(0, (n - 1) * 3).slice(), col: col.subarray(0, (n - 1) * 3).slice(), size: size.subarray(0, n - 1).slice() }
}
