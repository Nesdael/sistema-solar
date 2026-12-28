/**
 * Lo que ningún catálogo da estrella a estrella: el dibujo completo de la Vía Láctea y la red cósmica
 * lejana. Con la misma semilla sale siempre igual. Sin Three: se ejecuta en `cosmos.worker.ts`.
 */
export type Rng = () => number
/** Azar con semilla (mulberry32). */
export function rng(seed: number): Rng {
  let s = seed | 0
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const gauss = (r: Rng): number => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/** Ruido suave en el plano, entre 0 y 1. */
function noise2(seed: number): (x: number, y: number) => number {
  const r = rng(seed), g = new Float32Array(65536).map(() => r())
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
    const at = (p: number, q: number): number => g[((q & 255) << 8) | (p & 255)]!
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
  }
}

/** Radio del mapa, en kpc. */
export const GALAXY_R = 17
const RAD = Math.PI / 180
/**
 * Brazos como espirales logarítmicas: radio en kpc a 20° del Sol y ángulo de apertura, a partir de Reid et al. 2019.
 * El mapa medido solo cubre la parte cercana; el resto se prolonga por simetría. `old`: también en estrellas viejas.
 */
export const ARMS = [
  { id: 'scutum', r: 4.95, pitch: 13, old: 1 },
  { id: 'sagittarius', r: 6.25, pitch: 12.5, old: 0.35 },
  { id: 'perseus', r: 8.95, pitch: 12, old: 1 },
  { id: 'norma', r: 12.3, pitch: 12.5, old: 0.35 },
] as const
const LOCAL = { r: 8.3, pitch: 11.4 }
/** Azimut desde el Sol en el sentido del giro galáctico. */
export const azimuth = (x: number, y: number): number => Math.atan2(y, -x)
const wrap = (a: number): number => a - 2 * Math.PI * Math.round(a / (2 * Math.PI))
/** Distancia al brazo, en kpc. Positiva hacia fuera. */
export function armOffset(R: number, beta: number, r: number, pitch: number): number {
  const t = Math.tan(pitch * RAD)
  return R * wrap(beta - (20 * RAD - Math.log(R / r) / t)) * Math.sin(pitch * RAD)
}
/** Punto de un brazo a un azimut dado, en kpc desde el centro. */
export const armPoint = (r: number, pitch: number, beta: number): [number, number] => { const R = r * Math.exp(-(beta - 20 * RAD) * Math.tan(pitch * RAD)); return [-R * Math.cos(beta), R * Math.sin(beta)] }
/** Barra central: 28° respecto a la línea del Sol, con el extremo cercano en longitudes positivas. */
const BAR = 28 * RAD
export const BAR_AXIS: readonly [number, number] = [-Math.cos(BAR), Math.sin(BAR)]

/** Mapa del disco visto desde arriba. R: estrellas viejas; G: brazos jóvenes; B: polvo; A: nebulosas. */
export function galaxyMap(size: number, seed = 8178): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(size * size * 4), n = noise2(seed), m = noise2(seed + 1)
  const fbm = (x: number, y: number, o: number): number => { let s = 0, a = 0.5, k = 0; for (let i = 0; i < o; i++) { s += a * (i & 1 ? m : n)(x, y); k += a; a *= 0.55; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7 } return s / k }
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = ((i + 0.5) / size * 2 - 1) * GALAXY_R, y = ((j + 0.5) / size * 2 - 1) * GALAXY_R, R = Math.hypot(x, y), o = (j * size + i) * 4
    if (R > GALAXY_R) continue
    const beta = azimuth(x, y), edge = 1 - smooth(11.5, 16.6, R)
    // Al desenrollar la espiral, un ruido normal se convierte en vetas a lo largo de los brazos.
    const turn = beta + 0.4 * Math.log(Math.max(0.6, R)) / Math.tan(12.5 * RAD), ux = R * Math.cos(turn), uy = R * Math.sin(turn)
    const wide = fbm(ux * 0.5 + 40, uy * 0.5 + 40, 3), warp = (fbm(x * 0.9 + 60, y * 0.9 + 60, 3) - 0.5) * 1.6
    const fine = fbm((ux + warp) * 1.5 + 90, (uy - warp) * 1.5 + 90, 5) * 0.6 + fbm(x * 2.4 + 50 + warp, y * 2.4 + 50, 5) * 0.4, tiny = fbm(x * 4.2 + 30, y * 4.2 + 30, 4)
    let young = 0, old = 0, dust = 0, gas = 0
    for (const a of ARMS) {
      const w = 0.42 + 0.035 * R, d = armOffset(R, beta, a.r, a.pitch) + (wide - 0.5) * 1.5, k = Math.exp(-((d / w) ** 2)), lane = Math.exp(-(((d + 0.5 * w) / (0.42 * w)) ** 2))
      young += k * (0.62 + 0.38 * a.old); old += k * a.old * 0.55; dust += lane * (0.7 + 0.3 * a.old); gas += Math.exp(-((d / (0.5 * w)) ** 2))
    }
    {
      const d = armOffset(R, beta, LOCAL.r, LOCAL.pitch) + (wide - 0.5) * 0.9, along = 1 - smooth(0.5, 1.25, Math.abs(beta - 0.35)), k = Math.exp(-((d / 0.4) ** 2)) * along
      young += k * 0.55; dust += Math.exp(-(((d + 0.25) / 0.25) ** 2)) * along * 0.6; gas += k * 0.6
    }
    const start = smooth(2.6, 4.4, R), spots = smooth(0.4, 0.66, fine), knots = smooth(0.56, 0.76, tiny) * smooth(0.42, 0.6, fine)
    // La barra arrastra dos franjas de polvo por sus bordes.
    const bx = x * BAR_AXIS[0] + y * BAR_AXIS[1], by = -x * BAR_AXIS[1] + y * BAR_AXIS[0], side = by * Math.sign(bx || 1)
    const barLane = Math.exp(-(((side - 0.18 - 0.05 * bx * bx * 0.6 + (tiny - 0.5) * 0.5) / 0.22) ** 2)) * smooth(0.5, 1.6, Math.abs(bx)) * (1 - smooth(2.6, 4.2, Math.abs(bx))) * smooth(0.3, 0.6, fine)
    const bar = Math.exp(-((bx / 3.4) ** 4) - (by / 0.95) ** 2) * 0.5
    const disc = Math.exp(-R / 2.9), spread = Math.exp(-R / 6.2) * edge
    const put = (c: number, v: number): void => { out[o + c] = Math.round(255 * Math.min(1, Math.sqrt(Math.max(0, v)))) }
    put(0, (disc * (0.5 + old * 0.75) * (0.75 + 0.5 * fine) + bar * Math.exp(-R / 4)) * edge)
    put(1, start * spread * (0.1 + young * (0.35 + 1.15 * spots) + 0.35 * knots * young) * 1.25)
    put(2, (start * Math.exp(-R / 7.5) * edge * (0.12 + dust) * (0.25 + 1.5 * smooth(0.36, 0.62, fine)) + barLane * 0.42) * 0.95)
    put(3, start * spread * gas * knots * 1.6)
  }
  return out
}

export interface GalaxyStars { /** Tres enteros por estrella, en unidades de 1/1500 kpc. */ pos: Int16Array<ArrayBuffer>; /** Color y brillo. */ col: Uint8Array<ArrayBuffer>; count: number }
export const STAR_UNIT = 1 / 1500
/** Estrellas representativas, repartidas según el mapa. No corresponden a ninguna estrella real. */
export function galaxyStars(map: Uint8Array, size: number, count: number, seed = 20.8): GalaxyStars {
  const r = rng(seed * 1000), sum = new Float64Array(size * size), pos = new Int16Array(count * 3), col = new Uint8Array(count * 4)
  let total = 0
  for (let i = 0; i < sum.length; i++) { const a = map[i * 4]! / 255, b = map[i * 4 + 1]! / 255; total += a * a * 0.55 + b * b; sum[i] = total }
  for (let i = 0; i < count; i++) {
    let x: number, y: number, z: number, c: [number, number, number], a: number
    if (r() < 0.14) {
      // Bulbo y barra: estrellas viejas, en una forma alargada.
      const s = -Math.log(1 - r()) * 0.62, u = r() * 2 - 1, f = r() * 2 * Math.PI, q = Math.sqrt(1 - u * u), bx = s * q * Math.cos(f) * 1.9, by = s * q * Math.sin(f) * 0.72
      x = bx * BAR_AXIS[0] - by * BAR_AXIS[1]; y = bx * BAR_AXIS[1] + by * BAR_AXIS[0]; z = s * u * 0.62; c = [255, 205, 150]; a = 0.35 + 0.3 * r()
    } else if (r() < 0.035) {
      // Halo: muy disperso.
      const s = 3 + 13 * r() ** 1.6, u = r() * 2 - 1, f = r() * 2 * Math.PI, q = Math.sqrt(1 - u * u)
      x = s * q * Math.cos(f); y = s * q * Math.sin(f); z = s * u * 0.8; c = [255, 214, 170]; a = 0.22
    } else {
      let lo = 0, hi = sum.length - 1
      const t = r() * total
      while (lo < hi) { const mid = (lo + hi) >> 1; if (sum[mid]! < t) lo = mid + 1; else hi = mid }
      const cell = (2 * GALAXY_R) / size
      x = (((lo % size) + r()) / size * 2 - 1) * GALAXY_R + (r() - 0.5) * cell; y = ((Math.floor(lo / size) + r()) / size * 2 - 1) * GALAXY_R + (r() - 0.5) * cell
      const young = map[lo * 4 + 1]! / 255, old = map[lo * 4]! / 255, hot = r() < (young * young) / (young * young + old * old * 0.55), gas = (map[lo * 4 + 3]! / 255) ** 2
      z = -Math.log(1 - r()) * (hot ? 0.07 : 0.26) * (r() < 0.5 ? -1 : 1)
      if (hot && r() < gas * 0.5) { c = [255, 120, 150]; a = 0.75 } else if (hot) { c = [170 + 40 * r(), 200 + 20 * r(), 255]; a = 0.3 + 0.7 * r() ** 4 } else { c = [255, 214 + 20 * r(), 165 + 40 * r()]; a = 0.22 + 0.45 * r() ** 4 }
    }
    pos.set([x, y, z].map((v) => Math.max(-32767, Math.min(32767, Math.round(v / STAR_UNIT)))), i * 3)
    col.set([...c, Math.round(a * 255)], i * 4)
  }
  return { pos, col, count }
}

/** Transformada rápida de Fourier inversa en una línea. */
function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j]!, re[i]!]; [im[i], im[j]] = [im[j]!, im[i]!] } }
  for (let len = 2; len <= n; len <<= 1) {
    const w = (2 * Math.PI) / len
    for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) {
      const c = Math.cos(w * k), s = Math.sin(w * k), a = i + k, b = a + len / 2, x = re[b]! * c - im[b]! * s, y = re[b]! * s + im[b]! * c
      re[b] = re[a]! - x; im[b] = im[a]! - y; re[a]! += x; im[a]! += y
    }
  }
}
/** Lado del cubo de red cósmica, en Mpc. Se repite en todas direcciones. */
export const WEB_L = 640
/**
 * Red cósmica con la aproximación de Zeldóvich (1970): una malla regular se deforma según un campo de
 * densidad al azar con el espectro de la materia, y aparecen filamentos y vacíos. Tres enteros por punto (1/65536 del lado) y uno con la densidad de su entorno.
 */
export function cosmicWeb(n: number, seed = 1090): Uint16Array<ArrayBuffer> {
  const r = rng(seed), N3 = n ** 3, dk = (2 * Math.PI) / WEB_L, f = (i: number): number => (i <= n / 2 ? i : i - n)
  const white = new Float64Array(N3 * 2).map(() => gauss(r)), psi: Float64Array[] = []
  for (let axis = 0; axis < 3; axis++) {
    const re = new Float64Array(N3), im = new Float64Array(N3)
    for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const k = [f(x) * dk, f(y) * dk, f(z) * dk] as const, k2 = k[0] ** 2 + k[1] ** 2 + k[2] ** 2, i = (z * n + y) * n + x
      if (k2 === 0) continue
      // Espectro de materia fría (BBKS) con las escalas pequeñas suavizadas.
      const K = Math.sqrt(k2), q = K / 0.14, T = (Math.log(1 + 2.34 * q) / (2.34 * q)) * (1 + 3.89 * q + (16.1 * q) ** 2 + (5.46 * q) ** 3 + (6.71 * q) ** 4) ** -0.25
      const amp = Math.sqrt(K) * T * Math.exp(-0.5 * (K * 9) ** 2), a = (amp * k[axis]!) / k2
      // i·k·δ/k²: basta la parte real del resultado.
      re[i] = -a * white[i * 2 + 1]!; im[i] = a * white[i * 2]!
    }
    const lr = new Float64Array(n), li = new Float64Array(n)
    for (const step of [1, n, n * n]) for (let a = 0; a < N3; a += 1) {
      if (Math.floor(a / step) % n) continue
      for (let k = 0; k < n; k++) { lr[k] = re[a + k * step]!; li[k] = im[a + k * step]! }
      fft(lr, li)
      for (let k = 0; k < n; k++) { re[a + k * step] = lr[k]!; im[a + k * step] = li[k]! }
    }
    psi.push(re)
  }
  let v = 0
  for (const p of psi) for (const x of p) v += x * x
  const gain = 27 / Math.sqrt(v / N3), out = new Uint16Array(N3 * 4), order = Uint32Array.from({ length: N3 }, (_, i) => i)
  // Barajado: con menos calidad se dibujan solo los primeros.
  for (let i = N3 - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j]!, order[i]!] }
  order.forEach((i, o) => {
    const c = [i % n, Math.floor(i / n) % n, Math.floor(i / (n * n))]
    for (let a = 0; a < 3; a++) out[o * 4 + a] = Math.floor((((c[a]! + r()) / n + (psi[a]![i]! * gain) / WEB_L + 2) % 1) * 65536) & 65535
  })
  // Vecinos de cada punto: así destacan los filamentos y se apagan los vacíos.
  const m = n / 2, cell = (o: number): number => ((out[o * 4 + 2]! * m) >> 16) * m * m + ((out[o * 4 + 1]! * m) >> 16) * m + ((out[o * 4]! * m) >> 16), count = new Uint16Array(m ** 3)
  for (let o = 0; o < N3; o++) count[cell(o)]!++
  for (let o = 0; o < N3; o++) out[o * 4 + 3] = Math.min(65535, (count[cell(o)]! / 48) * 65535)
  return out
}

/** Galaxias representativas de un cúmulo: en Mpc desde su centro, con luminosidad y tipo codificados como en el catálogo. */
export function clusterMembers(radius: number, count: number, seed: number): { pos: Float32Array<ArrayBuffer>; kind: Float32Array<ArrayBuffer> } {
  const r = rng(seed), pos = new Float32Array(count * 3), kind = new Float32Array(count * 2)
  for (let i = 0; i < count; i++) {
    let d = Infinity
    while (d > radius) d = (radius * 0.24) / Math.sqrt((r() * 0.999 + 1e-4) ** (-2 / 3) - 1)
    // Las más brillantes, en el centro; las espirales, sobre todo en las afueras.
    if (i < 3) d *= 0.12 * i
    const u = r() * 2 - 1, f = r() * 2 * Math.PI, q = Math.sqrt(1 - u * u), out = d / radius
    pos.set([d * q * Math.cos(f), d * q * Math.sin(f) * 0.8, d * u], i * 3)
    const L = i === 0 ? 11.5 : i < 3 ? 11.1 : 9.2 + 1.7 * r() ** 2.2, spiral = r() < 0.12 + 0.75 * out
    kind.set([(L - 7) / 6, spiral ? 0.2 + 0.3 * r() : -0.35 + 0.15 * r()], i * 2)
  }
  return { pos, kind }
}
