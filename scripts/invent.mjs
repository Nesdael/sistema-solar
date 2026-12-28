/** Azar repetible: el mismo mapa sale siempre igual. */
const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
const ease = (t) => t * t * (3 - 2 * t)
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = ease(x - i), v = ease(y - j), w = ease(z - k)
  let s = 0
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) s += hash(i + a, j + b, k + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w)
  return s - 0.5
}

/**
 * Terreno inventado para la mitad que ninguna nave ha fotografiado: cráteres y manchas suaves con
 * el tono y el contraste medios de la parte real. `known` vale 1 donde hay fotografía.
 */
export function inventTerrain(rgb, known, W, H, seed) {
  const mean = [0, 0, 0]
  let n = 0, dev = 0
  for (let y = 0; y < H; y++) { const w = Math.cos(((y + 0.5) / H - 0.5) * Math.PI); for (let x = 0; x < W; x++) { const i = y * W + x; if (known[i] < 1) continue; n += w; for (let k = 0; k < 3; k++) mean[k] += rgb[i * 3 + k] * w } }
  for (let k = 0; k < 3; k++) mean[k] /= n
  for (let y = 0; y < H; y++) { const w = Math.cos(((y + 0.5) / H - 0.5) * Math.PI); for (let x = 0; x < W; x++) { const i = y * W + x; if (known[i] >= 1) dev += w * (rgb[i * 3 + 1] / mean[1] - 1) ** 2 } }
  const contrast = Math.min(0.16, Math.max(0.09, Math.sqrt(dev / n)))
  const shade = new Float32Array(W * H), rnd = random(seed), L = [0.94, -0.34, 0]
  const craters = Array.from({ length: 1500 }, () => { const z = rnd() * 2 - 1, a = rnd() * 2 * Math.PI, s = Math.sqrt(1 - z * z); return { c: [s * Math.cos(a), z, s * Math.sin(a)], r: Math.min(0.2, 0.009 * rnd() ** -0.6), old: rnd() } }).sort((p, q) => q.r - p.r)
  for (const { c, r, old } of craters) {
    const lat = Math.asin(c[1]), lon = Math.atan2(c[2], c[0]), reach = r * 1.7, y0 = Math.max(0, Math.floor((0.5 - (lat + reach) / Math.PI) * H)), y1 = Math.min(H - 1, Math.ceil((0.5 - (lat - reach) / Math.PI) * H)), deep = 0.12 + 0.88 * old * old
    for (let y = y0; y <= y1; y++) {
      const la = (0.5 - (y + 0.5) / H) * Math.PI, cl = Math.cos(la), half = Math.abs(la) + reach > 1.5 ? W / 2 : Math.min(W / 2, Math.ceil((reach / Math.max(0.03, cl) / (2 * Math.PI)) * W * 1.1) + 1), xc = Math.floor((lon / (2 * Math.PI) + 0.5) * W)
      for (let q = -half; q < half; q++) {
        const x = (xc + q + 2 * W) % W, lo = ((x + 0.5) / W - 0.5) * 2 * Math.PI, p = [cl * Math.cos(lo), Math.sin(la), cl * Math.sin(lo)], dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2], ang = Math.hypot(dx, dy, dz)
        if (ang > reach) continue
        const d = ang / r, to = (dx * L[0] + dy * L[1]) / Math.max(ang, 1e-6), i = y * W + x
        const wall = d < 1 ? d ** 3 * 1.5 : -1.3 * Math.exp(-(((d - 1) / 0.22) ** 2)), rim = Math.exp(-(((d - 1) / 0.16) ** 2))
        const inside = d < 1 ? 1 - d ** 8 : 0
        shade[i] = shade[i] * (1 - 0.75 * inside * deep) + deep * (-wall * to * 1.15 + rim * 0.12 - inside * 0.12)
      }
    }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, k0 = 1 - known[i]
    if (k0 <= 0) continue
    const la = (0.5 - (y + 0.5) / H) * Math.PI, lo = ((x + 0.5) / W - 0.5) * 2 * Math.PI, p = [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)]
    let tone = 0
    for (const [f, a] of [[2.2, 0.9], [5, 0.7], [12, 0.6], [30, 0.5], [70, 0.4]]) tone += noise(p[0] * f + seed, p[1] * f, p[2] * f) * a
    const g = Math.max(0.35, 1 + contrast * (tone * 1.9 + shade[i] * 1.5))
    for (let k = 0; k < 3; k++) rgb[i * 3 + k] = rgb[i * 3 + k] * known[i] + Math.min(255, mean[k] * g) * k0
  }
}
