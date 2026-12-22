/**
 * Genera los datos orbitales de satélites, cuerpos menores y sondas a partir de
 * JPL Horizons (https://ssd.jpl.nasa.gov/horizons/), y los valores de referencia
 * usados en las pruebas.   node scripts/fetch-ephemeris.mjs
 */
import fs from 'node:fs'
const API = 'https://ssd.jpl.nasa.gov/api/horizons.api'
async function hz(params) {
  const q = new URLSearchParams({ format: 'text', OBJ_DATA: "'NO'", REF_PLANE: "'ECLIPTIC'", CSV_FORMAT: "'YES'", ...params })
  for (let k = 0; k < 4; k++) {
    const txt = await (await fetch(`${API}?${q}`)).text()
    const m = txt.match(/\$\$SOE\n([\s\S]*?)\$\$EOE/)
    if (m) return m[1].trim().split('\n').map((l) => l.split(',').map((c) => c.trim()))
    if (k === 3) throw new Error(JSON.stringify(params) + txt.slice(0, 800))
    await new Promise((r) => setTimeout(r, 1500))
  }
}
const span = (d) => ({ START_TIME: `'${d}'`, STOP_TIME: `'${d.slice(0, 8)}${String(+d.slice(8) + 1).padStart(2, '0')}'`, STEP_SIZE: "'2d'" })
const elements = async (cmd, center, date) => {
  const r = (await hz({ COMMAND: `'${cmd}'`, CENTER: `'${center}'`, EPHEM_TYPE: "'ELEMENTS'", OUT_UNITS: center === '500@10' ? "'AU-D'" : "'KM-D'", ...span(date), STEP_SIZE: "'1d'" }))[0]
  const [jd, , e, , i, node, peri, , n, M, , a] = r.map(Number)
  return { epoch: jd, a, e, i, node, peri, M, n }
}
const mod = (x) => ((x % 360) + 360) % 360

const moons = {
  phobos: [401, 499, 0.31891], deimos: [402, 499, 1.262441], io: [501, 599, 1.769138], europa: [502, 599, 3.551181], ganymede: [503, 599, 7.154553], callisto: [504, 599, 16.689017],
  mimas: [601, 699, 0.942422], enceladus: [602, 699, 1.370218], tethys: [603, 699, 1.887802], dione: [604, 699, 2.736915], rhea: [605, 699, 4.518212], titan: [606, 699, 15.945421], iapetus: [608, 699, 79.3215],
  miranda: [705, 799, 1.413479], ariel: [701, 799, 2.520379], umbriel: [702, 799, 4.144177], titania: [703, 799, 8.705872], oberon: [704, 799, 13.463239], triton: [801, 899, 5.876854], charon: [901, 999, 6.38723],
}
const out = {}
for (const [id, [cmd, c, P]] of Object.entries(moons)) {
  const a = await elements(cmd, `500@${c}`, '2026-01-01')
  const b = await elements(cmd, `500@${c}`, '2029-01-01')
  // Movimiento medio real a partir del argumento de latitud en dos épocas.
  const dNode = ((b.node - a.node + 540) % 360) - 180
  const du = mod(b.peri + b.M - a.peri - a.M + dNode * Math.cos((a.i * Math.PI) / 180))
  const dt = b.epoch - a.epoch
  const revs = Math.round((dt / P) - du / 360)
  const n = (revs * 360 + du) / dt
  if (Math.abs(360 / n / P - 1) > 2e-3) console.warn('revisar', id, 360 / n, P)
  out[id] = { ...a, n: +n.toFixed(8) }
}
fs.writeFileSync('src/astronomy/data/moons.json', JSON.stringify(out, null, 1))

const small = { pluto: '999', ceres: '1;', vesta: '4;', eros: '433;', itokawa: '25143;', bennu: '101955;', halley: 'DES=1P;CAP;', encke: 'DES=2P;CAP;', churyumov: 'DES=67P;CAP;', halebopp: 'DES=C/1995 O1;CAP;' }
const sm = {}
for (const [id, cmd] of Object.entries(small)) sm[id] = await elements(cmd, '500@10', '2026-12-01')
fs.writeFileSync('src/astronomy/data/small-bodies.json', JSON.stringify(sm, null, 1))

const vectors = async (cmd, center, extra) => (await hz({ COMMAND: `'${cmd}'`, CENTER: `'${center}'`, EPHEM_TYPE: "'VECTORS'", OUT_UNITS: "'AU-D'", VEC_TABLE: "'2'", ...extra })).map((r) => [Number(r[0]), ...r.slice(2, 8).map(Number)])
const probes = {}
for (const [id, cmd, start] of [['voyager1', -31, '1977-09-07'], ['voyager2', -32, '1977-08-22']]) {
  const early = await vectors(cmd, '500@10', { START_TIME: `'${start}'`, STOP_TIME: "'1990-01-01'", STEP_SIZE: "'20d'" })
  const late = await vectors(cmd, '500@10', { START_TIME: "'1990-02-01'", STOP_TIME: "'2030-01-01'", STEP_SIZE: "'730d'" })
  probes[id] = [...early, ...late].map((r) => r.map((v, k) => (k ? +v.toFixed(k > 3 ? 7 : 5) : v)))
}
fs.writeFileSync('src/astronomy/data/probes.json', JSON.stringify(probes))

const TLIST = "'2378500.5 2415020.5 2440422.5 2451545.0 2460310.5 2469000.5'"
const fx = {}
for (const [id, cmd, c] of [['mercury', 199, '500@10'], ['venus', 299, '500@10'], ['earth', 399, '500@10'], ['mars', 499, '500@10'], ['jupiter', 599, '500@10'], ['saturn', 699, '500@10'], ['uranus', 799, '500@10'], ['neptune', 899, '500@10'], ['moon', 301, '500@399']])
  fx[id] = (await vectors(cmd, c, { TLIST })).map((r) => r.slice(0, 4))
const mt = "'2461200.5 2461400.5'"
for (const [id, [cmd, c]] of Object.entries(moons)) fx[id] = (await vectors(cmd, `500@${c}`, { TLIST: mt })).map((r) => r.slice(0, 4))
fs.writeFileSync('src/astronomy/__tests__/horizons-fixtures.json', JSON.stringify(fx, null, 1))
console.log('ok')
