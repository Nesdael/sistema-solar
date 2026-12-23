/**
 * Formas reales de asteroides y decodificador Draco.   node scripts/build-extras.mjs [carpeta]
 * Antes, para Didymos y Dimorphos: python scripts/dsk-to-obj.py [carpeta]
 * Cada malla queda centrada en su centro de volumen y medida en radios medios (esfera de igual volumen).
 * Formato: vértices y número de índices (uint32), escala (float32), posiciones (int16) e índices (uint32).
 */
import fs from 'node:fs'
import path from 'node:path'
import { gunzipSync } from 'node:zlib'
import { MeshoptSimplifier } from 'meshoptimizer'
const RAW = process.argv[2] ?? '.assets-raw'
fs.mkdirSync(RAW, { recursive: true })
async function raw(name, url) {
  const f = path.join(RAW, name)
  if (!fs.existsSync(f)) {
    if (!url) throw new Error(`Falta ${f}`)
    const r = await fetch(encodeURI(url))
    if (!r.ok) throw new Error(`${r.status} ${url}`)
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()))
  }
  return fs.readFileSync(f)
}

/** STL de texto o binario: une los vértices repetidos. */
function stl(b) {
  if (b.subarray(0, 5).toString() === 'solid') {
    const v = [], f = [], map = new Map()
    for (const [, p] of b.toString().matchAll(/vertex\s+(.+)/g)) {
      let i = map.get(p)
      if (i === undefined) { map.set(p, (i = v.length / 3)); v.push(...p.trim().split(/\s+/).map(Number)) }
      f.push(i)
    }
    return { v, f }
  }
  const n = b.readUInt32LE(80), v = [], f = [], map = new Map()
  let size = 0
  for (let t = 0; t < n; t++) for (let k = 0; k < 9; k++) size = Math.max(size, Math.abs(b.readFloatLE(84 + t * 50 + 12 + k * 4)))
  for (let t = 0; t < n; t++) for (let c = 0; c < 3; c++) {
    const p = [0, 4, 8].map((k) => b.readFloatLE(84 + t * 50 + 12 + c * 12 + k)), key = p.map((x) => Math.round((x / size) * 20000)).join()
    let i = map.get(key)
    if (i === undefined) { map.set(key, (i = v.length / 3)); v.push(...p) }
    f.push(i)
  }
  return { v, f }
}
function obj(b) {
  const v = [], f = []
  for (const l of b.toString().split('\n')) {
    const c = l.trim().split(/\s+/)
    if (c[0] === 'v') v.push(+c[1], +c[2], +c[3])
    else if (c[0] === 'f') f.push(...c.slice(1, 4).map((x) => parseInt(x) - 1))
  }
  return { v, f }
}
/** VRML de las formas de cometas del PDS: vértices y triángulos terminados en -1. */
function vrml(b) {
  const t = b.toString(), at = (k) => { const i = t.indexOf('[', t.search(k)); return t.slice(i + 1, t.indexOf(']', i)).replace(/#.*/g, '').trim().split(/[\s,]+/).map(Number) }
  return { v: at(/\bpoint\b/), f: at(/coordIndex/).filter((x) => x >= 0) }
}
/** Formato de DAMIT: recuentos, vértices y caras; algunas versiones intercalan el número de lados. */
function damit(b) {
  const t = b.toString().trim().split(/\s+/).map(Number), nv = t[0], nf = t[1], o = 2 + nv * 3
  const step = t.length - o === nf * 4 ? 4 : 3, f = []
  for (let i = 0; i < nf; i++) for (let k = 0; k < 3; k++) f.push(t[o + i * step + (step - 3) + k] - 1)
  return { v: t.slice(2, o), f }
}
/**
 * Rehace con una malla uniforme las formas obtenidas por telescopio, de pocas caras, y redondea sus aristas.
 * Solo vale para cuerpos cuya superficie se ve entera desde el centro.
 */
function remesh({ v, f }, passes) {
  const t = (1 + Math.sqrt(5)) / 2, key = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a)
  let dir = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]
  let tri = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1]
  const unit = (p) => { const n = Math.hypot(...p); return p.map((x) => x / n) }
  dir = dir.map(unit)
  for (let k = 0; k < 5; k++) {
    const mids = new Map(), out = []
    const mid = (a, b) => { let i = mids.get(key(a, b)); if (i === undefined) { mids.set(key(a, b), (i = dir.length)); dir.push(unit(dir[a].map((x, c) => x + dir[b][c]))) } return i }
    for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = tri.slice(i, i + 3), x = mid(a, b), y = mid(b, c), z = mid(c, a); out.push(a, x, z, b, y, x, c, z, y, x, y, z) }
    tri = out
  }
  const faces = []
  for (let i = 0; i < f.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => v.slice(f[i + k] * 3, f[i + k] * 3 + 3)), u = b.map((x, k) => x - a[k]), w = c.map((x, k) => x - a[k])
    faces.push({ a, u, w })
  }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  let r = dir.map((d) => {
    let best = 0
    for (const { a, u, w } of faces) {
      const p = cross(d, w), det = dot(u, p)
      if (Math.abs(det) < 1e-15) continue
      const s = [-a[0], -a[1], -a[2]], x = dot(s, p) / det, q = cross(s, u), y = dot(d, q) / det
      if (x >= -1e-6 && y >= -1e-6 && x + y <= 1 + 1e-6) best = Math.max(best, dot(w, q) / det)
    }
    if (!best) throw new Error('hueco en la malla')
    return best
  })
  const near = dir.map(() => new Set())
  for (let i = 0; i < tri.length; i += 3) for (let k = 0; k < 3; k++) { near[tri[i + k]].add(tri[i + ((k + 1) % 3)]); near[tri[i + ((k + 1) % 3)]].add(tri[i + k]) }
  for (let k = 0; k < passes; k++) r = r.map((x, i) => { let s = 0; for (const n of near[i]) s += r[n]; return (x + s / near[i].size) / 2 })
  return { v: dir.flatMap((d, i) => d.map((x) => x * r[i])), f: tri }
}

/** Centra en el centro de volumen y escala a radio medio 1. */
function normalize({ v, f }) {
  let vol = 0
  const c = [0, 0, 0]
  for (let t = 0; t < f.length; t += 3) {
    const [a, b, d] = [0, 1, 2].map((k) => v.slice(f[t + k] * 3, f[t + k] * 3 + 3))
    const s = (a[0] * (b[1] * d[2] - b[2] * d[1]) - a[1] * (b[0] * d[2] - b[2] * d[0]) + a[2] * (b[0] * d[1] - b[1] * d[0])) / 6
    vol += s
    for (let k = 0; k < 3; k++) c[k] += (s * (a[k] + b[k] + d[k])) / 4
  }
  if (vol < 0) for (let t = 0; t < f.length; t += 3) [f[t + 1], f[t + 2]] = [f[t + 2], f[t + 1]]
  const R = Math.cbrt((3 * Math.abs(vol)) / (4 * Math.PI))
  return { R, v: v.map((x, i) => (x - c[i % 3] / vol) / R), f }
}

const NASA = 'https://raw.githubusercontent.com/nasa/NASA-3D-Resources/HEAD/3D Printing/', DAMIT = 'https://damit.cuni.cz/projects/damit/stored_files/open/'
const SHAPES = {
  bennu: ['bennu.stl', stl, `${NASA}Asteroid 101955 Bennu/Asteroid 101955 Bennu.stl`],
  // Los de la NASA para Itokawa y Eros están partidos por la mitad, para imprimirlos: no sirven.
  itokawa: ['itokawa.stl.gz', (b) => stl(gunzipSync(b)), 'https://data.darts.isas.jaxa.jp/pub/hayabusa/shape/gaskell/itokawa_f0049152.stl.gz'],
  eros: ['eros.obj', obj, 'https://3d-asteroids.space/data/asteroids/models/e/433_Eros_50k.obj'],
  vesta: ['vesta.stl', stl, `${NASA}Asteroid 4 Vesta (A)/Asteroid 4 Vesta (A).stl`],
  ryugu: ['ryugu.obj', obj, 'https://data.darts.isas.jaxa.jp/pub/hayabusa2/paper/Watanabe_2019/SHAPE_SFM_49k_v20180804.obj'],
  didymos: ['didymos.obj', obj], dimorphos: ['dimorphos.obj', obj],
  pallas: ['pallas.txt', damit, `${DAMIT}51211/shape.txt`, 4], psyche: ['psyche.txt', damit, `${DAMIT}108/shape.txt`, 6], apophis: ['apophis.txt', damit, `${DAMIT}130626/shape.txt`, 14],
  // 67P: forma SHAP5 de Rosetta (Gaskell, Jorda y otros, 2017), archivada en el PDS de la NASA.
  churyumov: ['churyumov.wrl', vrml, 'https://pdssbn.astro.umd.edu/holdings/ro-c-multi-5-67p-shape-v2.0/data/triplate/spc_lam_psi/shap5/cg_spc_shap5_050k_cart.wrl'],
}
await MeshoptSimplifier.ready
for (const [id, [file, parse, url, smooth = 0]] of Object.entries(SHAPES)) {
  let m = parse(await raw(file, url))
  const faces = m.f.length / 3
  if (smooth) m = remesh(m, smooth)
  const { R, v, f } = normalize(m)
  const P = new Float32Array(v), idx = new Uint32Array(f)
  const [simp] = MeshoptSimplifier.simplify(idx, P, 3, Math.min(idx.length, 14000 * 3), 0.05)
  const remap = new Map(), vtx = [], ind = []
  for (const i of simp) {
    let r = remap.get(i)
    if (r === undefined) { remap.set(i, (r = remap.size)); vtx.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) }
    ind.push(r)
  }
  const scale = vtx.reduce((a, x) => Math.max(a, Math.abs(x)), 0)
  const q = new Int16Array(vtx.map((x) => Math.round((x / scale) * 32767)))
  const pad = Buffer.alloc((4 - (q.byteLength % 4)) % 4)
  fs.writeFileSync(`public/models/${id}.bin`, Buffer.concat([Buffer.from(new Uint32Array([remap.size, ind.length]).buffer), Buffer.from(new Float32Array([scale]).buffer), Buffer.from(q.buffer), pad, Buffer.from(new Uint32Array(ind).buffer)]))
  const half = [0, 1, 2].map((k) => { const c = vtx.filter((_, i) => i % 3 === k); return ((c.reduce((a, x) => Math.max(a, x), -9) - c.reduce((a, x) => Math.min(a, x), 9)) / 2).toFixed(3) })
  console.log(id, faces, '→', ind.length / 3, 'triángulos · radio medio', R.toPrecision(4), '· semiejes', half.join(' × '))
}
fs.mkdirSync('public/draco', { recursive: true })
for (const f of ['draco_decoder.wasm', 'draco_wasm_wrapper.js']) fs.copyFileSync(`node_modules/three/examples/jsm/libs/draco/gltf/${f}`, `public/draco/${f}`)
