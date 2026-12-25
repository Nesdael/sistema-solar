/** Terreno inventado: alturas a partir de ruido, cráteres, dunas y grietas. Siempre igual para un mismo lugar. */

export interface Recipe {
  /** Cordilleras: altura en m, tamaño en m y cuánto se afilan las crestas (0 a 1). `far` las aleja del punto de llegada. */
  range?: { h: number; size: number; sharp: number; cover?: number }
  hills: { h: number; size: number }
  /** Rugosidad fina. */
  rough: number
  /** Cráteres: cantidad (0 a 1), diámetro mayor en m y cuánto los ha borrado el tiempo. */
  craters?: { n: number; max: number; soft?: number }
  dunes?: { h: number; size: number; turn: number }
  /** Crestas dobles del hielo de Europa. */
  ridges?: { h: number; size: number }
  /** Surcos que dibujan celdas, como en Sputnik Planitia. */
  cells?: { h: number; size: number }
  /** Cuchillas de hielo paralelas. */
  blades?: { h: number; size: number; turn: number }
  /** Grietas largas y rectas. */
  cracks?: { h: number; size: number; turn: number }
  /** Escalones en las laderas, en m. */
  steps?: number
  /** Losas partidas. */
  slabs?: { h: number; size: number }
  /** Meseta o borde alejado: altura, distancia en m, rumbo en grados y ancho de la ladera. */
  wall?: { h: number; at: number; az: number; wide: number }
}
export interface Terrain {
  /** Altura en metros. `step` es la separación entre puntos: las dunas menores que ella se promedian. */
  height: (x: number, z: number, step?: number) => number
  /** Marca de color: grietas, crestas y surcos, de 0 a 1. */
  mark: (x: number, z: number) => number
  seed: number
}

const mixInt = (a: number, b: number, s: number): number => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(s, 2147483647 - 58); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); return (h ^ (h >>> 15)) >>> 0 }
/** Número entre 0 y 1 para cada casilla. */
export const cell = (a: number, b: number, s: number): number => mixInt(a, b, s) / 4294967296
export const seedOf = (s: string): number => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }

const fade = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10)
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export function terrainOf(name: string, r: Recipe): Terrain {
  const seed = seedOf(name), perm = new Uint8Array(512), GX = new Float32Array(256), GZ = new Float32Array(256)
  for (let i = 0; i < 256; i++) { perm[i] = i; const a = cell(i, 7, seed) * Math.PI * 2; GX[i] = Math.cos(a); GZ[i] = Math.sin(a) }
  for (let i = 255; i > 0; i--) { const j = Math.floor(cell(i, 3, seed) * (i + 1)), t = perm[i]!; perm[i] = perm[j]!; perm[j] = t }
  for (let i = 0; i < 256; i++) perm[256 + i] = perm[i]!

  /** Ruido de gradiente, de −0,7 a 0,7. */
  const noise = (x: number, z: number): number => {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fade(fx), v = fade(fz), X = ix & 255, Z = iz & 255
    const a = perm[X]! + Z, b = perm[X + 1]! + Z, g0 = perm[a]!, g1 = perm[b]!, g2 = perm[a + 1]!, g3 = perm[b + 1]!
    const n0 = GX[g0]! * fx + GZ[g0]! * fz, n1 = GX[g1]! * (fx - 1) + GZ[g1]! * fz, n2 = GX[g2]! * fx + GZ[g2]! * (fz - 1), n3 = GX[g3]! * (fx - 1) + GZ[g3]! * (fz - 1)
    const p = n0 + (n1 - n0) * u
    return p + (n2 + (n3 - n2) * u - p) * v
  }
  const fbm = (x: number, z: number, oct: number, gain = 0.5): number => {
    let s = 0, a = 1
    for (let i = 0; i < oct; i++) { s += a * noise(x, z); const t = x * 1.62 - z * 1.18 + 17.3; z = x * 1.18 + z * 1.62 - 9.1; x = t; a *= gain }
    return s
  }
  /** Crestas afiladas, de 0 a 1. */
  const ridged = (x: number, z: number, oct: number): number => {
    let s = 0, a = 0.55, w = 1
    for (let i = 0; i < oct; i++) { let n = 1 - Math.abs(noise(x, z)) * 1.9; n = Math.max(0, n); n *= n * w; w = Math.min(1, n * 1.7); s += n * a; const t = x * 1.64 - z * 1.2 + 31.7; z = x * 1.2 + z * 1.64 + 4.3; x = t; a *= 0.48 }
    return s
  }

  // Cada tamaño de cráter ocupa una cuadrícula propia, al doble que la anterior.
  const sizes: number[] = []
  if (r.craters) for (let s = 9; s <= r.craters.max * 1.12; s *= 2.4) sizes.push(s)
  const crater = (x: number, z: number): number => {
    let sum = 0
    const { n, soft = 0 } = r.craters!
    for (let k = 0; k < sizes.length; k++) {
      const s = sizes[k]!, gx = x / s, gz = z / s, cx = Math.floor(gx), cz = Math.floor(gz), ax = gx - cx < 0.5 ? cx - 1 : cx, az = gz - cz < 0.5 ? cz - 1 : cz
      for (let i = ax; i <= ax + 1; i++) for (let j = az; j <= az + 1; j++) {
        const h = mixInt(i, j, seed + k * 101)
        if ((h & 1023) / 1024 > n) continue
        const px = 0.32 + (((h >>> 10) & 255) / 255) * 0.36, pz = 0.32 + (((h >>> 18) & 255) / 255) * 0.36, q = (h >>> 26) / 63, rad = 0.14 + 0.3 * q * q, d = Math.hypot(gx - i - px, gz - j - pz) / rad
        if (d >= 1.75) continue
        // Los más viejos son más llanos y no tienen borde.
        const age = Math.min(1, soft + ((h >>> 5) & 31) / 45), dia = rad * 2 * s, deep = dia * 0.19 * (1 - age * 0.8), rim = dia * 0.042 * (1 - age * 0.85)
        if (d < 1) { const b = d * d, floor = dia > 2000 ? Math.max(b, 0.32 + 0.1 * b) : b; sum += deep * (floor - 1) + rim * b * b } else { const f = (1.75 - d) / 0.75; sum += rim * f * f * f }
      }
    }
    return sum
  }
  const dune = (x: number, z: number): number => {
    const { h, size, turn } = r.dunes!, c = Math.cos(turn), s = Math.sin(turn), u = (x * c + z * s) / size, v = (z * c - x * s) / size
    const p = u + fbm(u * 0.35, v * 0.35, 2) * 1.5, f = p - Math.floor(p), wind = f < 0.72 ? smooth(0, 1, f / 0.72) : 1 - smooth(0, 1, (f - 0.72) / 0.28)
    return h * wind * (0.55 + 0.6 * Math.max(0, noise(u * 0.4 + 40, v * 0.7) + 0.5))
  }
  /** Distancia a la línea más próxima de una familia de curvas, en m, y su número. */
  const lines = (x: number, z: number, size: number, turn: number, bend: number): [number, number] => {
    const c = Math.cos(turn), s = Math.sin(turn), u = (x * c + z * s) / size + fbm(x / size / 2.6 + turn * 7, z / size / 2.6, 2) * bend, i = Math.round(u)
    return [Math.abs(u - i) * size, i]
  }
  const europa = (x: number, z: number): [number, number] => {
    const { h, size } = r.ridges!
    let y = 0, m = 0
    for (let k = 0; k < 3; k++) {
      const [d, i] = lines(x, z, size * (1 + k * 0.7), 0.4 + k * 1.15, 0.45), big = cell(i, k, seed)
      if (big < 0.3) continue
      // Dos crestas con un surco en medio.
      const w = size * 0.075 * (0.5 + big), p = Math.max(0, 1 - Math.abs(d - w) / w)
      y = Math.max(y, h * big * p * p * (3 - 2 * p)); m = Math.max(m, smooth(w * 2.4, 0, d) * big)
    }
    return [y, m]
  }
  const voronoi = (x: number, z: number, size: number, s: number): number => {
    const gx = x / size, gz = z / size, cx = Math.floor(gx), cz = Math.floor(gz)
    let a = 9, b = 9
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) { const d = Math.hypot(i + 0.15 + 0.7 * cell(i, j, s) - gx, j + 0.15 + 0.7 * cell(j, i, s + 5) - gz); if (d < a) { b = a; a = d } else if (d < b) b = d }
    return b - a
  }

  const parts = (x: number, z: number, step = 0): [number, number] => {
    let y = r.hills.h * fbm(x / r.hills.size, z / r.hills.size, 5), m = 0
    if (r.range) {
      const { h, size, sharp, cover = 0.5 } = r.range, a = x / size, b = z / size, where = smooth(0.62 - cover, 1.02 - cover, 0.5 + fbm(a * 0.45 + 3.1, b * 0.45 - 8.2, 2) * 0.8), away = smooth(size * 0.12, size * 0.75, Math.hypot(x, z))
      if (where * away > 0) { const soft = Math.max(0, fbm(a, b, 6) + 0.42), hard = ridged(a * 0.8, b * 0.8, 7); y += h * where * away * (soft * (1 - sharp) + hard * sharp) }
    }
    if (r.wall) { const { h, at, az, wide } = r.wall, q = (az * Math.PI) / 180, d = x * Math.sin(q) - z * Math.cos(q) + fbm(x / wide / 2, z / wide / 2, 4) * wide * 1.3; y += h * smooth(at - wide / 2, at + wide / 2, d) * (1 + 0.12 * fbm(x / wide, z / wide, 4)) }
    if (r.steps) { const s = r.steps, q = y / s + noise(x / s / 9, z / s / 9) * 0.6, i = Math.floor(q); y = (i + smooth(0.25, 0.75, q - i)) * s * 0.75 + y * 0.25 }
    if (r.craters) y += crater(x, z)
    if (r.dunes) { const k = 1 - smooth(r.dunes.size * 0.05, r.dunes.size * 0.13, step); y += r.dunes.h * 0.36 * (1 - k); if (k > 0) y += dune(x, z) * k }
    if (r.ridges) { const [h, k] = europa(x, z); y += h; m = k }
    if (r.cells) { const e = voronoi(x + 60 * noise(x / 300, z / 300), z, r.cells.size, seed), k = smooth(0.09, 0, e); y -= r.cells.h * k - r.cells.h * 0.6 * smooth(0, 0.5, e); m = Math.max(m, k * 0.7) }
    if (r.blades) { const [d] = lines(x, z, r.blades.size, r.blades.turn, 0.5), k = Math.max(0, 1 - (d / r.blades.size) * 2.1); y += r.blades.h * k ** 1.7 * (0.55 + 0.7 * Math.max(0, noise(x / r.blades.size / 2.2, z / r.blades.size / 2.2) + 0.45)); m = Math.max(m, 0.5 * (1 - k)) }
    if (r.cracks) { const [d] = lines(x, z, r.cracks.size, r.cracks.turn, 0.25), w = r.cracks.size * 0.045, k = smooth(w, w * 0.25, d); y -= r.cracks.h * k; y += r.cracks.h * 0.3 * smooth(w * 3, w, d) * (1 - k); m = Math.max(m, smooth(w * 3.4, 0, d)) }
    if (r.slabs) { const { h, size } = r.slabs, wob = noise(x / size, z / size) * size * 0.3, e = voronoi(x + wob, z - wob, size, seed + 9), k = smooth(0.06, 0.0, e); y += h * (fbm(x / size / 1.3, z / size / 1.3, 2) - k * 0.5); m = Math.max(m, k) }
    return [y + r.rough * fbm(x / 3.1, z / 3.1, 3, 0.55), m]
  }
  return { seed, height: (x, z, step) => parts(x, z, step)[0], mark: (x, z) => parts(x, z)[1] }
}

/** Sitio llano cerca del origen donde aparecer, fuera del líquido. */
export function landing(t: Terrain, level = -Infinity): { x: number; z: number } {
  let best = { x: 0, z: 0 }, low = Infinity
  for (let i = 0; i < 160; i++) {
    const a = i * 2.39996, d = 9 * Math.sqrt(i), x = Math.cos(a) * d * (level > -1e5 ? 6 : 1), z = Math.sin(a) * d * (level > -1e5 ? 6 : 1), h = t.height(x, z)
    if (h < level + 1.5) continue
    const slope = Math.abs(t.height(x + 2, z) - h) + Math.abs(t.height(x, z + 2) - h) + Math.abs(t.height(x - 7, z) - h) * 0.3 + Math.abs(t.height(x, z - 7) - h) * 0.3 + d * 0.004 + (level > -1e5 ? Math.max(0, h - level - 6) * 0.05 : 0)
    if (slope < low) { low = slope; best = { x, z } }
  }
  return best
}
