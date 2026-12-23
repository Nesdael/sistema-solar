/**
 * Estaciones de la Tierra: nieve, vegetación y hielo marino de cada mes.
 *   node scripts/build-earth.mjs
 * Descarga en `.assets-raw/earth/` los doce mapas de Blue Marble Next Generation (NASA, 2004) y la media
 * mensual de hielo marino 1991–2020 (OISST v2, NOAA PSL), y genera public/textures/earth_m<mes>_<nivel>.webp.
 * Cada mapa guarda la diferencia con `earth_4k.webp`, en sRGB: 128 + diferencia / 2. Así el detalle de 8K
 * sirve para todos los meses. Fuentes y licencias: ver CREDITS.md.
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const RAW = '.assets-raw/earth'
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const NASA = 'https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-base/'
const ICE = 'https://psl.noaa.gov/thredds/dodsC/Datasets/noaa.oisst.v2.highres/icec.mon.ltm.1991-2020.nc.ascii?icec.icec[0:1:11][0:1:719][0:1:1439]'
const W = 2048, H = 1024

async function download(name, url) {
  const file = path.join(RAW, name)
  if (fs.existsSync(file)) return file
  fs.mkdirSync(RAW, { recursive: true })
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()))
  return file
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const rgb = (file) => sharp(file).resize(W, H, { fit: 'fill' }).removeAlpha().raw().toBuffer()

/** Concentración de hielo (0–1) por mes, de 1440×720, con la primera fila al norte y la longitud −180 a la izquierda. */
function readIce(file) {
  const out = MONTHS.map(() => new Float32Array(1440 * 720).fill(NaN))
  for (const line of fs.readFileSync(file, 'latin1').split('\n')) {
    const m = /^\[(\d+)\]\[(\d+)\], (.*)/.exec(line)
    if (!m) continue
    const row = (719 - Number(m[2])) * 1440
    m[3].split(',').forEach((v, x) => { if (Number(v) >= 0) out[m[1]][row + ((x + 720) % 1440)] = Number(v) })
  }
  // Los datos no llegan a la costa: se prolongan unas celdas; la máscara de agua recorta lo que cae en tierra.
  for (const g of out) {
    for (let k = 0; k < 4; k++) {
      const prev = g.slice()
      for (let y = 0; y < 720; y++) for (let x = 0; x < 1440; x++) {
        if (!Number.isNaN(prev[y * 1440 + x])) continue
        let s = 0, n = 0
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const v = prev[Math.max(0, Math.min(719, y + dy)) * 1440 + ((x + dx + 1440) % 1440)]
          if (!Number.isNaN(v)) { s += v; n++ }
        }
        if (n) g[y * 1440 + x] = s / n
      }
    }
    for (let i = 0; i < g.length; i++) if (Number.isNaN(g[i])) g[i] = 0
  }
  return out
}
function sample(g, x, y) {
  const fx = ((x + 0.5) / W) * 1440 - 0.5, fy = ((y + 0.5) / H) * 720 - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0
  const at = (a, b) => g[Math.max(0, Math.min(719, b)) * 1440 + ((a + 1440) % 1440)]
  return (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty
}

const base = await rgb('public/textures/earth_4k.webp')
const water = await sharp('public/textures/earth_specular_2k.webp').resize(W, H).extractChannel(0).raw().toBuffer()
const ice = readIce(await download('ice.txt', ICE))
/** Blue Marble deja el mar casi negro: se le suma el azul del agua profunda. */
const SEA = [6, 26, 58]
/** Hielo marino con algo de nieve encima. */
const PACK = [222, 232, 240]

for (const [m, name] of MONTHS.entries()) {
  const id = String(m + 1).padStart(2, '0')
  const map = await rgb(await download(`m${id}.jpg`, `${NASA}${name}/world.2004${id}.3x5400x2700.jpg`))
  const out = Buffer.alloc(W * H * 3)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, w = water[i] / 255, c = smooth(0.12, 0.85, sample(ice[m], x, y)) * w
    for (let k = 0; k < 3; k++) {
      const v = (map[i * 3 + k] + SEA[k] * w) * (1 - c) + PACK[k] * c
      out[i * 3 + k] = Math.round(128 + (Math.min(255, v) - base[i * 3 + k]) / 2)
    }
  }
  const img = sharp(out, { raw: { width: W, height: H, channels: 3 } })
  await img.clone().webp({ quality: 80, effort: 6, smartSubsample: true }).toFile(`public/textures/earth_m${id}_2k.webp`)
  await img.clone().resize(1024, 512).webp({ quality: 78, effort: 6, smartSubsample: true }).toFile(`public/textures/earth_m${id}_1k.webp`)
  console.log(name)
}
