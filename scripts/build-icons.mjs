// Iconos de la aplicación instalada, a partir de favicon.svg. Uso: node scripts/build-icons.mjs
import { readFileSync } from 'node:fs'
import sharp from 'sharp'

const svg = readFileSync('public/favicon.svg', 'utf8'), draw = svg.replace(/^.*?<rect[^>]*>/s, '').replace('</svg>', '')
const icon = (k, r) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 32 32"><rect width="32" height="32" rx="${r}" fill="#030712"/><g transform="translate(16 16) scale(${k}) translate(-16 -16)">${draw}</g></svg>`)
for (const [name, size, k, r] of [['icon-192', 192, 1, 8], ['icon-512', 512, 1, 8], ['icon-maskable', 512, 0.76, 0], ['apple-touch-icon', 180, 0.86, 0]]) await sharp(icon(k, r)).resize(size).png({ palette: true }).toFile(`public/${name}.png`)
