/**
 * Descarga y procesa los recursos de ORBITA.
 *   node scripts/build-assets.mjs [carpeta-de-originales]
 *   ONLY=ariel,miranda node scripts/build-assets.mjs   solo esos mapas y sus miniaturas
 * Los originales se guardan en `.assets-raw/` (ignorado por git) y los
 * resultados optimizados en `public/`. Fuentes y licencias: ver CREDITS.md.
 */
import fs from 'node:fs'
import { execSync } from 'node:child_process'
import path from 'node:path'
import sharp from 'sharp'
import { paintGlb, slimGlb } from './glb.mjs'
import { inventTerrain } from './invent.mjs'
import { thumb } from './thumb.mjs'

sharp.concurrency(4)
const RAW = process.argv[2] ?? '.assets-raw'
const OUT = 'public'
const SSS = 'https://www.solarsystemscope.com/textures/download/'
const N3D = 'https://raw.githubusercontent.com/nasa/NASA-3D-Resources/HEAD/'
const COMMONS = 'https://commons.wikimedia.org/wiki/Special:FilePath/'
const PJ = (id) => ['large', 'medium', 'orig'].map((s) => `https://images-assets.nasa.gov/image/${id}/${id}~${s}.jpg`)
const n3d = (n) => encodeURI(`${N3D}Images and Textures/${n}/${n}.jpg`)

for (const d of ['textures', 'thumbs', 'photos', 'models']) fs.mkdirSync(path.join(OUT, d), { recursive: true })
fs.mkdirSync(RAW, { recursive: true })

async function raw(name, urls) {
  const file = path.join(RAW, name)
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return file
  for (const url of [urls].flat()) {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (asset-build)' } })
    const type = r.headers.get('content-type') ?? ''
    if (!r.ok || type.includes('text/html')) continue
    fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()))
    return file
  }
  throw new Error(`No se pudo descargar ${name}`)
}

const tint = (r, g, b, sat = 1) => (s) => s.toColourspace('srgb').modulate({ saturation: sat }).linear([r, g, b], [0, 0, 0])

const TIERS = { '1k': 1024, '2k': 2048, '4k': 4096, '8k': 8192 }

/** id → [archivo, url, niveles, ajuste opcional] */
const maps = {
  earth: ['8k_earth_daymap.jpg', SSS, ['1k', '2k', '4k', '8k']],
  earth_clouds: ['8k_earth_clouds.jpg', SSS, ['1k', '2k', '4k']],
  earth_night: ['8k_earth_nightmap.jpg', SSS, ['1k', '2k', '4k']],
  earth_specular: ['8k_earth_specular_map.tif', SSS, ['1k', '2k']],
  mercury: ['8k_mercury.jpg', SSS, ['1k', '2k', '4k']],
  // El original está girado 180° respecto a la cartografía de Magallanes (Ishtar Terra aparecía en el sur).
  venus: ['8k_venus_surface.jpg', SSS, ['1k', '2k', '4k'], (s) => s.rotate(180)],
  venus_atmosphere: ['4k_venus_atmosphere.jpg', SSS, ['1k', '2k', '4k']],
  mars: ['8k_mars.jpg', SSS, ['1k', '2k', '4k', '8k'], tint(1, 1.02, 0.98, 0.72)],
  jupiter: ['8k_jupiter.jpg', SSS, ['1k', '2k', '4k', '8k']],
  saturn: ['8k_saturn.jpg', SSS, ['1k', '2k', '4k']],
  uranus: ['2k_uranus.jpg', SSS, ['1k', '2k']],
  neptune: ['2k_neptune.jpg', SSS, ['1k', '2k'], tint(0.92, 1.28, 1.12, 0.72)],
  moon: ['8k_moon.jpg', SSS, ['1k', '2k', '4k', '8k']],
  pluto: ['PIA11707.jpg', PJ('PIA11707'), ['1k', '2k'], tint(1, 1, 1, 0.75)],
  sun: ['2k_sun.jpg', SSS, ['1k']],
  enceladus: ['enceladus.jpg', COMMONS + 'Color_map_of_Enceladus_PIA18435_(modified).jpg', ['1k', '2k']],
  ceres: ['ceres.jpg', PJ('PIA20354'), ['1k', '2k'], (s) => s.modulate({ saturation: 0.05, brightness: 0.95 })],
  charon: ['n_charon.jpg', n3d('Pluto - Charon'), ['1k']],
  io: ['n_ioa.jpg', n3d('Jupiter - Io (A)'), ['1k', '2k']],
  europa: ['n_europa.jpg', n3d('Jupiter - Europa'), ['1k', '2k'], tint(0.96, 0.89, 0.79)],
  ganymede: ['n_ganymede.jpg', n3d('Jupiter - Ganymede'), ['1k', '2k'], tint(0.86, 0.79, 0.7)],
  callisto: ['n_callisto.jpg', n3d('Jupiter - Callisto'), ['1k', '2k'], tint(0.72, 0.64, 0.55)],
  titan: ['n_titan.jpg', n3d('Saturn - Titan'), ['1k'], tint(0.89, 1.4, 1.55, 0.75)],
  rhea: ['n_rhea.jpg', n3d('Saturn - Rhea'), ['1k', '2k'], tint(0.86, 0.85, 0.83)],
  iapetus: ['n_iapetus.jpg', n3d('Saturn - Iapetus'), ['1k', '2k']],
  dione: ['n_dione.jpg', n3d('Saturn - Dione'), ['1k', '2k']],
  tethys: ['n_tethys.jpg', n3d('Saturn - Tethys'), ['1k', '2k']],
  mimas: ['n_mimas.jpg', n3d('Saturn - Mimas'), ['1k', '2k']],
  titania: ['n_titania.jpg', n3d('Uranus - Titania'), ['1k'], tint(1.05, 1.02, 1)],
  oberon: ['n_oberon.jpg', n3d('Uranus - Oberon'), ['1k'], tint(1.05, 1.02, 1)],
  umbriel: ['n_umbriel.jpg', n3d('Uranus - Umbriel'), ['1k'], tint(0.75, 0.75, 0.76)],
  ariel: ['n_ariel.jpg', n3d('Uranus - Ariel'), ['1k'], tint(1.05, 1.02, 1)],
  miranda: ['n_miranda.jpg', n3d('Uranus - Miranda'), ['1k'], tint(1.05, 1.02, 1)],
  triton: ['PIA18668.jpg', PJ('PIA18668'), ['1k', '2k'], tint(1.12, 1.03, 1, 0.45)],
  phobos: ['n_phobos.jpg', n3d('Mars - Phobos'), ['1k'], tint(0.82, 0.74, 0.68)],
  deimos: ['n_deimos.jpg', n3d('Mars - Deimos'), ['1k'], tint(0.9, 0.82, 0.73)],
}

/** Mapas con zonas nunca fotografiadas (negras): se rellenan con el color medio
 *  del terreno vecino, sin detalle inventado (algoritmo push-pull). */
const GAPS = new Set(['ariel', 'miranda', 'oberon', 'titania', 'umbriel', 'triton', 'pluto', 'io'])
/** Voyager 2 solo vio el sur de estas lunas y hoy el Sol ilumina el norte: ahí se inventa el relieve. */
const INVENT = ['ariel', 'miranda', 'oberon', 'titania', 'umbriel']
async function fillGaps(src, name) {
  const W = 2048, H = 1024
  const { data } = await sharp(src).resize(W, H, { fit: 'fill' }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
  const ok = new Uint8Array(W * H)
  for (let i = 0; i < W * H; i++) ok[i] = Math.max(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]) > 26 ? 1 : 0
  const levels = [{ w: W, h: H, c: new Float32Array(W * H * 4) }]
  const R = 5
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x
    let near = 0, tot = 0
    for (let dy = -R; dy <= R; dy += R) for (let dx = -R; dx <= R; dx += R) { const yy = y + dy; if (yy < 0 || yy >= H) continue; near += ok[yy * W + ((x + dx + W) % W)]; tot++ }
    const a = near / tot > 0.6 ? 1 : 0
    for (let k = 0; k < 3; k++) levels[0].c[i * 4 + k] = data[i * 3 + k] * a
    levels[0].c[i * 4 + 3] = a
  }
  while (levels.at(-1).w > 4) {
    const p = levels.at(-1), w = p.w / 2, h = p.h / 2, c = new Float32Array(w * h * 4)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++)
      c[(y * w + x) * 4 + k] = p.c[(y * 2 * p.w + x * 2) * 4 + k] + p.c[(y * 2 * p.w + x * 2 + 1) * 4 + k] + p.c[((y * 2 + 1) * p.w + x * 2) * 4 + k] + p.c[((y * 2 + 1) * p.w + x * 2 + 1) * 4 + k]
    for (let i = 0; i < w * h; i++) if (c[i * 4 + 3] > 1) { const s = c[i * 4 + 3]; for (let k = 0; k < 4; k++) c[i * 4 + k] /= s }
    levels.push({ w, h, c })
  }
  // El nivel más grueso sin datos toma el promedio global del terreno conocido.
  const top = levels.at(-1), sum = [0, 0, 0, 0]
  for (let i = 0; i < top.c.length; i += 4) if (top.c[i + 3] >= 1) for (let k = 0; k < 4; k++) sum[k] += top.c[i + k]
  for (let i = 0; i < top.c.length; i += 4) if (top.c[i + 3] < 1) for (let k = 0; k < 4; k++) top.c[i + k] = sum[k] / sum[3]
  for (let l = levels.length - 2; l >= 0; l--) {
    const p = levels[l], q = levels[l + 1]
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      const i = (y * p.w + x) * 4, miss = 1 - Math.min(1, p.c[i + 3])
      if (miss <= 0) continue
      const fx = (x - 0.5) / 2, fy = (y - 0.5) / 2, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0
      const at = (xx, yy, k) => q.c[(Math.max(0, Math.min(q.h - 1, yy)) * q.w + ((xx + q.w) % q.w)) * 4 + k]
      const s = (k) => (at(x0, y0, k) * (1 - tx) + at(x0 + 1, y0, k) * tx) * (1 - ty) + (at(x0, y0 + 1, k) * (1 - tx) + at(x0 + 1, y0 + 1, k) * tx) * ty
      const a = Math.max(1e-4, s(3))
      for (let k = 0; k < 3; k++) p.c[i + k] += (s(k) / a) * miss
      p.c[i + 3] = 1
    }
  }
  const out = Buffer.alloc(W * H * 3)
  for (let i = 0; i < W * H; i++) for (let k = 0; k < 3; k++) out[i * 3 + k] = levels[0].c[i * 4 + k]
  if (INVENT.includes(name)) {
    // Se descarta el borde de las fotos, con píxeles sueltos, y se funde con lo inventado.
    // El hueco es lo negro unido al polo norte; una sombra dentro de las fotos es real y se respeta.
    const gap = Buffer.alloc(W * H), todo = []
    for (let x = 0; x < W; x++) if (!ok[x]) { gap[x] = 255; todo.push(x) }
    while (todo.length) { const i = todo.pop(), x = i % W, y = (i - x) / W; for (const j of [y * W + ((x + 1) % W), y * W + ((x + W - 1) % W), i + W, i - W]) if (j >= 0 && j < W * H && !ok[j] && !gap[j]) { gap[j] = 255; todo.push(j) } }
    const { data: rim } = await sharp(gap, { raw: { width: W, height: H, channels: 1 } }).blur(9).extractChannel(0).raw().toBuffer({ resolveWithObject: true })
    const real = Buffer.alloc(W * H)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let all = 1; for (let b = -4; b <= 4 && all; b++) for (let a = -4; a <= 4 && all; a++) { const j = (y + b) * W + ((x + a + W) % W); all = y + b < 0 || y + b >= H ? 1 : ok[j] || (!gap[j] && rim[j] < 12) ? 1 : 0 }; real[y * W + x] = all * 255 }
    const { data: soft } = await sharp(real, { raw: { width: W, height: H, channels: 1 } }).blur(12).extractChannel(0).raw().toBuffer({ resolveWithObject: true })
    inventTerrain(out, Float32Array.from(soft, (v) => Math.max(0, Math.min(1, (v / 255 - 0.72) / 0.26))), W, H, 11 + INVENT.indexOf(name) * 37)
  }
  const file = path.join(RAW, `${name}_filled.png`)
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).png().toFile(file)
  return file
}

const ONLY = process.env.ONLY?.split(',')
const files = {}
for (const [id, [file, url, tiers, tweak]] of Object.entries(maps)) {
  if (ONLY && !ONLY.includes(id)) continue
  const original = await raw(file, url === SSS ? SSS + file : url)
  const src = GAPS.has(id) ? await fillGaps(original, id) : original
  files[id] = src
  const meta = await sharp(src, { limitInputPixels: false }).metadata()
  for (const t of tiers) {
    const w = TIERS[t]
    let s = sharp(src, { limitInputPixels: false }).resize(w, w / 2, { fit: 'fill' }).removeAlpha()
    if (tweak) s = tweak(s)
    const quality = id === 'moon' && w === 8192 ? 62 : w >= 4096 ? 80 : 84
    await s.webp({ quality, effort: 4 }).toFile(`${OUT}/textures/${id}_${t}.webp`)
  }
  console.log(id, `${meta.width}x${meta.height}`)
}

if (ONLY) { for (const id of ONLY) await thumb(id, `${OUT}/textures/${id}_1k.webp`, { lon: 0 }); process.exit() }

// Perfil radial de los anillos de Saturno (color + alfa).
const ring = await raw('8k_saturn_ring_alpha.png', SSS + '8k_saturn_ring_alpha.png')
await sharp(ring).resize(4096, 4, { fit: 'fill' }).png().toFile(`${OUT}/textures/saturn_ring.png`)

await thumb('sun', await raw('2k_sun.jpg', SSS + '2k_sun.jpg'), { sun: true })
const skip = new Set(['sun', 'earth_clouds', 'earth_night', 'earth_specular', 'milky_way', 'venus', 'venus_atmosphere'])
const lon = { jupiter: 2.2, earth: -0.3, mars: -1.2, pluto: 0, charon: 0 }
for (const id of Object.keys(maps)) if (!skip.has(id)) await thumb(id, `${OUT}/textures/${id}_1k.webp`, { rings: id === 'saturn', lon: lon[id] ?? 0 })
await thumb('venus', files.venus_atmosphere)

// Fotografías reales (dominio público, NASA).
const photos = ['PIA21906', 'PIA21078', 'PIA11411', 'PIA10359', 'S91-50688', 'PIA23791', 'GSFC_20171208_Archive_e000676', 'GSFC_20171208_Archive_e001282',
  'PIA24543', 'PIA00003', 'PIA24542', 'PIA21775', 'PIA21641', 'PIA21985', 'PIA17172', 'PIA14934', 'PIA11682', 'PIA18182', 'PIA00346', 'PIA02963', 'PIA01492', 'PIA00063',
  'PIA20213', 'PIA19856', 'PIA19968', 'PIA22661', 'GSFC_20171208_Archive_e001953', '6900937', '6901250', 'PIA19048', 'PIA02308', 'PIA00716', 'PIA03456', 'PIA06230', 'PIA07232', 'PIA20016',
  'PIA17198', 'PIA02246', 'PIA10368', 'PIA11826', 's132e013215', 'iss066e080651', 'PIA21741', 'PIA14894', 'PIA20287', 'PIA20034', 'PIA20033', 'PIA03034', 'PIA05568', 'PIA24168', 'PIA25329',
  'PIA07222', 'PIA22357', 'KSC-97pc472', 'sts083-507-023', 'iss063e040094', 'AFRC2020-0073-1', 'hubble-borisov', 'hubble-atlas',
  'PIA21746', 'PIA23645', 'ARC-1972-AC72-2135', 'ARC-1972-AC72-1338', 'ARC-2000-80-HC-251', 's34-72-070', 'PIA00342', 'PIA00139', 'PIA04603', 'KSC-05pd2460', 'PIA13905', 'PIA21390', 'PIA26234', 's125e011768', 'PIA12110', 'as11-44-6642', '7010516', 'as13-62-8929', 'art001e000672', 'art001e002092', 'art002e009288', 'art002e012279', 'PIA15980', 'PIA26344', 'PIA24547', 'PIA26243', 'GSFC_20171208_Archive_e000357',
  'sputnik_replica', 'vostok_capsule', 'webb_deep_field', 'KSC-20180419-PH_KLS01_0054', 'KSC-20180812-PH_GEB01_0033']
/** Imágenes que no están en images.nasa.gov. */
const SCIENCE = 'https://assets.science.nasa.gov/'
const ELSEWHERE = {
  sputnik_replica: `${COMMONS}Sputnik_asm.jpg`,
  vostok_capsule: `${COMMONS}Gagarin_Capsule.jpg`,
  webb_deep_field: `${COMMONS}Webb's_First_Deep_Field.jpg?width=1600`,
  'hubble-borisov': `${SCIENCE}content/dam/science/missions/hubble/releases/2019/12/STScI-01EVSV44XP7NYJYRPV2X0RJEW9.tif/jcr:content/renditions/Full%20res.png`,
  'hubble-atlas': `${SCIENCE}dynamicimage/assets/science/astro/universe/news-images/STSCI-H-atlas-B-f-3437x2598.jpg`,
}
for (const id of photos) {
  const f = await raw(`${id}.jpg`, ELSEWHERE[id] ?? PJ(id))
  // La del Hubble lleva una franja blanca con su número.
  const src = id === 's125e011768' ? await sharp(f).metadata().then((m) => sharp(f).extract({ left: 0, top: 0, width: m.width, height: Math.round(m.height * 0.965) }).png().toBuffer()) : f
  await sharp(src).trim({ threshold: id === 'PIA07232' ? 20 : id === 'KSC-97pc472' ? 60 : 0 }).resize(1280, 1280, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(`${OUT}/photos/${id}.webp`)
}

const model = async (out, p, side) => fs.writeFileSync(`${OUT}/models/${out}`, await slimGlb(fs.readFileSync(await raw(out, p.startsWith('http') ? p : encodeURI(N3D + p))), side))
await model('iss.glb', '3D Models/International Space Station (ISS) (B)/International Space Station (ISS) (B).glb')
await model('voyager.glb', '3D Models/Voyager Probe (B)/Voyager Probe (B).glb')
await model('pioneer.glb', '3D Models/Pioneer 10/Pioneer 10.glb')
await model('galileo.glb', '3D Models/Galileo/Galileo.glb')
// El original pinta de violeta el cuerpo que él mismo llama «black»; la nave llevaba mantas negras.
fs.writeFileSync(`${OUT}/models/galileo.glb`, paintGlb(fs.readFileSync(`${OUT}/models/galileo.glb`), 'bus:black', [0.07, 0.07, 0.08]))
await model('cassini.glb', '3D Models/Cassini-Huygens (B)/Cassini-Huygens (B).glb')
await model('juno.glb', '3D Models/Juno (B)/Juno (B).glb')
await model('parker.glb', '3D Models/Parker Solar Probe/Parker Solar Probe.glb')
await model('newhorizons.glb', `${SCIENCE}content/dam/science/psd/solar/2023/09/n/New_Horizons.glb`)
await model('hubble.glb', '3D Models/Hubble Space Telescope (A)/Hubble Space Telescope (A).glb')
await model('webb.glb', '3D Models/James Webb Space Telescope (B)/James Webb Space Telescope (B).glb')
await model('lm.glb', '3D Models/Apollo Lunar Module/Apollo Lunar Module.glb', 512)
await model('ingenuity.glb', '3D Models/Ingenuity Mars Helicopter/Ingenuity Mars Helicopter.glb', 512)
await model('perseverance.glb', '3D Models/Mars 2020 Perseverance Rover/Mars 2020 Perseverance Rover.glb', 512)
await model('curiosity.glb', `${SCIENCE}content/dam/science/psd/mars/resources/gltf_files/24584_Curiosity_static.glb`, 512)
// Traen mucho más detalle del que se llega a ver.
for (const [n, error] of [['curiosity', 0], ['perseverance', 0.003], ['lm', 0.001], ['webb', 0.001]]) execSync(`npx --yes @gltf-transform/cli@4 optimize ${OUT}/models/${n}.glb ${OUT}/models/${n}.glb --compress draco --texture-compress webp --texture-size 512 --simplify ${error > 0} --simplify-ratio 0.2 --simplify-error ${error}`, { stdio: 'inherit' })
console.log('Listo')
