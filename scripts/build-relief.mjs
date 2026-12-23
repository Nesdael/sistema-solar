/**
 * Relieve medido de Mercurio, Venus, la Tierra, la Luna y Marte.
 *   node scripts/build-relief.mjs
 * Descarga los modelos de elevación (unos 3,2 GB) en `.assets-raw/dem/` y genera, por cuerpo:
 *   public/textures/<id>_slopes_<nivel>.webp  mitad superior: pendiente este; mitad inferior: pendiente norte
 *   public/textures/<id>_height_1k.webp       altura
 *   src/data/relief.json                      escala de ambos mapas
 * Todo en proyección equirectangular con el meridiano 0 en el centro. Fuentes y licencias: ver CREDITS.md.
 */
import fs from 'node:fs'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'
import sharp from 'sharp'

const RAW = '.assets-raw/dem'
const USGS = 'https://planetarymaps.usgs.gov/mosaic/'
/** Metros por unidad del archivo, radio medio en metros y longitud del centro del mapa, si no es 0. `sea`: el nivel 0 es el del mar y el fondo oceánico se aplana. */
const DEMS = {
  mercury: { url: USGS + 'Mercury_Messenger_USGS_DEM_Global_665m_v2.tif', unit: 0.5, radius: 2439700, center: 180 },
  venus: { url: USGS + 'Venus_Magellan_Topography_Global_4641m_v02.tif', unit: 1, radius: 6051800 },
  earth: { url: 'https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/60s/60s_surface_elev_gtif/ETOPO_2022_v1_60s_N90W180_surface.tif', unit: 1, radius: 6371000, sea: true },
  moon: { url: 'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/ldem_16_uint.tif', unit: 0.5, radius: 1737400 },
  mars: { url: USGS + 'Mars_MGS_MOLA_DEM_mosaic_global_463m.tif', unit: 1, radius: 3389500 },
}
const W = 4096, H = 2048
const SLOPES = { '1k': 1024, '2k': 2048, '4k': 4096 }

async function download(id, url) {
  const file = path.join(RAW, `${id}.tif`)
  if (fs.existsSync(file)) return file
  fs.mkdirSync(RAW, { recursive: true })
  const r = await fetch(url)
  if (!r.ok || !(r.headers.get('content-type') ?? '').includes('tif')) throw new Error(`${r.status} ${url}`)
  await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(file + '.part'))
  fs.renameSync(file + '.part', file)
  return file
}

/** Lector mínimo de TIFF de 16 bits sin comprimir: sharp recorta a cero las alturas negativas. */
function openTiff(file) {
  const fd = fs.openSync(file)
  const read = (at, size) => { const b = Buffer.alloc(size); if (fs.readSync(fd, b, 0, size, at) !== size) throw new Error(`${file} está incompleto`); return b }
  const head = read(0, 8)
  if (head.readUInt32LE(0) !== 0x002a4949) throw new Error(`TIFF no admitido: ${file}`)
  const at = head.readUInt32LE(4), n = read(at, 2).readUInt16LE(0), dir = read(at + 2, n * 12), tags = {}
  for (let i = 0; i < n; i++) {
    const size = dir.readUInt16LE(i * 12 + 2) === 3 ? 2 : 4, count = dir.readUInt32LE(i * 12 + 4)
    if (![3, 4].includes(dir.readUInt16LE(i * 12 + 2))) continue
    const b = size * count <= 4 ? dir.subarray(i * 12 + 8, i * 12 + 12) : read(dir.readUInt32LE(i * 12 + 8), size * count)
    tags[dir.readUInt16LE(i * 12)] = Array.from({ length: count }, (_, k) => (size === 2 ? b.readUInt16LE(k * 2) : b.readUInt32LE(k * 4)))
  }
  const [width] = tags[256], [height] = tags[257], offsets = tags[273], per = tags[278]?.[0] ?? height, signed = tags[339]?.[0] === 2
  if (tags[258][0] !== 16 || tags[259][0] !== 1 || !offsets) throw new Error(`TIFF no admitido: ${file}`)
  const row = (y) => {
    const b = read(offsets[Math.floor(y / per)] + (y % per) * width * 2, width * 2)
    return signed ? new Int16Array(b.buffer, b.byteOffset, width) : new Uint16Array(b.buffer, b.byteOffset, width)
  }
  return { width, height, row, close: () => fs.closeSync(fd) }
}

/** TIFF de coma flotante y comprimido, leído por franjas con sharp. */
async function openFloat(file) {
  const open = () => sharp(file, { limitInputPixels: false })
  const { width, height } = await open().metadata()
  const STRIP = 360
  let from = -1, strip = null
  const row = async (y) => {
    const k = Math.floor(y / STRIP) * STRIP
    if (k !== from) {
      const { data, info } = await open().extract({ left: 0, top: k, width, height: Math.min(STRIP, height - k) }).extractChannel(0).raw({ depth: 'float' }).toBuffer({ resolveWithObject: true })
      const all = new Float32Array(data.buffer, data.byteOffset, data.length / 4)
      strip = info.channels === 1 ? all : all.filter((_, i) => i % info.channels === 0)
      from = k
    }
    return strip.subarray((y - from) * width, (y - from + 1) * width)
  }
  return { width, height, row, close: () => undefined }
}

/** Rellena los huecos con una superficie lisa a partir del terreno vecino, sin detalle inventado (push-pull). */
function fill(d) {
  const levels = [{ w: W, h: H, v: d.map((x) => (Number.isNaN(x) ? 0 : x)), a: d.map((x) => (Number.isNaN(x) ? 0 : 1)) }]
  while (levels.at(-1).w > 4) {
    const p = levels.at(-1), w = p.w / 2, h = p.h / 2, v = new Float32Array(w * h), a = new Float32Array(w * h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x
      for (const j of [0, 1, p.w, p.w + 1]) { const k = 2 * y * p.w + 2 * x + j; v[i] += p.v[k] * p.a[k]; a[i] += p.a[k] }
      if (a[i]) v[i] /= a[i]
      a[i] = a[i] ? 1 : 0
    }
    levels.push({ w, h, v, a })
  }
  for (let l = levels.length - 2; l >= 0; l--) {
    const p = levels[l], q = levels[l + 1]
    const at = (x, y) => q.v[Math.max(0, Math.min(q.h - 1, y)) * q.w + ((x + q.w) % q.w)]
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      if (p.a[y * p.w + x]) continue
      const fx = (x - 0.5) / 2, fy = (y - 0.5) / 2, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0
      p.v[y * p.w + x] = (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty
    }
  }
  d.set(levels[0].v)
}

/** Reduce el modelo por promedio de área, sin contar los píxeles vacíos. Devuelve metros. */
async function reduce(file, { unit, center = 0, sea = false }) {
  const tif = sea ? await openFloat(file) : openTiff(file)
  const sum = new Float64Array(W * H), n = new Uint32Array(W * H)
  const shift = (center / 360) * W
  for (let y = 0; y < tif.height; y++) {
    const px = await tif.row(y), row = Math.floor((y * H) / tif.height) * W
    for (let x = 0; x < tif.width; x++) {
      const v = px[x]
      if (v <= -32000) continue
      const i = row + ((Math.floor((x * W) / tif.width) + shift) % W)
      sum[i] += sea ? Math.max(0, v) : v
      n[i]++
    }
  }
  tif.close()
  const out = new Float32Array(W * H)
  let empty = 0
  for (let i = 0; i < out.length; i++) n[i] ? (out[i] = (sum[i] / n[i]) * unit) : (out[i] = NaN, empty++)
  if (empty) fill(out)
  return { h: out, empty }
}

function half({ w, h, d }) {
  const o = new Float32Array((w * h) / 4), W2 = w / 2
  for (let y = 0; y < h / 2; y++) for (let x = 0; x < W2; x++)
    o[y * W2 + x] = (d[2 * y * w + 2 * x] + d[2 * y * w + 2 * x + 1] + d[(2 * y + 1) * w + 2 * x] + d[(2 * y + 1) * w + 2 * x + 1]) / 4
  return { w: W2, h: h / 2, d: o }
}

/** Pendientes (metros por metro) hacia el este y el norte. */
function slopes({ w, h, d }, radius) {
  const east = new Float32Array(w * h), north = new Float32Array(w * h)
  const dy = (Math.PI * radius) / h
  for (let y = 0; y < h; y++) {
    const c = Math.cos((0.5 - (y + 0.5) / h) * Math.PI)
    // Cerca de los polos los píxeles se estrechan: se mide sobre una distancia similar a la del ecuador.
    const k = Math.min(w / 8, Math.max(1, Math.round(1 / c)))
    const up = Math.max(0, y - 1), dn = Math.min(h - 1, y + 1)
    for (let x = 0; x < w; x++) {
      east[y * w + x] = (d[y * w + ((x + k) % w)] - d[y * w + ((x - k + w) % w)]) / (2 * k * dy * c)
      north[y * w + x] = (d[up * w + x] - d[dn * w + x]) / ((dn - up) * dy)
    }
  }
  return { east, north }
}

const meta = {}
for (const [id, cfg] of Object.entries(DEMS)) {
  if (process.argv[2] && !process.argv.slice(2).includes(id)) continue
  const { h, empty } = await reduce(await download(id, cfg.url), cfg)
  let mean = 0, weight = 0, lo = Infinity, hi = -Infinity
  for (let y = 0; y < H; y++) { const c = Math.cos((0.5 - (y + 0.5) / H) * Math.PI); for (let x = 0; x < W; x++) { mean += h[y * W + x] * c; weight += c } }
  mean = cfg.sea ? 0 : mean / weight
  for (let i = 0; i < h.length; i++) { h[i] -= mean; lo = Math.min(lo, h[i]); hi = Math.max(hi, h[i]) }
  let level = { w: W, h: H, d: h }
  // Escala común a todos los niveles: el percentil 99,8 de la pendiente más fina.
  const fine = slopes(level, cfg.radius)
  const abs = Float32Array.from(fine.east, Math.abs).sort()
  const max = abs[Math.floor(abs.length * 0.998)]
  for (const [t, w] of Object.entries(SLOPES).reverse()) {
    while (level.w > w) level = half(level)
    const { east, north } = slopes(level, cfg.radius)
    const out = Buffer.alloc(w * w)
    const put = (a, o) => { for (let i = 0; i < a.length; i++) out[o + i] = Math.max(1, Math.min(255, Math.round(128 + (a[i] / max) * 127))) }
    put(east, 0)
    put(north, east.length)
    await sharp(out, { raw: { width: w, height: w, channels: 1 } }).webp({ quality: w === 4096 ? 74 : 82, effort: 5 }).toFile(`public/textures/${id}_slopes_${t}.webp`)
    if (t === '1k') {
      const g = Buffer.from(Uint8Array.from(level.d, (v) => Math.round(((v - lo) / (hi - lo)) * 255)))
      await sharp(g, { raw: { width: w, height: w / 2, channels: 1 } }).webp({ lossless: true }).toFile(`public/textures/${id}_height_1k.webp`)
    }
  }
  // Alturas en radios del cuerpo.
  meta[id] = { low: +(lo / cfg.radius).toFixed(6), high: +(hi / cfg.radius).toFixed(6), slope: +max.toFixed(4) }
  console.log(id, `media ${mean.toFixed(0)} m, de ${lo.toFixed(0)} a ${hi.toFixed(0)} m, pendiente ${max.toFixed(3)}, vacíos ${empty}`)
}
const file = 'src/data/relief.json'
const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}
fs.writeFileSync(file, JSON.stringify({ ...old, ...meta }, null, 2) + '\n')
