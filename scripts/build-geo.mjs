/**
 * Geografía de la Tierra: países, ciudades y fronteras.
 *   node scripts/build-geo.mjs
 * Descarga en `.assets-raw/geo/` Natural Earth 1:10M (dominio público) y GeoNames (CC BY 4.0), y genera:
 *   public/data/places.json   países, regiones y ciudades de más de 15 000 habitantes, con nombres en español e inglés
 *   public/data/borders.bin   fronteras terrestres con dos niveles de detalle (ver `decodeBorders` en src/engine/geo.ts)
 * Fuentes y licencias: ver CREDITS.md.
 */
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import zlib from 'node:zlib'

const RAW = '.assets-raw/geo'
const GN = 'https://download.geonames.org/export/dump/'
const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'

async function download(name, base) {
  const file = path.join(RAW, name)
  if (fs.existsSync(file)) return file
  fs.mkdirSync(RAW, { recursive: true })
  const r = await fetch(base + name)
  if (!r.ok) throw new Error(`${r.status} ${base + name}`)
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()))
  return file
}
/** Flujo de texto de un archivo dentro de un ZIP, sin descomprimirlo en el disco. */
function unzip(file, entry) {
  const b = fs.readFileSync(file)
  let p = b.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'))
  for (p = b.readUInt32LE(p + 16); b.readUInt32LE(p) === 0x02014b50; p += 46 + b.readUInt16LE(p + 28) + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32)) {
    if (b.toString('utf8', p + 46, p + 46 + b.readUInt16LE(p + 28)) !== entry) continue
    const size = b.readUInt32LE(p + 20), at = b.readUInt32LE(p + 42)
    const from = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28)
    const z = zlib.createInflateRaw()
    z.end(b.subarray(from, from + size))
    return readline.createInterface({ input: z, crlfDelay: Infinity })
  }
  throw new Error(`Falta ${entry}`)
}
const rows = (file) => fs.readFileSync(file, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split('\t'))
const round = (v, n) => Math.round(v * 10 ** n) / 10 ** n

// Ciudades: solo núcleos de población actuales; los barrios (PPLX) duplicarían cada gran ciudad.
const CODES = new Set(['PPL', 'PPLA', 'PPLA2', 'PPLA3', 'PPLA4', 'PPLA5', 'PPLC', 'PPLG', 'PPLS'])
const cities = []
for await (const l of unzip(await download('cities15000.zip', GN), 'cities15000.txt')) {
  const c = l.split('\t')
  if (CODES.has(c[7])) cities.push({ id: c[0], name: c[1], lat: +c[4], lon: +c[5], code: c[7], cc: c[8], region: `${c[8]}.${c[10]}`, pop: +c[14] })
}
const regions = new Map(rows(await download('admin1CodesASCII.txt', GN)).map((r) => [r[0], { name: r[1], id: r[3].trim() }]))

// Nombres en español e inglés: primero el marcado como preferido.
const wanted = new Set([...cities.map((c) => c.id), ...[...regions.values()].map((r) => r.id)])
const names = new Map()
for await (const l of unzip(await download('alternateNamesV2.zip', GN), 'alternateNamesV2.txt')) {
  const [, id, lang, name, preferred, short, slang, old] = l.split('\t')
  if ((lang !== 'es' && lang !== 'en') || !wanted.has(id) || slang === '1' || old === '1') continue
  const rank = (preferred === '1' ? 2 : 0) + (short === '1' ? 0 : 1), key = `${lang}${id}`
  if (!names.has(key) || names.get(key).rank < rank) names.set(key, { name, rank })
}
const named = (lang, id, name) => names.get(lang + id)?.name ?? name

/** Códigos ISO que Natural Earth deja sin asignar. */
const OWN = { SAH: 'EH', PSX: 'PS', KOS: 'XK' }
const intl = { es: new Intl.DisplayNames('es', { type: 'region' }), en: new Intl.DisplayNames('en', { type: 'region' }) }
// Países: nombres y punto de rótulo de Natural Earth.
const ne = JSON.parse(fs.readFileSync(await download('ne_10m_admin_0_countries.geojson', NE), 'utf8'))
const shoelace = (ring) => Math.abs(ring.reduce((s, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + (x * v - u * y) * Math.cos((y * Math.PI) / 180) }, 0)) / 2
const countries = ne.features.map(({ properties: p, geometry: g }) => {
  const polys = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map((q) => q[0])
  const main = polys.reduce((a, b) => (shoelace(b) > shoelace(a) ? b : a))
  // Extensión de la parte principal: sirve para elegir la altura de la cámara.
  const xs = main.map((q) => q[0]), ys = main.map((q) => q[1]), lat = p.LABEL_Y
  const span = Math.max((Math.max(...ys) - Math.min(...ys)) * 111.2, (Math.max(...xs) - Math.min(...xs)) * 111.2 * Math.cos((lat * Math.PI) / 180))
  const cc = p.ISO_A2_EH !== '-99' ? p.ISO_A2_EH : (OWN[p.ADM0_A3] ?? p.ADM0_A3)
  // Nombres de uso común (CLDR); los de Natural Earth son a veces los oficiales o están anticuados.
  const name = (lang, fallback) => (cc.length === 2 ? intl[lang].of(cc) : fallback)
  return { cc, es: name('es', p.NAME_ES || p.NAME_LONG), en: name('en', p.NAME_EN || p.NAME_LONG), lon: round(p.LABEL_X, 2), lat: round(lat, 2), span: Math.round(Math.max(20, span)), pop: p.POP_EST, rank: p.LABELRANK, type: p.TYPE }
}).filter((c) => c.cc.length === 2 || (c.type !== 'Lease' && c.type !== 'Indeterminate'))
const seen = new Set()
const list = countries.sort((a, b) => b.pop - a.pop).filter((c) => !seen.has(c.cc) && seen.add(c.cc))
// GeoNames separa algunos territorios que Natural Earth incluye en su país: se añaden solo como referencia.
const info = new Map(rows(await download('countryInfo.txt', GN)).map((r) => [r[0], r[4]]))
const extra = [...new Set(cities.map((c) => c.cc))].filter((cc) => !seen.has(cc)).map((cc) => ({ cc, es: intl.es.of(cc) ?? info.get(cc), en: intl.en.of(cc) ?? info.get(cc) }))
const ccs = [...list, ...extra].map((c) => c.cc)

const regionIds = [...new Set(cities.map((c) => c.region))].filter((r) => regions.has(r))
const out = {
  // [código, español, inglés, longitud, latitud, extensión en km, población, importancia]; los tres primeros si es solo referencia.
  countries: [...list.map((c) => [c.cc, c.es, c.en, c.lon, c.lat, c.span, c.pop, c.rank]), ...extra.map((c) => [c.cc, c.es, c.en])],
  regions: regionIds.map((k) => { const r = regions.get(k), es = named('es', r.id, r.name), en = named('en', r.id, r.name); return es === en ? [es] : [es, en] }),
  // [español, inglés o 0, nombre local o 0, país, región, longitud, latitud, miles de habitantes, capital]
  cities: cities.sort((a, b) => b.pop - a.pop).map((c) => {
    const es = named('es', c.id, c.name), en = named('en', c.id, c.name)
    return [es, en === es ? 0 : en, c.name === es || c.name === en ? 0 : c.name, ccs.indexOf(c.cc), regionIds.indexOf(c.region), round(c.lon, 3), round(c.lat, 3), round(c.pop / 1000, 1), c.code === 'PPLC' ? 1 : 0]
  }),
}
fs.writeFileSync('public/data/places.json', JSON.stringify(out))

/** Douglas–Peucker en grados, con la longitud corregida por la latitud. */
function simplify(pts, tol) {
  const keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]]
  keep[0] = keep[pts.length - 1] = 1
  while (stack.length) {
    const [a, b] = stack.pop(), k = Math.cos((pts[a][1] * Math.PI) / 180), dx = (pts[b][0] - pts[a][0]) * k, dy = pts[b][1] - pts[a][1], n = dx * dx + dy * dy
    let far = tol, at = -1
    for (let i = a + 1; i < b; i++) {
      const x = (pts[i][0] - pts[a][0]) * k, y = pts[i][1] - pts[a][1], t = n ? Math.max(0, Math.min(1, (x * dx + y * dy) / n)) : 0
      const d = Math.hypot(x - dx * t, y - dy * t)
      if (d > far) { far = d; at = i }
    }
    if (at > 0) { keep[at] = 1; stack.push([a, at], [at, b]) }
  }
  return pts.filter((_, i) => keep[i])
}
// Fronteras: primero la versión sencilla, para verlas desde lejos, y luego la detallada. Cada una lleva
// [n.º de tramos] y, por tramo, [n.º de puntos, 1 si está en disputa, longitud y latitud iniciales] y las
// diferencias entre puntos. Todo en Int32 e Int16 con pasos de 0,0005°.
const lines = JSON.parse(fs.readFileSync(await download('ne_10m_admin_0_boundary_lines_land.geojson', NE), 'utf8')).features
const kinds = new Map(), parts = []
const STEP = 0.0005
const i32 = (...v) => parts.push(Buffer.from(new Int32Array(v).buffer))
let count = []
for (const tol of [0.03, 0.002]) {
  const segs = lines.filter(({ properties: p }) => !/lease|overlay|unrecognized/i.test(p.FEATURECLA)).flatMap(({ properties: p, geometry: g }) =>
    (g.type === 'LineString' ? [g.coordinates] : g.coordinates).map((c) => ({ disputed: /International boundary/i.test(p.FEATURECLA) ? 0 : 1, pts: simplify(c, tol).map(([x, y]) => [Math.round(x / STEP), Math.round(y / STEP)]) })))
  i32(segs.length)
  for (const { disputed, pts } of segs) {
    // Un salto que no cabe en 16 bits se parte en varios.
    const d = []
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), 1) / 32000)
      for (let k = 1; k <= n; k++) d.push(Math.round((dx * k) / n) - Math.round((dx * (k - 1)) / n), Math.round((dy * k) / n) - Math.round((dy * (k - 1)) / n))
    }
    i32(d.length / 2, disputed, ...pts[0])
    parts.push(Buffer.from(new Int16Array(d).buffer))
  }
  count.push(segs.reduce((n, q) => n + q.pts.length, 0))
}
for (const { properties: p } of lines) kinds.set(p.FEATURECLA, (kinds.get(p.FEATURECLA) ?? 0) + 1)
fs.writeFileSync('public/data/borders.bin', Buffer.concat(parts))
console.log(kinds)
console.log(`${list.length} países, ${extra.length} territorios más, ${regionIds.length} regiones, ${cities.length} ciudades, ${count.join(' y ')} puntos de frontera`)
for (const f of ['places.json', 'borders.bin']) { const b = fs.readFileSync(`public/data/${f}`); console.log(f, b.length, 'bytes;', zlib.gzipSync(b).length, 'comprimido') }
