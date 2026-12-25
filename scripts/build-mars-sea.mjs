/** Curva hipsométrica de Marte: superficie cubierta y agua necesaria para cada nivel del mar. Escribe `src/data/marsSea.json`. */
import { readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const R = 3389.5, { low, high } = JSON.parse(readFileSync('src/data/relief.json', 'utf8')).mars
const { data, info } = await sharp('public/textures/mars_height_1k.webp').greyscale().raw().toBuffer({ resolveWithObject: true })
const { width: w, height: h, channels: c } = info, levels = []
for (let km = -7; km <= 2.001; km += 0.25) levels.push(+km.toFixed(2))
const area = levels.map(() => 0), water = levels.map(() => 0)
let all = 0
for (let y = 0; y < h; y++) {
  const k = Math.cos(((y + 0.5) / h - 0.5) * Math.PI)
  all += k * w
  for (let x = 0; x < w; x++) {
    const z = (low + ((high - low) * data[(y * w + x) * c]) / 255) * R
    levels.forEach((s, i) => { if (z < s) { area[i] += k; water[i] += k * (s - z) } })
  }
}
// Agua como espesor medio si cubriera todo el planeta, en metros.
writeFileSync('src/data/marsSea.json', JSON.stringify({ from: levels[0], step: 0.25, area: area.map((a) => +(a / all).toFixed(4)), depth: water.map((a) => Math.round((a / all) * 1000)) }) + '\n')
