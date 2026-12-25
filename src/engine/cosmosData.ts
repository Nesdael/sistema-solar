/** Datos de lo que hay fuera del sistema solar: se piden al salir de él y se guardan para no repetir el trabajo. */
import type { Job } from './cosmos.worker'
import type { GalaxyId, GalaxyVolume } from './galaxyGen'
import type { NebulaId } from './nebulaGen'
import { fetchWithRetry } from './textures'

export interface GalaxyData { map: Uint8Array<ArrayBuffer>; pos: Int16Array<ArrayBuffer>; col: Uint8Array<ArrayBuffer>; count: number }
const cache = new Map<string, Promise<unknown>>()
/** Si falla, el siguiente intento empieza de cero. */
function once<T>(key: string, f: () => Promise<T>): Promise<T> {
  let p = cache.get(key) as Promise<T> | undefined
  if (!p) { p = f(); cache.set(key, p); p.catch(() => cache.delete(key)) }
  return p
}
const run = <T>(job: Job): Promise<T> => new Promise((done, fail) => {
  const w = new Worker(new URL('./cosmos.worker.ts', import.meta.url), { type: 'module' })
  w.onmessage = (e: MessageEvent<T>) => { w.terminate(); done(e.data) }
  w.onerror = (e) => { w.terminate(); fail(new Error(e.message)) }
  w.postMessage(job)
})
export const loadGalaxy = (size: number, stars: number): Promise<GalaxyData> => once(`galaxy-${size}-${stars}`, () => run<GalaxyData>({ kind: 'galaxy', size, stars }))
export const loadWeb = (n: number): Promise<Uint16Array<ArrayBuffer>> => once(`web-${n}`, async () => (await run<{ web: Uint16Array<ArrayBuffer> }>({ kind: 'web', n })).web)
export interface Volume { data: Uint8Array<ArrayBuffer>; /** Ganancia con la que lo más luminoso queda bien expuesto. */ exposure: number }
/** Un cubo ocupa hasta 8 MB: solo se guardan los tres últimos de cada clase. */
function recent<T>(kind: string, name: string, make: () => Promise<T>): Promise<T> {
  const key = `${kind}-${name}`, old = cache.get(key)
  if (old) { cache.delete(key); cache.set(key, old) }
  const p = once(key, make), all = [...cache.keys()].filter((k) => k.startsWith(`${kind}-`))
  for (const k of all.slice(0, -3)) cache.delete(k)
  return p
}
export const loadNebula = (id: NebulaId, size: number): Promise<Volume> => recent('nebula', `${id}-${size}`, () => run<Volume>({ kind: 'nebula', id, size }))
export const loadIsland = (id: GalaxyId, size: number, stars: number, globulars: number): Promise<GalaxyVolume> => recent('island', `${id}-${size}`, () => run<GalaxyVolume>({ kind: 'island', id, size, stars, globulars }))
export const loadDetail = (): Promise<Volume['data']> => once('detail', async () => (await run<Volume>({ kind: 'detail' })).data)

export interface GalaxyCatalogue { /** Megapársecs. */ pos: Float32Array; kind: Float32Array; /** Partes de 10 000 Mpc. */ quasars: Int16Array }
/** Formato en scripts/build-cosmos.mjs. */
export const loadCatalogue = (): Promise<GalaxyCatalogue> => once('catalogue', async () => {
  const v = new DataView(await (await fetchWithRetry(`${import.meta.env.BASE_URL}data/galaxies.bin`)).arrayBuffer()), n = v.getUint32(0, true), m = v.getUint32(4, true)
  const pos = new Float32Array(n * 3), kind = new Float32Array(n * 2), quasars = new Int16Array(m * 3)
  for (let i = 0; i < n; i++) {
    const o = 8 + i * 8
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = (v.getInt16(o + k * 2, true) / 32767) * 256
    kind[i * 2] = v.getUint8(o + 6) / 255
    kind[i * 2 + 1] = v.getInt8(o + 7) / 127
  }
  for (let i = 0; i < m * 3; i++) quasars[i] = v.getInt16(8 + n * 8 + i * 2, true)
  return { pos, kind, quasars }
})
