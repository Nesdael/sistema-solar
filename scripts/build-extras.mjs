/** Formas reales de asteroides (NASA 3D Resources), catálogo estelar y decodificador Draco. */
import fs from 'node:fs'
import path from 'node:path'
import { MeshoptSimplifier } from 'meshoptimizer'
const RAW = process.argv[2] ?? '.assets-raw'
fs.mkdirSync(RAW, { recursive: true })
async function raw(name, url) {
  const f = path.join(RAW, name)
  if (!fs.existsSync(f)) fs.writeFileSync(f, Buffer.from(await (await fetch(encodeURI(url))).arrayBuffer()))
  return fs.readFileSync(f)
}
await MeshoptSimplifier.ready
const B = 'https://raw.githubusercontent.com/nasa/NASA-3D-Resources/HEAD/3D Printing/'
for (const [id, p] of Object.entries({ bennu: 'Asteroid 101955 Bennu/Asteroid 101955 Bennu.stl', itokawa: 'Asteroid 25143 Itokawa/Asteroid 25143 Itokawa.stl', eros: 'Asteroid 433 Eros/Asteroid 433 Eros.stl', vesta: 'Asteroid 4 Vesta (A)/Asteroid 4 Vesta (A).stl' })) {
  const b = await raw(`${id}.stl`, B + p)
  const n = b.readUInt32LE(80)
  const map = new Map(), pos = [], idx = new Uint32Array(n * 3)
  const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]
  for (let t = 0; t < n; t++) for (let v = 0; v < 3; v++) for (let k = 0; k < 3; k++) { const x = b.readFloatLE(84 + t * 50 + 12 + v * 12 + k * 4); min[k] = Math.min(min[k], x); max[k] = Math.max(max[k], x) }
  const size = Math.max(...max.map((m, k) => m - min[k])) / 2, c = max.map((m, k) => (m + min[k]) / 2)
  for (let t = 0; t < n; t++) for (let v = 0; v < 3; v++) {
    const p3 = [0, 1, 2].map((k) => (b.readFloatLE(84 + t * 50 + 12 + v * 12 + k * 4) - c[k]) / size)
    const key = p3.map((x) => Math.round(x * 20000)).join()
    let i = map.get(key); if (i === undefined) { i = pos.length / 3; map.set(key, i); pos.push(...p3) }
    idx[t * 3 + v] = i
  }
  const P = new Float32Array(pos)
  const [simp] = MeshoptSimplifier.simplify(idx, P, 3, 14000 * 3, 0.05)
  const remap = new Map(), vtx = [], ind = []
  for (const i of simp) { let r = remap.get(i); if (r === undefined) { r = remap.size; remap.set(i, r); vtx.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) } ind.push(r) }
  const head = new Uint32Array([remap.size, ind.length])
  const q = new Int16Array(vtx.map((x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767)))
  const pad = Buffer.alloc((4 - (q.byteLength % 4)) % 4)
  fs.writeFileSync(`public/models/${id}.bin`, Buffer.concat([Buffer.from(head.buffer), Buffer.from(q.buffer), pad, Buffer.from(new Uint32Array(ind).buffer)]))
  console.log(id, n, '→', ind.length / 3, 'triángulos', remap.size)
}
// Estrellas: [ascensión recta°, declinación°, magnitud, índice B−V]
const stars = JSON.parse(await raw('stars.json', 'https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/stars.6.json'))
fs.mkdirSync('public/data', { recursive: true })
fs.writeFileSync('public/data/stars.json', JSON.stringify(stars.features.flatMap((f) => [f.geometry.coordinates[0], f.geometry.coordinates[1], f.properties.mag, +(+f.properties.bv || 0.5).toFixed(2)])))
fs.mkdirSync('public/draco', { recursive: true })
for (const f of ['draco_decoder.wasm', 'draco_wasm_wrapper.js']) fs.copyFileSync(`node_modules/three/examples/jsm/libs/draco/gltf/${f}`, `public/draco/${f}`)
