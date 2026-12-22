/**
 * Carga progresiva de texturas: nivel base de 1k para todos los cuerpos y
 * niveles superiores bajo demanda según el tamaño en pantalla. Los niveles que
 * dejan de necesitarse se liberan de la GPU.
 */
import * as THREE from 'three'

const BASE = import.meta.env.BASE_URL
const TIER_NAME: Record<number, string> = { 1024: '1k', 2048: '2k', 4096: '4k', 8192: '8k' }

/** Niveles publicados en /textures (ver scripts/build-assets.mjs). */
export const TIERS: Record<string, readonly number[]> = {
  earth: [1024, 2048, 4096, 8192], earth_clouds: [1024, 2048, 4096], earth_night: [1024, 2048, 4096], earth_normal: [1024, 2048, 4096], earth_specular: [1024, 2048],
  mercury: [1024, 2048, 4096], venus: [1024, 2048, 4096], venus_atmosphere: [1024, 2048, 4096], mars: [1024, 2048, 4096, 8192], jupiter: [1024, 2048, 4096, 8192], saturn: [1024, 2048, 4096],
  uranus: [1024, 2048], neptune: [1024, 2048], moon: [1024, 2048, 4096, 8192], milky_way: [2048, 4096, 8192], pluto: [1024, 2048], enceladus: [1024, 2048], ceres: [1024, 2048],
  charon: [1024], io: [1024, 2048], europa: [1024, 2048], ganymede: [1024, 2048], callisto: [1024, 2048], titan: [1024], rhea: [1024, 2048], iapetus: [1024, 2048], dione: [1024, 2048],
  tethys: [1024, 2048], mimas: [1024, 2048], titania: [1024], oberon: [1024], umbriel: [1024], ariel: [1024], miranda: [1024], triton: [1024, 2048], phobos: [1024], deimos: [1024],
}
const LINEAR = new Set(['earth_normal', 'earth_specular', 'earth_clouds'])

export async function fetchWithRetry(url: string, onProgress?: (f: number) => void, tries = 3): Promise<Blob> {
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(url)
      if (!r.ok) throw new Error(`${r.status} ${url}`)
      const total = Number(r.headers.get('content-length')) || 0
      if (!r.body || !onProgress || !total) {
        const b = await r.blob()
        onProgress?.(1)
        return b
      }
      const reader = r.body.getReader()
      const parts: BlobPart[] = []
      let got = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        parts.push(value)
        got += value.length
        onProgress(Math.min(1, got / total))
      }
      return new Blob(parts, { type: r.headers.get('content-type') ?? '' })
    } catch (e) {
      if (k >= tries - 1) throw e
      await new Promise((res) => setTimeout(res, 500 * 2 ** k))
    }
  }
}

export async function loadTexture(url: string, linear = false, onProgress?: (f: number) => void): Promise<THREE.Texture> {
  const blob = await fetchWithRetry(url, onProgress)
  const bmp = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  const t = new THREE.Texture(bmp as unknown as HTMLImageElement)
  t.flipY = false
  t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  t.anisotropy = 8
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  // Tras subirlo a la GPU, el mapa de bits ya no hace falta en RAM.
  t.onUpdate = () => { bmp.close(); t.onUpdate = null }
  return t
}

type ErrorListener = (name: string) => void
const errorListeners = new Set<ErrorListener>()
export const onTextureError = (f: ErrorListener): (() => void) => { errorListeners.add(f); return () => errorListeners.delete(f) }

function solid(r: number, g: number, b: number, linear = false): THREE.DataTexture {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1)
  t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace
  t.needsUpdate = true
  return t
}
const FALLBACK: Record<string, THREE.Texture> = { earth_normal: solid(128, 128, 255, true), earth_specular: solid(0, 0, 0, true), earth_clouds: solid(0, 0, 0, true), earth_night: solid(0, 0, 0), milky_way: solid(0, 0, 0) }
const GREY = solid(110, 110, 112)

export class AdaptiveTexture {
  readonly uniform: { value: THREE.Texture }
  private level = -1
  private loading = false
  private failed = new Set<number>()
  private lowerSince = 0
  private lastUse = 0
  private readonly tiers: readonly number[]

  constructor(readonly name: string) {
    this.tiers = TIERS[name] ?? [1024]
    this.uniform = { value: FALLBACK[name] ?? GREY }
  }
  get ready(): boolean { return this.level >= 0 }
  get texelSize(): number { return 1 / this.tiers[Math.max(0, this.level)]! }

  async load(level: number, onProgress?: (f: number) => void): Promise<void> {
    if (this.loading || level === this.level) return
    this.loading = true
    try {
      const t = await loadTexture(`${BASE}textures/${this.name}_${TIER_NAME[this.tiers[level]!]}.webp`, LINEAR.has(this.name), onProgress)
      const old = this.uniform.value
      this.uniform.value = t
      if (this.level >= 0) old.dispose()
      this.level = level
    } catch {
      this.failed.add(level)
      if (this.level < 0) for (const f of errorListeners) f(this.name)
    } finally {
      this.loading = false
    }
  }

  releaseIfIdle(now: number): void {
    if (this.level > 0 && !this.loading && this.lastUse && now - this.lastUse > 25 && !this.failed.has(0)) void this.load(0)
  }

  /** Pide el nivel adecuado para `px` píxeles de diámetro aparente. */
  request(px: number, maxTexture: number, now: number): void {
    if (px < 1.5) return
    this.lastUse = now
    if (this.loading) return
    const want = Math.min(maxTexture, px * 2.4)
    let k = this.tiers.findIndex((t) => t >= want)
    if (k < 0) k = this.tiers.length - 1
    while (k > 0 && (this.tiers[k]! > maxTexture || this.failed.has(k))) k--
    if (this.failed.has(k)) return
    if (k > this.level) {
      // Sube por escalones para mostrar mejoras cuanto antes.
      void this.load(this.level < 0 ? 0 : k)
      this.lowerSince = 0
    } else if (k < this.level) {
      if (!this.lowerSince) this.lowerSince = now
      else if (now - this.lowerSince > 20) { this.lowerSince = 0; void this.load(k) }
    } else this.lowerSince = 0
  }
}

/** Los mundos que llevan un rato sin verse vuelven al nivel base y liberan memoria de GPU. */
export function releaseUnused(now: number): void {
  for (const t of cache.values()) t.releaseIfIdle(now)
}

const cache = new Map<string, AdaptiveTexture>()
export function adaptive(name: string): AdaptiveTexture {
  let t = cache.get(name)
  if (!t) cache.set(name, (t = new AdaptiveTexture(name)))
  return t
}

/** Recursos sin nivel adaptativo compartidos por la escena. */
export const shared: { ring: THREE.Texture | null; stars: Float32Array | null } = { ring: null, stars: null }

/** Precarga con progreso real (fracción de bytes recibidos por archivo). */
export async function preload(onProgress: (f: number) => void): Promise<void> {
  const fr: number[] = []
  const report = (i: number) => (f: number) => { fr[i] = f; onProgress(fr.reduce((a, b) => a + b, 0) / fr.length) }
  const jobs: ((p: (f: number) => void) => Promise<void>)[] = [
    async (p) => { shared.ring = await loadTexture(`${BASE}textures/saturn_ring.png`, false, p); shared.ring.wrapS = THREE.ClampToEdgeWrapping },
    async (p) => { shared.stars = new Float32Array(JSON.parse(await (await fetchWithRetry(`${BASE}data/stars.json`, p)).text()) as number[]) },
    (p) => adaptive('milky_way').load(0, p),
    ...['earth', 'earth_clouds', 'earth_night', 'earth_normal', 'earth_specular'].map((n) => (p: (f: number) => void) => adaptive(n).load(1, p)),
    ...['mercury', 'venus_atmosphere', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'moon', 'pluto'].map((n) => (p: (f: number) => void) => adaptive(n).load(0, p)),
  ]
  jobs.forEach((_, i) => { fr[i] = 0 })
  await Promise.all(jobs.map(async (job, i) => {
    try { await job(report(i)) } catch { for (const f of errorListeners) f('recurso') }
    report(i)(1)
  }))
}
