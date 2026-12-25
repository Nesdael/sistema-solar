/**
 * Datos del observatorio. Uso: node scripts/build-observatory.mjs
 *
 * - Figuras, nombres de estrellas y objetos de Messier: d3-celestial (Olaf Frohn, BSD de tres cláusulas).
 * - Mapas de todo el cielo en otras longitudes de onda: servicio hips2fits del CDS de Estrasburgo.
 *
 * Escribe `public/data/sky.json` y `public/textures/sky_*.webp` (coordenadas galácticas, centro en l = 0, longitud creciente a la izquierda).
 */
import fs from 'node:fs'
import sharp from 'sharp'

const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r }
const cel = async (f) => (await get(`https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/${f}.json`)).json()
const [names, lines, starNames, stars, messier] = await Promise.all(['constellations', 'constellations.lines', 'starnames', 'stars.6', 'messier'].map(cel))
const r2 = (v) => Math.round(v * 1000) / 1000, ra = (v) => r2((v + 360) % 360)

// Nombres habituales en español cuando el del catálogo es otro.
const ES = { Ari: 'Aries', Cnc: 'Cáncer', Gem: 'Géminis', Leo: 'Leo', Lib: 'Libra', Vir: 'Virgo', Tau: 'Tauro', Psc: 'Piscis', Sco: 'Escorpio', Oct: 'Octante', Car: 'Quilla', Cae: 'Buril', Dor: 'Dorado', Com: 'Cabellera de Berenice', Pic: 'Caballete del Pintor', Leo_: 'Leo' }
const con = names.features.map((f, i) => {
  const fig = lines.features[i]
  if (fig.id !== f.id) throw new Error(`Figura cambiada: ${f.id}`)
  // Una lista por trazo: ascensión recta y declinación seguidas.
  return [f.id, ES[f.id] ?? f.properties.es, f.id === 'Ser' ? 'Serpens' : f.properties.la, f.properties.en, ra(f.geometry.coordinates[0]), r2(f.geometry.coordinates[1]), fig.geometry.coordinates.map((l) => l.flatMap(([a, d]) => [ra(a), r2(d)]))]
})
const star = stars.features.flatMap((f) => {
  const n = starNames[f.id], m = f.properties.mag
  if (!n || (!n.name && !(n.bayer && m < 4)) || (n.name && m > 5)) return []
  return [[n.name, n.bayer ? `${n.bayer} ${n.c}` : '', ra(f.geometry.coordinates[0]), r2(f.geometry.coordinates[1]), m]]
}).sort((a, b) => a[4] - b[4])
const M = { M1: 'Nebulosa del Cangrejo', M6: 'Cúmulo de la Mariposa', M7: 'Cúmulo de Ptolomeo', M8: 'Nebulosa de la Laguna', M11: 'Cúmulo del Pato Salvaje', M13: 'Gran Cúmulo de Hércules', M16: 'Nebulosa del Águila', M17: 'Nebulosa Omega', M20: 'Nebulosa Trífida', M27: 'Nebulosa Dumbbell', M31: 'Galaxia de Andrómeda', M33: 'Galaxia del Triángulo', M42: 'Nebulosa de Orión', M44: 'El Pesebre', M45: 'Las Pléyades', M51: 'Galaxia del Remolino', M57: 'Nebulosa del Anillo', M63: 'Galaxia del Girasol', M64: 'Galaxia del Ojo Negro', M76: 'Pequeña Dumbbell', M81: 'Galaxia de Bode', M82: 'Galaxia del Cigarro', M83: 'Molinete Austral', M87: 'Virgo A', M97: 'Nebulosa del Búho', M101: 'Galaxia del Molinete', M104: 'Galaxia del Sombrero' }
const EN = { M31: 'Andromeda Galaxy', M33: 'Triangulum Galaxy', M44: 'Beehive Cluster', M51: 'Whirlpool Galaxy', M101: 'Pinwheel Galaxy', M104: 'Sombrero Galaxy' }
const deep = messier.features.map((f) => {
  const p = f.properties, [w] = String(p.dim).split('x')
  return [f.id, M[f.id] ?? '', EN[f.id] ?? (M[f.id] ? p.alt.replace(/[´’]/g, "'") : ''), p.type, p.mag, parseFloat(w) || 5, ra(f.geometry.coordinates[0]), r2(f.geometry.coordinates[1])]
})
fs.writeFileSync('public/data/sky.json', JSON.stringify({ con, star, deep }))
console.log(con.length, 'figuras', star.length, 'estrellas', deep.length, 'Messier')

const W = 2048, H = 1024
const fits = async (hips, format, more = '') => Buffer.from(await (await get(`https://alasky.cds.unistra.fr/hips-image-services/hips2fits?hips=${encodeURIComponent(hips)}&width=${W}&height=${H}&projection=CAR&coordsys=galactic&ra=266.40499&dec=-28.93617&fov=360&format=${format}${more}`)).arrayBuffer())
function pixels(b) {
  let at = 0
  const wide = /BITPIX +=\s+-64/.test(b.toString('latin1', 0, 2880)), step = wide ? 8 : 4
  while (b.toString('latin1', at, at + 8) !== 'END     ') at += 80
  at = Math.ceil((at + 80) / 2880) * 2880
  // FITS guarda las filas de abajo arriba.
  return Float32Array.from({ length: W * H }, (_, i) => { const o = at + ((H - 1 - Math.floor(i / W)) * W + (i % W)) * step; return wide ? b.readDoubleBE(o) : b.readFloatBE(o) })
}
const lerp = (a, b, t) => a + (b - a) * t
/** Colores asignados: no existen a la vista. `lo` y `hi` son fracciones de píxeles más oscuros y claros que se recortan. */
async function paint(name, v, stops, lo, hi, soft) {
  const ok = [...v].filter((x) => Number.isFinite(x) && x !== 0).sort((a, b) => a - b), a = ok[Math.floor(ok.length * lo)], z = ok[Math.floor(ok.length * hi)], out = Buffer.alloc(W * H * 3)
  for (let i = 0; i < W * H; i++) {
    const x = v[i]
    // Sin datos: gris plano.
    if (!Number.isFinite(x) || x === 0) { out.fill(22, i * 3, i * 3 + 3); continue }
    const t = Math.asinh(Math.max(0, Math.min(1, (x - a) / (z - a))) * soft) / Math.asinh(soft) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(t))
    for (let c = 0; c < 3; c++) out[i * 3 + c] = lerp(stops[k][c], stops[k + 1][c], t - k)
  }
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 82 }).toFile(`public/textures/sky_${name}.webp`)
}
await sharp(await fits('CDS/P/IRIS/color', 'jpg')).modulate({ saturation: 0.7, brightness: 0.85 }).webp({ quality: 84 }).toFile('public/textures/sky_infrared.webp')
await paint('ultraviolet', pixels(await fits('CDS/P/GALEXGR6_7/NUV', 'fits')), [[4, 5, 16], [38, 44, 110], [110, 120, 235], [225, 232, 255]], 0.02, 0.995, 12)
await paint('xray', pixels(await fits('ov-gso/P/RASS', 'fits')), [[3, 5, 12], [12, 50, 80], [60, 170, 190], [240, 255, 240]], 0.05, 0.999, 14)
await paint('radio', pixels(await fits('CDS/P/Haslam408/v2', 'fits')), [[6, 3, 14], [70, 18, 70], [215, 80, 40], [255, 235, 170]], 0.01, 0.998, 14)
for (const n of ['infrared', 'ultraviolet', 'xray', 'radio']) console.log(n, fs.statSync(`public/textures/sky_${n}.webp`).size)
