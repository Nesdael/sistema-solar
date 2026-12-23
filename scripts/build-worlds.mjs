/**
 * Topónimos oficiales de los mundos que se pueden recorrer y recorridos de los rovers.
 *   node scripts/build-worlds.mjs
 * - Nomenclatura: Unión Astronómica Internacional / USGS (dominio público).
 * - Recorridos de Curiosity y Perseverance: NASA/JPL-Caltech (MMGIS).
 */
import fs from 'node:fs'
import path from 'node:path'
import { inflateRawSync } from 'node:zlib'

const RAW = '.assets-raw/worlds', OUT = 'public/data'
fs.mkdirSync(RAW, { recursive: true })
const get = async (url, file) => {
  const p = path.join(RAW, file)
  if (!fs.existsSync(p)) {
    const r = await fetch(url)
    if (!r.ok) throw new Error(`${r.status} ${url}`)
    fs.writeFileSync(p, Buffer.from(await r.arrayBuffer()))
  }
  return fs.readFileSync(p)
}

/** Extrae del ZIP el primer archivo con esa extensión. */
function unzip(b, ext) {
  let e = b.length - 22
  while (b.readUInt32LE(e) !== 0x06054b50) e--
  let o = b.readUInt32LE(e + 16)
  for (let i = b.readUInt16LE(e + 10); i > 0; i--) {
    const n = b.readUInt16LE(o + 28), name = b.toString('utf8', o + 46, o + 46 + n)
    if (name.endsWith(ext)) {
      const at = b.readUInt32LE(o + 42), size = b.readUInt32LE(o + 20), method = b.readUInt16LE(o + 10)
      const start = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), data = b.subarray(start, start + size)
      return method ? inflateRawSync(data) : data
    }
    o += 46 + n + b.readUInt16LE(o + 30) + b.readUInt16LE(o + 32)
  }
  throw new Error(`Sin ${ext}`)
}
function dbf(b) {
  const n = b.readUInt32LE(4), head = b.readUInt16LE(8), len = b.readUInt16LE(10), fields = []
  for (let o = 32, q = 1; b[o] !== 13; o += 32) { fields.push([b.toString('latin1', o, o + 11).replace(/\0.*/, ''), q, b[o + 16]]); q += b[o + 16] }
  return Array.from({ length: n }, (_, i) => Object.fromEntries(fields.map(([k, q, l]) => [k, b.toString('utf8', head + i * len + q, head + i * len + q + l).trim()])))
}

// Los cráteres satélite («Buch E») son 7000 y las manchas de albedo, nombres históricos: fuera.
const SKIP = new Set(['Satellite Feature', 'Albedo Feature', 'Astronaut-named features', 'Statio'])
// En las lunas de los gigantes, algunos nombres no traen tamaño: se guardan con 0.
const NEW = new Set(['io', 'iapetus', 'triton'])
const types = [], bodies = {}
for (const id of ['moon', 'mars', 'venus', 'mercury', 'io', 'europa', 'ganymede', 'callisto', 'mimas', 'enceladus', 'tethys', 'dione', 'rhea', 'titan', 'iapetus', 'miranda', 'ariel', 'umbriel', 'titania', 'oberon', 'triton']) {
  const name = id.toUpperCase()
  const rows = dbf(unzip(await get(`https://asc-planetarynames-data.s3.us-west-2.amazonaws.com/${name}_nomenclature_center_pts.zip`, `${name}.zip`), '.dbf'))
  bodies[id] = rows.filter((r) => !SKIP.has(r.type) && /Adopted/.test(r.approval) && (+r.diameter > 0 || NEW.has(id))).sort((a, b) => b.diameter - a.diameter).map((r) => {
    const type = r.type.split(',')[0]
    if (!types.includes(type)) types.push(type)
    const lon = ((+r.center_lon + 540) % 360) - 180
    return [r.name, types.indexOf(type), +lon.toFixed(2), +(+r.center_lat).toFixed(2), +(+r.diameter).toPrecision(3)]
  })
  console.log(id, bodies[id].length)
}
fs.writeFileSync(`${OUT}/features.json`, JSON.stringify({ types, bodies }))
console.log(types.join(' '), (fs.statSync(`${OUT}/features.json`).size / 1024).toFixed(0), 'KB')

/** Douglas–Peucker en grados. */
function simplify(p, tol) {
  if (p.length < 3) return p
  const [a, b] = [p[0], p.at(-1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy)
  let far = 0, at = 0
  p.forEach((q, i) => { const d = n ? Math.abs((q[0] - a[0]) * dy - (q[1] - a[1]) * dx) / n : Math.hypot(q[0] - a[0], q[1] - a[1]); if (d > far) { far = d; at = i } })
  return far <= tol ? [a, b] : [...simplify(p.slice(0, at + 1), tol).slice(0, -1), ...simplify(p.slice(at), tol)]
}
const tracks = {}
for (const [id, m] of [['curiosity', 'MSL'], ['perseverance', 'M20']]) {
  const all = JSON.parse(await get(`https://mars.nasa.gov/mmgis-maps/${m}/Layers/json/${m}_waypoints.json`, `${m}.json`)).features.map((f) => f.properties)
  const last = all.at(-1)
  tracks[id] = { sol: last.sol, km: +last.dist_km.toFixed(1), pts: simplify(all.map((p) => [p.lon, p.lat]), 0.0004).flatMap((p) => p.map((x) => +x.toFixed(4))) }
  console.log(id, all.length, '→', tracks[id].pts.length / 2, 'sol', last.sol, last.dist_km, 'km', last.lon, last.lat)
}
fs.writeFileSync(`${OUT}/tracks.json`, JSON.stringify(tracks))
