/**
 * Misiones a la Tierra, la Luna y Marte.
 *   node scripts/fetch-near.mjs [carpeta de caché]
 * Webb, Artemis, Curiosity y Perseverance salen de JPL Horizons; Apolo 11 y 13 se reconstruyen (scripts/apollo.mjs).
 * Junto a la Luna se guarda además la posición respecto a ella. Los recorridos por Marte son los de la NASA.
 *   src/astronomy/data/near.json   viaje a Marte, recorridos por el suelo y altura media de Hubble y la ISS
 *   public/data/near.bin           lo que se mide desde la Tierra y la Luna (float64 el día y float32 el resto)
 */
import fs from 'node:fs'
import path from 'node:path'
import { APOLLO, reconstruct } from './apollo.mjs'
import { clean, dense, jdOf, round, rows, thin } from './horizons.mjs'

const RAW = process.argv[2] ?? '.assets-raw/horizons'
const len = (r) => Math.hypot(r[1], r[2], r[3])
/** Horizons usa TDB. La cápsula a 11 km/s y Marte girando sí notan la diferencia con el UTC. */
const TDB = (jd) => (jd > jdOf('2017-01-01') ? 69.184 : jd > jdOf('2012-07-01') ? 67.184 : 66.184) / 86400
const utc = (s) => s.map((r) => [r[0] - TDB(r[0]), ...r.slice(1)])
const get = async (cmd, center, a, b, hours, fine) => utc(await dense(cmd, center, a + TDB(a), b + TDB(b), hours, fine))

const out = {}, chunks = []
let offset = 0
const store = (s) => {
  const t = new Float64Array(s.map((r) => r[0])), v = new Float32Array(s.flatMap((r) => r.slice(1))), at = offset
  chunks.push(Buffer.from(t.buffer), Buffer.from(v.buffer))
  offset += t.byteLength + v.byteLength
  return { at, n: s.length }
}
/** Distancia a la Luna, en UA, a partir de la cual hace falta la posición respecto a ella (unos 75 000 km). */
const HILL = 5e-4
function aroundEarth(id, earth, moon) {
  const e = thin(earth, (d) => Math.max(1e-8, 0.002 * d)), from = earth[0][0], end = earth.at(-1)[0]
  out[id] = { end, cruise: [], near: [], stay: { planet: 'earth', ...store(e), from, date: from } }
  if (moon) {
    const i = moon.findIndex((r) => len(r) < HILL), j = moon.findLastIndex((r) => len(r) < HILL), m = thin(moon.slice(i, j + 1), (d) => 0.003 * d)
    out[id].moon = { ...store(m), from: m[0][0], to: m.at(-1)[0] }
  }
  console.log(id, 'Tierra', e.length, 'Luna', out[id].moon?.n ?? 0)
}

for (const id of ['apollo11', 'apollo13']) { const r = await reconstruct(APOLLO[id]); aroundEarth(id, r.earth, r.moon) }
for (const [id, cmd, a, b] of [['artemis1', -1023, '2022-11-16T08:46', '2022-12-11T17:18'], ['artemis2', -1024, '2026-04-02T02:00', '2026-04-10T23:49']]) {
  const fine = { under: 6e-4, days: 0.4, step: '2m' }
  aroundEarth(id, await get(cmd, 399, jdOf(a), jdOf(b), 0.25, fine), await get(cmd, 301, jdOf(a), jdOf(b), 0.25, fine))
}
aroundEarth('webb', await get(-170, 399, jdOf('2021-12-25T13:01'), jdOf('2031-12-01'), 12, { under: 0.003, days: 2, step: '10m' }))

// Marte: viaje y, a cada lado, la posición respecto al planeta.
for (const [id, cmd, a, b] of [['curiosity', -76, '2011-11-26T15:53', '2012-08-06T05:17:57'], ['perseverance', -168, '2020-07-30T12:54', '2021-02-18T20:43:49']]) {
  const s = jdOf(a), e = jdOf(b)
  const cruise = await get(cmd, 10, s, e, 24), near = []
  for (const [planet, code, from, to] of [['earth', 399, s, s + 30], ['mars', 499, e - 30, e]]) {
    const d = await get(cmd, code, from, to, 2), edge = await get(cmd, code, planet === 'mars' ? to - 0.12 : from, planet === 'mars' ? to : from + 0.6, planet === 'mars' ? 1 / 60 : 1 / 20)
    near.push({ planet, at: +(planet === 'mars' ? to : from).toFixed(5), samples: round(thin(clean([...d, ...edge]), (x) => Math.max(1e-8, 0.0015 * x))) })
  }
  out[id] = { end: e, cruise: round(thin(cruise, () => 2e-5)), near }
  console.log(id, 'viaje', out[id].cruise.length, near.map((n) => `${n.planet} ${n.samples.length}`).join(', '))
}

// Recorridos: un punto cada cierto tramo, con la fecha en la que se llegó.
const SOL = 1.02749125, LAND = { curiosity: jdOf('2012-08-06T05:17:57'), perseverance: jdOf('2021-02-18T20:43:49') }
const web = async (file) => {
  const f = path.join(RAW, path.basename(file))
  if (!fs.existsSync(f)) fs.writeFileSync(f, Buffer.from(await (await fetch(`https://mars.nasa.gov/mmgis-maps/${file}`)).arrayBuffer()))
  return JSON.parse(fs.readFileSync(f, 'utf8')).features.map((x) => x.properties)
}
const step = (list, km) => { const o = [list[0]]; for (const p of list) { const q = o.at(-1); if (Math.hypot((p[1] - q[1]) * Math.cos(p[2] / 57.3), p[2] - q[2]) * 59.2 > km) o.push(p) } if (o.at(-1) !== list.at(-1)) o.push(list.at(-1)); return o.map((p) => [+p[0].toFixed(2), +p[1].toFixed(4), +p[2].toFixed(4)]) }
const track = async (id, file, sol = 'sol', lon = 'lon', lat = 'lat') => (await web(file)).map((p) => [LAND[id] + p[sol] * SOL, p[lon], p[lat]])
out.curiosity.ground = { body: 'mars', path: step(await track('curiosity', 'MSL/Layers/json/MSL_waypoints.json'), 0.4) }
out.perseverance.ground = { body: 'mars', path: step(await track('perseverance', 'M20/Layers/json/M20_waypoints.json'), 0.4) }
// Ingenuity viaja bajo Perseverance hasta que lo deja en el suelo.
const heli = await web('M20/Layers/json/m20_heli_waypoints.json')
out.ingenuity = { with: 'perseverance', ground: { body: 'mars', path: heli.map((p) => [+(LAND.perseverance + p.Sol * SOL).toFixed(2), +p.Lon.toFixed(4), +p.Lat.toFixed(4)]) } }
console.log('vuelos', heli.length - 1, heli.at(-1).Earth_Date, heli.at(-1).Total_km, 'km', heli.at(-1).total_min, 'min; puntos', out.curiosity.ground.path.length, out.perseverance.ground.path.length)

// Altura media de los que dan vueltas a la Tierra, cada dos años.
for (const [id, cmd, from] of [['hubble', -48, 1991], ['iss', -125544, 1999]]) {
  const alt = []
  for (let y = from; y <= 2026; y++) {
    const a = jdOf(`${y}-${y === 2026 ? '12-20' : '07-01'}`)
    try { const s = await rows(cmd, 399, a, a + 1, '7m'); alt.push([+a.toFixed(0), +(s.reduce((x, r) => x + len(r), 0) / s.length * 149597870.7).toFixed(1)]) } catch { console.log(id, y, 'sin datos') }
  }
  out[id] = { height: alt }
  console.log(id, alt.map((x) => (x[1] - 6378.1).toFixed(0)).join(' '))
}
fs.writeFileSync('src/astronomy/data/near.json', JSON.stringify(out))
fs.writeFileSync('public/data/near.bin', Buffer.concat(chunks))
console.log('near.json', fs.statSync('src/astronomy/data/near.json').size, 'near.bin', offset)
