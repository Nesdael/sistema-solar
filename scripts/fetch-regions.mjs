/**
 * Catálogo de troyanos de Júpiter y objetos del disco disperso (JPL Small-Body Database).
 * Uso: node scripts/fetch-regions.mjs
 * Salida: public/data/regions.bin (seis Uint16 por objeto) y src/data/regions.json (recuentos).
 */
import { writeFileSync } from 'node:fs'

const API = 'https://ssd-api.jpl.nasa.gov/sbdb_query.api'
const FIELDS = ['H', 'a', 'e', 'i', 'om', 'w', 'ma', 'epoch', 'q', 'condition_code']
/** Troyanos que se guardan: los más brillantes, repartidos según lo que admita cada calidad. */
const KEEP = 7000

async function query(kind) {
  const r = await fetch(`${API}?fields=${FIELDS.join(',')}&sb-class=${kind}&sort=H`)
  if (!r.ok) throw new Error(`${kind}: ${r.status}`)
  const j = await r.json()
  return j.data.map((row) => Object.fromEntries(j.fields.map((f, k) => [f, row[k] === null ? NaN : Number(row[k])])))
}

const all = await query('TJN')
const epoch = 2461200.5
/** Longitud media de Júpiter en la época (Standish, JPL). */
const jupiter = (jd) => 34.39644051 + (3034.74612775 * (jd - 2451545)) / 36525
let L4 = 0, L5 = 0
for (const o of all) {
  // La posición media dice a qué lado de Júpiter vive cada uno.
  const d = ((o.om + o.w + o.ma - jupiter(o.epoch)) % 360 + 540) % 360 - 180
  o.side = d
  if (d > 0) L4++
  else L5++
}
const trojans = all.filter((o) => o.epoch === epoch && o.a > 4.9 && o.a < 5.5 && o.e < 0.32).slice(0, KEEP)
const far = await query('TNO')
const disc = far.filter((o) => o.a > 50 && o.q >= 30 && o.q <= 40)
const scattered = disc.filter((o) => o.epoch === epoch && o.condition_code <= 6 && o.a < 2000)

const u16 = (x) => Math.max(0, Math.min(65535, Math.round(x * 65535)))
const turn = (deg) => u16((((deg % 360) + 360) % 360) / 360)
const pack = (list, a) => list.flatMap((o) => [u16(a(o.a)), u16(o.e), u16(o.i / 180), turn(o.om), turn(o.w), turn(o.ma)])
const out = Uint16Array.from([...pack(trojans, (a) => (a - 4.9) / 0.6), ...pack(scattered, (a) => Math.log(a / 50) / Math.log(40))])
writeFileSync('public/data/regions.bin', new Uint8Array(out.buffer))
const meta = { date: new Date().toISOString().slice(0, 10), epoch, trojans: trojans.length, scattered: scattered.length, known: { trojans: all.length, greeks: L4, trojansL5: L5, scattered: disc.length } }
writeFileSync('src/data/regions.json', JSON.stringify(meta, null, 2) + '\n')
const inc = trojans.map((o) => o.i).sort((a, b) => a - b), spread = trojans.map((o) => Math.abs(o.side)).sort((a, b) => a - b)
console.log(meta, 'inclinación mediana', inc[inc.length >> 1], 'separación', spread[spread.length >> 4], spread[spread.length >> 1], spread.at(-spread.length >> 4))
