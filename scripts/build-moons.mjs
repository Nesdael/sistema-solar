/**
 * Mapas de las lunas de Júpiter, Saturno y Neptuno, suelo y lagos de Titán, y color real de Neptuno.
 *   node scripts/build-moons.mjs
 * Mosaicos del USGS Astrogeology y de NASA Solar System Treks (dominio público). Se ejecuta después de
 * build-assets.mjs, cuyos mapas aportan el brillo general de algunas lunas: los mosaicos lo igualan.
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
import { thumb } from './thumb.mjs'

const RAW = '.assets-raw/moons', OUT = 'public/textures', W = 4096, H = 2048
const USGS = 'https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/'
const TREK = 'https://trek.nasa.gov/tiles/'
fs.mkdirSync(RAW, { recursive: true })
sharp.cache(false)

async function get(url, file) {
  const p = path.join(RAW, file)
  if (!fs.existsSync(p)) {
    const r = await fetch(url)
    if (!r.ok) throw new Error(`${r.status} ${url}`)
    fs.mkdirSync(path.dirname(p), { recursive: true })
    fs.writeFileSync(p, Buffer.from(await r.arrayBuffer()))
  }
  return p
}
/** Imagen en RGB de coma flotante, con 1 donde hay datos. `half`: el original empieza en el meridiano 0. */
async function load(src, half = false, floor = 3) {
  const { data, info } = await sharp(src, { limitInputPixels: false }).resize(W, H, { fit: 'fill' }).toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
  const n = info.channels, c = new Float32Array(W * H * 3), a = new Float32Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const s = (y * W + ((x + (half ? W / 2 : 0)) % W)) * n, o = y * W + x
    const [r, g, b] = n >= 3 ? [data[s], data[s + 1], data[s + 2]] : [data[s], data[s], data[s]]
    a[o] = Math.max(r, g, b) > floor && (n === 4 ? data[s + 3] > 200 : n === 2 ? data[s + 1] > 200 : true) ? 1 : 0
    c.set([r, g, b], o * 3)
  }
  return { c, a }
}
async function usgs(name, half) { return load(await get(`${USGS}${name}.tif`, `${name}.tif`), half) }
async function trek(name, z, ext, half) {
  const tiles = []
  for (let y = 0; y < 2 ** z; y++) for (let x = 0; x < 2 ** (z + 1); x++) {
    const p = await get(`${TREK}${name}/1.0.0/default/default028mm/${z}/${y}/${x}.${ext}`, `trek/${path.basename(name)}/${z}-${y}-${x}.${ext}`)
    tiles.push({ input: p, left: x * 256, top: y * 256 })
  }
  const png = await sharp({ create: { width: 512 * 2 ** z, height: 256 * 2 ** z, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(tiles).png().toBuffer()
  return load(png, half)
}

/** Rellena lo nunca fotografiado con el color medio de alrededor, sin inventar detalle (push-pull). */
function fill({ c, a }) {
  const L = [{ w: W, h: H, d: new Float32Array(W * H * 4) }], shrunk = erode(a, 3)
  for (let i = 0; i < W * H; i++) { const k = shrunk[i]; L[0].d.set([c[i * 3] * k, c[i * 3 + 1] * k, c[i * 3 + 2] * k, k], i * 4) }
  while (L.at(-1).h > 2) {
    const p = L.at(-1), w = p.w / 2, h = p.h / 2, d = new Float32Array(w * h * 4)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4
      for (const s of [(y * 2 * p.w + x * 2) * 4, (y * 2 * p.w + x * 2 + 1) * 4, ((y * 2 + 1) * p.w + x * 2) * 4, ((y * 2 + 1) * p.w + x * 2 + 1) * 4]) for (let k = 0; k < 4; k++) d[o + k] += p.d[s + k]
      if (d[o + 3] > 1) { const s = d[o + 3]; for (let k = 0; k < 4; k++) d[o + k] /= s }
    }
    L.push({ w, h, d })
  }
  const top = L.at(-1).d, sum = [0, 0, 0, 0]
  for (let i = 0; i < top.length; i++) sum[i % 4] += top[i]
  for (let i = 0; i < top.length; i += 4) if (top[i + 3] < 1) for (let k = 0; k < 4; k++) top[i + k] += (sum[k] / sum[3]) * (1 - top[i + 3])
  for (let l = L.length - 2; l >= 0; l--) {
    const { w, h, d } = L[l], q = L[l + 1]
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4, m = 1 - d[o + 3]
      if (m <= 0) continue
      const fx = (x - 0.5) / 2, fy = Math.max(0, Math.min(q.h - 1, (y - 0.5) / 2)), x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, y1 = Math.min(q.h - 1, y0 + 1)
      const at = (xx, yy, k) => q.d[(yy * q.w + ((xx + q.w) % q.w)) * 4 + k]
      for (let k = 0; k < 3; k++) d[o + k] += m * ((at(x0, y0, k) * (1 - tx) + at(x0 + 1, y0, k) * tx) * (1 - ty) + (at(x0, y1, k) * (1 - tx) + at(x0 + 1, y1, k) * tx) * ty)
      d[o + 3] = 1
    }
  }
  for (let i = 0; i < W * H; i++) for (let k = 0; k < 3; k++) c[i * 3 + k] = L[0].d[i * 4 + k]
  return c
}
function erode(a, r) {
  const o = new Float32Array(a.length)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let ok = a[y * W + x]
    for (const [dx, dy] of [[-r, 0], [r, 0], [0, -r], [0, r]]) { const yy = y + dy; if (yy >= 0 && yy < H) ok = Math.min(ok, a[yy * W + ((x + dx + W) % W)]) }
    o[y * W + x] = ok
  }
  return o
}
const lum = (c, i) => c[i * 3] * 0.299 + c[i * 3 + 1] * 0.587 + c[i * 3 + 2] * 0.114
/** Brillo desenfocado, sin costura en el borde. */
async function soft(c, sigma) {
  const g = Buffer.alloc(W * H)
  for (let i = 0; i < W * H; i++) g[i] = Math.max(0, Math.min(255, lum(c, i)))
  const s = await sharp(g, { raw: { width: W, height: H, channels: 1 } }).resize(W / 4, H / 4).extend({ left: 256, right: 256, extendWith: 'repeat' }).toColourspace('b-w').raw().toBuffer()
  const t = await sharp(s, { raw: { width: W / 4 + 512, height: H / 4, channels: 1 } }).blur(sigma / 4).toColourspace('b-w').raw().toBuffer()
  const cut = await sharp(t, { raw: { width: W / 4 + 512, height: H / 4, channels: 1 } }).extract({ left: 256, top: 0, width: W / 4, height: H / 4 }).toColourspace('b-w').raw().toBuffer()
  return sharp(cut, { raw: { width: W / 4, height: H / 4, channels: 1 } }).resize(W, H).toColourspace('b-w').raw().toBuffer()
}
async function save(name, c, tiers, channels = 3, quality = 84) {
  const b = Buffer.alloc(W * H * channels)
  for (let i = 0; i < b.length; i++) b[i] = Math.max(0, Math.min(255, Math.round(c[i])))
  for (const t of tiers) {
    const f = `${OUT}/${name}_${t / 1024}k.webp`
    await sharp(b, { raw: { width: W, height: H, channels } }).resize(t, t / 2).webp({ quality }).toFile(f)
    console.log(f, (fs.statSync(f).size / 1024).toFixed(0), 'KB')
  }
}
const map = (c, f) => { for (let i = 0; i < W * H; i++) { const p = f(c[i * 3], c[i * 3 + 1], c[i * 3 + 2], i); c[i * 3] = p[0]; c[i * 3 + 1] = p[1]; c[i * 3 + 2] = p[2] } return c }
const tint = (r, g, b, sat = 1) => (x, y, z) => { const l = x * 0.299 + y * 0.587 + z * 0.114; return [(l + (x - l) * sat) * r, (l + (y - l) * sat) * g, (l + (z - l) * sat) * b] }
/** Los mapas que había antes de rehacerlos, para el brillo general. */
async function old(id, tier = '1k') {
  const keep = path.join(RAW, `${id}_antes.webp`)
  if (!fs.existsSync(keep)) fs.copyFileSync(`${OUT}/${id}_${tier}.webp`, keep)
  return (await load(keep)).c
}

const only = process.argv.slice(2), want = (id) => !only.length || only.includes(id)

if (want('io')) await save('io', map(fill(await usgs('Io_GalileoSSI-Voyager_Global_Mosaic_ClrMerge_1km')), tint(1.27, 1.24, 1.22, 0.78)), [1024, 2048, 4096])
if (want('europa')) {
  const detail = fill(await usgs('Europa_Voyager_GalileoSSI_global_mosaic_500m', true)), color = fill(await trek('Europa/EQ/Europa_Voyager_Galileo_Blend_ColorMosaic', 2, 'png'))
  const a = await soft(detail, 60)
  // Color de un mosaico y detalle del otro.
  await save('europa', map(color, (r, g, b, i) => { const k = (0.35 + 0.65 * (lum(detail, i) / Math.max(20, a[i])) ** 1.7) * 1.02, l = r * 0.299 + g * 0.587 + b * 0.114, s = 0.8; return [(l + (r - l) * s) * k, (l + (g - l) * s) * k * 0.955, (l + (b - l) * s) * k * 0.92] }), [1024, 2048, 4096])
}
if (want('ganymede')) await save('ganymede', map(fill(await usgs('Ganymede_Voyager_GalileoSSI_Global_ClrMosaic_1435m', true)), tint(1.27, 1.17, 1.07, 0.45)), [1024, 2048, 4096])
if (want('callisto')) await save('callisto', map(fill(await usgs('Callisto_Voyager_GalileoSSI_global_mosaic_1km', true)), (g) => { const k = 46 + g * 0.95; return [k * 1.0, k * 0.92, k * 0.82] }), [1024, 2048, 4096])
if (want('mimas')) {
  const zip = await get(`${USGS}Mimas/Cassini_DLR_Mimas.zip`, 'Mimas.zip')
  if (!fs.existsSync(`${RAW}/Cassini_DLR`)) execFileSync('tar', ['-xf', path.basename(zip)], { cwd: RAW })
  await save('mimas', map(fill(await load(`${RAW}/Cassini_DLR/MI_170630_DLR_basemap.tif`)), (g) => { const k = 62 + g * 1.05; return [k, k * 0.99, k * 0.975] }), [1024, 2048, 4096])
}
for (const [id, file, base, gain, keep, color] of [
  ['tethys', 'Tethys_Cassini_mosaic_global_293m', 78, 1, 0, [1, 0.99, 0.97]], ['dione', 'Dione_Cassini_Voyager_mosaic_global_154m', 40, 1.1, 0.55, [1, 0.985, 0.96]],
  ['rhea', 'Rhea_Cassini_Voyager_mosaic_global_417m', 58, 1.02, 0, [1, 0.98, 0.95]], ['iapetus', 'Iapetus_Cassini_Voyager_mosaic_global_783m', 30, 1.3, 1, [1, 0.95, 0.87]],
]) if (want(id)) {
  const c = fill(await usgs(file)), before = keep ? await soft(await old(id), 26) : null, now = keep ? await soft(c, 26) : null
  await save(id, map(c, (g, _g, _b, i) => {
    let k = base + g * gain
    // Devuelve a cada zona su brillo real, que el mosaico iguala.
    if (before) k *= 1 + keep * (Math.max(24, before[i]) / 215 / Math.max(0.5, (base + now[i] * gain) / 170) - 1)
    return [k * color[0], k * color[1], k * color[2]]
  }), [1024, 2048, 4096])
}
if (want('triton')) await save('triton', map(fill(await usgs('Triton_Voyager2_ClrMosaic_GlobalFill_600m')), tint(1.12, 1.03, 1, 0.45)), [1024, 2048, 4096])
if (want('neptune')) {
  // Los azules intensos de Voyager 2 estaban realzados: el color real es pálido, apenas más azul que el de Urano (Irwin y otros, 2024).
  const c = await old('neptune', '2k')
  let mean = 0
  for (let i = 0; i < W * H; i++) mean += lum(c, i) / (W * H)
  await save('neptune', map(c, (r, g, b) => { const l = r * 0.299 + g * 0.587 + b * 0.114, k = (l / mean) ** 1.1, q = 0.12; return [k * 104 * (1 - q) + r * q, k * 146 * (1 - q) + g * q, k * 176 * (1 - q) + b * q] }), [1024, 2048], 3, 92)
}
if (want('titan_surface')) {
  // Infrarrojo de Cassini (ISS) y, encima, los lagos que ve el radar.
  const g = fill(await usgs('Titan_ISS_P19658_Mosaic_Global_4km', true)), sar = await trek('Titan/EQ/Titan_SAR_HiSAR_MosaicThru_T104_Jan2015_clon180_128ppd', 3, 'png', true)
  const dark = new Float32Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, lat = 90 - ((y + 0.5) / H) * 180, lon = ((x + 0.5) / W) * 360 - 180
    // Mares y lagos del norte y, en el sur, solo Ontario Lacus: en el ecuador lo oscuro son dunas.
    const zone = lat > 57 || (Math.abs(lat + 72.5) < 4 && Math.abs(Math.abs(lon) - 177) < 12)
    dark[i] = zone && sar.a[i] && sar.c[i * 3] < 34 ? 255 : 0
  }
  const sm = await sharp(Buffer.from(dark), { raw: { width: W, height: H, channels: 1 } }).blur(2.6).toColourspace('b-w').raw().toBuffer(), lake = new Float32Array(W * H)
  for (let i = 0; i < W * H; i++) lake[i] = Math.max(0, Math.min(255, (sm[i] - 105) * 5))
  await save('titan_lakes', lake, [1024, 2048], 1)
  await save('titan_surface', map(g, (v, _g, _b, i) => { const t = Math.max(0, Math.min(1, v / 235)) ** 1.15, k = lake[i] / 255, c = [58 + 170 * t, 38 + 122 * t, 20 + 72 * t]; return c.map((q, j) => q * (1 - k) + [14, 12, 12][j] * k) }), [1024, 2048])
}
for (const id of ['io', 'europa', 'ganymede', 'callisto', 'mimas', 'tethys', 'dione', 'rhea', 'iapetus', 'triton', 'neptune']) if (want(id)) await thumb(id, `${OUT}/${id}_1k.webp`)
