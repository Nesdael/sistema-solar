/** Consultas a JPL Horizons (https://ssd.jpl.nasa.gov/horizons/), con caché, y reducción de muestras. */
import fs from 'node:fs'
import path from 'node:path'
const CACHE = process.argv[2] ?? '.assets-raw/horizons'
fs.mkdirSync(CACHE, { recursive: true })
const API = 'https://ssd.jpl.nasa.gov/api/horizons.api'
export const jdOf = (s) => Date.parse(s.length > 10 ? `${s}Z` : `${s}T00:00Z`) / 86400000 + 2440587.5

export async function rows(cmd, center, a, b, step) {
  const f = path.join(CACHE, `${cmd}_${center}_${a.toFixed(5)}_${b.toFixed(5)}_${step}.json`)
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'))
  const q = new URLSearchParams({ format: 'text', OBJ_DATA: "'NO'", REF_PLANE: "'ECLIPTIC'", CSV_FORMAT: "'YES'", COMMAND: `'${cmd}'`, CENTER: `'500@${center}'`, EPHEM_TYPE: "'VECTORS'", OUT_UNITS: "'AU-D'", VEC_TABLE: "'2'", START_TIME: `'JD${a.toFixed(6)}'`, STOP_TIME: `'JD${b.toFixed(6)}'`, STEP_SIZE: `'${step}'` })
  for (let k = 0; ; k++) {
    const t = await (await fetch(`${API}?${q}`)).text(), m = t.match(/\$\$SOE\n([\s\S]*?)\$\$EOE/)
    if (m) {
      const out = m[1].trim().split('\n').map((l) => { const c = l.split(','); return [Number(c[0]), ...c.slice(2, 8).map(Number)] })
      fs.writeFileSync(f, JSON.stringify(out))
      return out
    }
    if (k === 3) throw new Error(`${cmd} ${center} ${a} ${b} ${step}: ${t.slice(-500)}`)
    await new Promise((r) => setTimeout(r, 2000))
  }
}
/** Tramos largos en trozos, y con detalle junto a cada punto más cercano. */
export async function dense(cmd, center, a, b, hours, fine) {
  const out = []
  for (let t = a; t < b; t += 1500) out.push(...(await rows(cmd, center, t, Math.min(b, t + 1500), hours < 1 ? `${Math.round(hours * 60)}m` : `${hours}h`)))
  if (!fine) return clean(out)
  const d = (r) => Math.hypot(r[1], r[2], r[3]), near = []
  for (let i = 0; i < out.length; i++) if (d(out[i]) < fine.under && d(out[i]) <= d(out[i - 1] ?? out[i]) && d(out[i]) <= d(out[i + 1] ?? out[i])) near.push(out[i][0])
  for (const t of near) out.push(...(await rows(cmd, center, Math.max(a, t - fine.days), Math.min(b, t + fine.days), fine.step)))
  return clean(out)
}
export const clean = (s) => s.sort((x, y) => x[0] - y[0]).filter((r, i, all) => !i || r[0] - all[i - 1][0] > 1e-5)

const hermite = (p, q, jd) => {
  const h = q[0] - p[0], t = (jd - p[0]) / h, t2 = t * t, t3 = t2 * t
  return [1, 2, 3].map((k) => (2 * t3 - 3 * t2 + 1) * p[k] + (t3 - 2 * t2 + t) * h * p[k + 3] + (3 * t2 - 2 * t3) * q[k] + (t3 - t2) * h * q[k + 3])
}
/** Quita las muestras que la interpolación reproduce por sí sola. */
export function thin(s, tol) {
  const fits = (i, j) => {
    const n = j - i, step = Math.max(1, Math.floor(n / 240))
    for (let k = i + 1; k < j; k += step) { const p = hermite(s[i], s[j], s[k][0]); if (Math.hypot(p[0] - s[k][1], p[1] - s[k][2], p[2] - s[k][3]) > tol(Math.hypot(s[k][1], s[k][2], s[k][3]))) return false }
    return true
  }
  const out = [s[0]]
  for (let i = 0; i < s.length - 1;) {
    let j = i + 1, step = 1
    while (j + step < s.length && fits(i, j + step)) { j += step; step *= 2 }
    for (; step >= 1; step = Math.floor(step / 2)) while (j + step < s.length && fits(i, j + step)) j += step
    out.push(s[j])
    i = j
  }
  return out
}
export const round = (s) => s.map((r) => r.map((v, k) => (k ? +v.toPrecision(k > 3 ? 6 : 8) : +v.toFixed(5))))
