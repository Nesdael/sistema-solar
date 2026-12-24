/**
 * Trayectorias de las sondas del espacio profundo, de JPL Horizons (https://ssd.jpl.nasa.gov/horizons/).
 *   node scripts/fetch-missions.mjs [carpeta de caché]
 * Cada sonda tiene su viaje respecto al Sol y, junto a cada planeta, un tramo respecto a ese planeta: así el
 * paso es exacto aunque la posición del planeta en ORBITA tenga algo de error. Se guardan las muestras justas
 * para que la interpolación de Hermite no se aparte de los datos.
 *   src/astronomy/data/probes.json   viaje y sobrevuelos
 *   public/data/missions.bin         años en órbita de Galileo, Cassini y Juno (float64 el día y float32 el resto)
 */
import fs from 'node:fs'
import path from 'node:path'
const CACHE = process.argv[2] ?? '.assets-raw/horizons'
fs.mkdirSync(CACHE, { recursive: true })
const API = 'https://ssd.jpl.nasa.gov/api/horizons.api'
const PLANET = { venus: 299, earth: 399, jupiter: 599, saturn: 699, uranus: 799, neptune: 899, pluto: 999 }
/** Días de margen a cada lado de un sobrevuelo. */
const HALF = { venus: 40, earth: 45, jupiter: 250, saturn: 300, uranus: 300, neptune: 300, pluto: 60 }
const jdOf = (s) => Date.parse(s.length > 10 ? `${s}Z` : `${s}T00:00Z`) / 86400000 + 2440587.5

async function rows(cmd, center, a, b, step) {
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
async function dense(cmd, center, a, b, hours, fine) {
  const out = []
  for (let t = a; t < b; t += 1500) out.push(...(await rows(cmd, center, t, Math.min(b, t + 1500), `${hours}h`)))
  if (!fine) return clean(out)
  const d = (r) => Math.hypot(r[1], r[2], r[3]), near = []
  for (let i = 0; i < out.length; i++) if (d(out[i]) < fine.under && d(out[i]) <= d(out[i - 1] ?? out[i]) && d(out[i]) <= d(out[i + 1] ?? out[i])) near.push(out[i][0])
  for (const t of near) out.push(...(await rows(cmd, center, Math.max(a, t - fine.days), Math.min(b, t + fine.days), fine.step)))
  return clean(out)
}
const clean = (s) => s.sort((x, y) => x[0] - y[0]).filter((r, i, all) => !i || r[0] - all[i - 1][0] > 1e-5)

const hermite = (p, q, jd) => {
  const h = q[0] - p[0], t = (jd - p[0]) / h, t2 = t * t, t3 = t2 * t
  return [1, 2, 3].map((k) => (2 * t3 - 3 * t2 + 1) * p[k] + (t3 - 2 * t2 + t) * h * p[k + 3] + (3 * t2 - 2 * t3) * q[k] + (t3 - t2) * h * q[k + 3])
}
/** Quita las muestras que la interpolación reproduce por sí sola. */
function thin(s, tol) {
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
const round = (s) => s.map((r) => r.map((v, k) => (k ? +v.toPrecision(k > 3 ? 6 : 8) : +v.toFixed(5))))

/** id: [código, inicio, fin, sobrevuelos, planeta en el que se queda y fecha de llegada, horas entre muestras]. */
const PROBES = {
  voyager1: [-31, '1977-09-05T14:05', '2099-12-01', [['jupiter', '1979-03-05'], ['saturn', '1980-11-12']]],
  voyager2: [-32, '1977-08-20T15:40', '2099-12-01', [['jupiter', '1979-07-09'], ['saturn', '1981-08-26'], ['uranus', '1986-01-24'], ['neptune', '1989-08-25']]],
  pioneer10: [-23, '1972-03-03T02:10', '2049-12-01', [['jupiter', '1973-12-04']]],
  pioneer11: [-24, '1973-04-06T02:30', '2049-12-01', [['jupiter', '1974-12-03'], ['saturn', '1979-09-01']]],
  galileo: [-77, '1989-10-19T01:35', '2003-09-21T18:57', [['venus', '1990-02-10'], ['earth', '1990-12-08'], ['earth', '1992-12-08']], ['jupiter', '1995-12-07']],
  cassini: [-82, '1997-10-15T09:35', '2017-09-15T10:32', [['venus', '1998-04-26'], ['venus', '1999-06-24'], ['earth', '1999-08-18'], ['jupiter', '2000-12-30']], ['saturn', '2004-07-01']],
  newhorizons: [-98, '2006-01-19T19:55', '2049-12-01', [['jupiter', '2007-02-28'], ['pluto', '2015-07-14']]],
  juno: [-61, '2011-08-05T17:25', '2028-09-01', [['earth', '2013-10-09']], ['jupiter', '2016-07-05']],
  parker: [-96, '2018-08-12T08:20', '2032-12-30', ['2018-10-03', '2019-12-26', '2020-07-11', '2021-02-20', '2021-10-16', '2023-08-21', '2024-11-06'].map((d) => ['venus', d]), null, 3],
}

const probes = {}, chunks = [], index = {}
let offset = 0
for (const [id, [cmd, from, to, flybys, stay, hours = 24]] of Object.entries(PROBES)) {
  const a = jdOf(from), b = jdOf(to), near = []
  const legs = [['earth', a, a, a + HALF.earth], ...flybys.map(([p, d]) => [p, jdOf(d) + 0.5, jdOf(d) - HALF[p], jdOf(d) + HALF[p]])]
  // Dos planetas seguidos no comparten días: cada uno se queda con su mitad.
  legs.forEach((l, i) => { const n = legs[i + 1]; if (n && n[2] < l[3]) l[3] = n[2] = (l[1] + n[1]) / 2 })
  for (const [p, , s, e] of legs) {
    const d = await dense(cmd, PLANET[p], s, Math.min(e, b), 2, { under: 0.1, days: 0.6, step: '3m' }), far = (r) => Math.hypot(r[1], r[2], r[3])
    // Momento del punto más cercano, para saber cuándo manda la posición respecto al planeta.
    near.push({ planet: p, at: +d.reduce((m, r) => (far(r) < far(m) ? r : m))[0].toFixed(5), samples: round(thin(d, (x) => 0.0015 * x)) })
  }
  const arrive = stay ? jdOf(stay[1]) - HALF[stay[0]] : null
  // En órbita ya no hace falta la posición respecto al Sol: basta con la del planeta.
  const cruise = await dense(cmd, 10, a, stay ? arrive + 1 : b, hours, id === 'parker' ? { under: 0.3, days: 3, step: '20m' } : null)
  probes[id] = { end: b, cruise: round(thin(cruise, (r) => Math.max(2e-5, 1.5e-4 * r))), near }
  if (stay) {
    const s = thin(await dense(cmd, PLANET[stay[0]], arrive, b, 1, { under: 0.02, days: 0.5, step: '3m' }), (d) => 0.0025 * d)
    const t = new Float64Array(s.map((r) => r[0])), v = new Float32Array(s.flatMap((r) => r.slice(1)))
    probes[id].stay = { planet: stay[0], at: offset, n: s.length, from: arrive, date: jdOf(stay[1]) }
    chunks.push(Buffer.from(t.buffer), Buffer.from(v.buffer))
    offset += t.byteLength + v.byteLength
    index[id] = s.length
  }
  console.log(id, 'viaje', probes[id].cruise.length, 'pasos', near.map((n) => `${n.planet} ${n.samples.length}`).join(', '), stay ? `órbita ${index[id]}` : '')
}
fs.writeFileSync('src/astronomy/data/probes.json', JSON.stringify(probes))
fs.writeFileSync('public/data/missions.bin', Buffer.concat(chunks))
console.log('probes.json', fs.statSync('src/astronomy/data/probes.json').size, 'missions.bin', offset)
