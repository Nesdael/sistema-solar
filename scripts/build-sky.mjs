/**
 * Cielo de fondo a partir de datos reales. Uso: node scripts/build-sky.mjs [carpeta-de-originales]
 *
 * - milkyway_2020_8k_gal.exr: https://svs.gsfc.nasa.gov/4851 (Vía Láctea de Gaia DR2, sin las estrellas brillantes)
 * - lambda_halpha_fwhm06_0512.fits: https://lambda.gsfc.nasa.gov (emisión Hα de Finkbeiner 2003: nebulosas reales)
 * - stars.8.json: catálogo de d3-celestial hasta magnitud 8
 *
 * Los dos mapas comparten proyección: coordenadas galácticas, centro en l = 0 y longitud creciente a la izquierda.
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import * as THREE from 'three'
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js'

const SOURCES = {
  'milkyway_2020_8k_gal.exr': 'https://svs.gsfc.nasa.gov/vis/a000000/a004800/a004851/milkyway_2020_8k_gal.exr',
  'lambda_halpha_fwhm06_0512.fits': 'https://lambda.gsfc.nasa.gov/data/foregrounds/halpha/lambda_halpha_fwhm06_0512.fits',
  'stars.8.json': 'https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/stars.8.json',
}
const dir = process.argv[2] ?? '.assets-raw'
fs.mkdirSync(dir, { recursive: true })
async function raw(name) {
  const f = path.join(dir, name)
  if (!fs.existsSync(f)) {
    const r = await fetch(SOURCES[name])
    if (!r.ok) throw new Error(`${r.status} ${SOURCES[name]}`)
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()))
  }
  return fs.readFileSync(f)
}

// 1. Catálogo en 6 bytes por estrella: ascensión recta, declinación, magnitud y B−V. De más a menos brillante.
const stars = JSON.parse(await raw('stars.8.json')).features
  .map((f) => [((f.geometry.coordinates[0] % 360) + 360) % 360, f.geometry.coordinates[1], f.properties.mag, Number(f.properties.bv || 0.5) || 0.5])
  .sort((a, b) => a[2] - b[2])
const bin = Buffer.alloc(stars.length * 6)
stars.forEach(([ra, dec, mag, bv], i) => {
  bin.writeUInt16LE(Math.round((ra / 360) * 65535), i * 6)
  bin.writeInt16LE(Math.round((dec / 90) * 32767), i * 6 + 2)
  bin.writeUInt8(Math.round(Math.min(12.5, Math.max(0, mag + 2)) * 20), i * 6 + 4)
  bin.writeUInt8(Math.round(Math.min(2.5, Math.max(-0.5, bv)) * 80 + 40), i * 6 + 5)
})
fs.mkdirSync('public/data', { recursive: true })
fs.writeFileSync('public/data/stars.bin', bin)
console.log('estrellas', stars.length, bin.length)

// 2. Vía Láctea.
const exr = await raw('milkyway_2020_8k_gal.exr')
const loader = new EXRLoader()
loader.setDataType(THREE.FloatType)
const sky = loader.parse(exr.buffer.slice(exr.byteOffset, exr.byteOffset + exr.length))
const { width: W, height: H } = sky

// 3. Emisión del hidrógeno, en HEALPix con orden anidado.
const fits = await raw('lambda_halpha_fwhm06_0512.fits')
const NSIDE = 512, NPIX = 12 * NSIDE * NSIDE
const start = (() => {
  // Los datos empiezan tras el segundo bloque de cabecera (bloques de 2880 bytes).
  let at = 0
  for (let ends = 0; ends < 2; at += 2880) for (let c = 0; c < 2880; c += 80) if (fits.toString('latin1', at + c, at + c + 8) === 'END     ') { ends++; break }
  return at
})()
const spread = (v) => { let r = 0; for (let i = 0; i < 9; i++) r |= ((v >> i) & 1) << (2 * i); return r }
const SPREAD = Array.from({ length: NSIDE }, (_, i) => spread(i))
/** Píxel HEALPix anidado de una dirección (Górski et al. 2005). */
function pixel(z, phi) {
  const za = Math.abs(z), tt = (((phi / (Math.PI / 2)) % 4) + 4) % 4
  let face, ix, iy
  if (za <= 2 / 3) {
    const a = NSIDE * (0.5 + tt), b = NSIDE * z * 0.75
    const jp = Math.floor(a - b), jm = Math.floor(a + b)
    const fp = Math.floor(jp / NSIDE), fm = Math.floor(jm / NSIDE)
    face = fp === fm ? (fp & 3) + 4 : fp < fm ? fp & 3 : (fm & 3) + 8
    ix = jm & (NSIDE - 1)
    iy = NSIDE - (jp & (NSIDE - 1)) - 1
  } else {
    const n = Math.min(3, Math.floor(tt)), tp = tt - n, tmp = NSIDE * Math.sqrt(3 * (1 - za))
    const jp = Math.min(NSIDE - 1, Math.floor(tp * tmp)), jm = Math.min(NSIDE - 1, Math.floor((1 - tp) * tmp))
    if (z >= 0) { face = n; ix = NSIDE - jm - 1; iy = NSIDE - jp - 1 } else { face = n + 8; ix = jp; iy = jm }
  }
  return face * NSIDE * NSIDE + SPREAD[ix] + 2 * SPREAD[iy]
}
const rayleigh = (p) => fits.readFloatBE(start + Math.min(NPIX - 1, p) * 4)

const hw = 2048, hh = 1024
const ha = new Float32Array(hw * hh)
for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) {
  let s = 0
  for (const dy of [0.25, 0.75]) for (const dx of [0.25, 0.75]) {
    const b = Math.PI * (0.5 - (j + dy) / hh), l = Math.PI * (1 - (2 * (i + dx)) / hw)
    s += rayleigh(pixel(Math.sin(b), l))
  }
  ha[j * hw + i] = Math.max(0, s / 4)
}
/** Va de 1 a más de 5000 rayleighs: se comprime para que convivan las nebulosas tenues y las intensas. */
const glow = (r) => { const x = Math.log10(1 + Math.max(0, r - 6) / 14) / 2.6; return Math.min(1, x) ** 1.7 }
const G = new Float32Array(hw * hh).map((_, i) => glow(ha[i]))
const sample = (x, y) => {
  const fx = x - 0.5, fy = Math.min(hh - 1.001, Math.max(0, y - 0.5)), i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j
  const a = (i + hw) % hw, b = (i + 1) % hw
  return (G[j * hw + a] * (1 - u) + G[j * hw + b] * u) * (1 - v) + (G[(j + 1) * hw + a] * (1 - u) + G[(j + 1) * hw + b] * u) * v
}

// 4. Mezcla. El factor 1/STARS lo deshace el shader del cielo.
const STARS = 9, NEBULA = [0.36, 0.1, 0.125]
const srgb = (x) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)
const out = Buffer.alloc(W * H * 3)
for (let y = 0; y < H; y++) {
  const row = (H - 1 - y) * W * 4
  for (let x = 0; x < W; x++) {
    const g = sample(((x + 0.5) / W) * hw, ((y + 0.5) / H) * hh)
    for (let c = 0; c < 3; c++) {
      const v = 1 - Math.exp(-(sky.data[row + x * 4 + c] * STARS + g * NEBULA[c]))
      // Un poco de ruido evita bandas en los tonos más oscuros.
      out[(y * W + x) * 3 + c] = Math.max(0, Math.min(255, Math.round(srgb(v) * 255 + Math.random() - 0.5)))
    }
  }
}
const img = () => sharp(out, { raw: { width: W, height: H, channels: 3 }, limitInputPixels: false })
for (const [name, w, q] of [['8k', 8192, 66], ['4k', 4096, 78], ['2k', 2048, 62]]) {
  const f = `public/textures/milky_way_${name}.webp`
  await img().resize(w).webp({ quality: q, smartSubsample: true }).toFile(f)
  console.log(f, fs.statSync(f).size)
}
