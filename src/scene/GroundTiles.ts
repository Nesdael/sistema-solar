/** Dibuja sobre un mundo las imágenes de satélite que elige `engine/tiles.ts`. */
import * as THREE from 'three'
import { localDirection } from '@/engine/cyclones'
import { parentOf, childrenOf, selectTiles, tileAt, tileBounds, tileKey, type TileId, type TileView, type WantedTile } from '@/engine/tiles'
import { GROUND_FRAG, GROUND_VERT } from './shaders/ground'

interface Tile { id: TileId; mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; texture: THREE.Texture; alpha: number; used: number }
const PARALLEL = 10
const GRID = 12

/** Trozo de esfera con el origen en su centro, para no perder precisión al acercarse. */
function patch(t: TileId): { geometry: THREE.BufferGeometry; center: THREE.Vector3 } {
  const { west, north, size } = tileBounds(t)
  // Las teselas grandes se curvan más.
  const n = t.z < 4 ? 32 : GRID
  const center = new THREE.Vector3(...localDirection(west + size / 2, north - size / 2))
  const pos = new Float32Array((n + 1) ** 2 * 3), nor = new Float32Array(pos.length), uv = new Float32Array((n + 1) ** 2 * 2), idx: number[] = []
  for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++, k++) {
    const d = localDirection(west + (size * i) / n, north - (size * j) / n)
    nor.set(d, k * 3)
    pos.set([d[0] - center.x, d[1] - center.y, d[2] - center.z], k * 3)
    uv.set([i / n, 1 - j / n], k * 2)
    if (i < n && j < n) idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setIndex(idx)
  return { geometry: g, center }
}

export class GroundTiles {
  readonly group = new THREE.Group()
  /** Las imágenes cubren todo lo visible: no hace falta dibujar lo de debajo. */
  covered = false
  /** Hay alguna imagen en pantalla. */
  shown = false
  /** Descargas fallidas seguidas; vuelve a cero con cada éxito. */
  failures = 0
  private readonly tiles = new Map<string, Tile>()
  private readonly loads = new Map<string, { abort: AbortController; wanted: number }>()
  private readonly failed = new Map<string, number>()
  private readonly uniforms: Record<string, THREE.IUniform>
  private readonly base: THREE.ShaderMaterial
  /** Ocupa el sitio del planeta cuando su superficie no se dibuja, para que tape lo que hay detrás. */
  private readonly solid = new THREE.Mesh(new THREE.SphereGeometry(0.996, 96, 48), new THREE.MeshBasicMaterial({ colorWrite: false }))

  constructor(uniforms: Record<string, THREE.IUniform>, private readonly keep: number, private readonly source: { url: (t: TileId) => string; maxZ: number }, defines: Record<string, string> = {}) {
    this.uniforms = uniforms
    this.base = new THREE.ShaderMaterial({ vertexShader: GROUND_VERT, fragmentShader: GROUND_FRAG, defines, transparent: true, depthWrite: false })
    this.solid.visible = false
    this.group.add(this.solid)
  }

  /** `opacity`: de 0 a 1. `ahead`: destino de un vuelo, para tenerlo listo al llegar. */
  update(view: Omit<TileView, 'maxZ'>, opacity: number, now: number, dt: number, flying: boolean, ahead: { lon: number; lat: number; z: number } | null): void {
    for (const t of this.tiles.values()) t.mesh.visible = false
    this.covered = this.shown = false
    const ask: WantedTile[] = []
    if (opacity > 0) {
      const leaves = selectTiles({ ...view, maxZ: this.source.maxZ, coarse: view.coarse * (flying ? 2 : 1) })
      let full = leaves.length > 0 && opacity >= 1
      for (const leaf of leaves) {
        const own = this.tiles.get(tileKey(leaf))
        if (own) this.show(own, opacity, now, dt)
        if (own && own.alpha >= 1) continue
        if (!own) ask.push(leaf)
        // Mientras llega, valen las que ya están: la que la contiene o las que contiene.
        let up = parentOf(leaf), steps = 0
        while (up && !this.tiles.has(tileKey(up))) { up = parentOf(up); steps++ }
        const over = up && this.tiles.get(tileKey(up))
        if (over) this.show(over, opacity, now, dt)
        else if (!own) for (const c of childrenOf(leaf)) { const t = this.tiles.get(tileKey(c)); if (t) this.show(t, opacity, now, dt) }
        if (!over || over.alpha < 1) full = false
        // Sin nada parecido en memoria, una más amplia llega antes y tapa el hueco.
        if (!own && (!over || steps > 3) && leaf.z > 4) { let p: TileId = leaf; for (let k = 0; k < 3; k++) p = parentOf(p) ?? p; ask.push({ ...p, dist: leaf.dist - 1 }) }
      }
      this.covered = full
    }
    this.solid.visible = this.covered
    if (ahead) {
      for (const z of [ahead.z - 3, ahead.z]) {
        if (z < 2 || z > this.source.maxZ) continue
        const c = tileAt(ahead.lon, ahead.lat, z), n = z === ahead.z ? 2 : 1
        for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
          const t = { z, x: (c.x + x + 2 ** (z + 1)) % 2 ** (z + 1), y: c.y + y }
          if (t.y >= 0 && t.y < 2 ** z && !this.tiles.has(tileKey(t))) ask.push({ ...t, dist: 5 + Math.hypot(x, y) })
        }
      }
    }
    this.request(ask, now)
    this.trim(now)
  }

  private show(t: Tile, opacity: number, now: number, dt: number): void {
    if (t.used !== now) {
      t.alpha = Math.min(1, t.alpha + dt * 4)
      t.used = now
    }
    t.mesh.visible = this.shown = true
    t.mesh.material.uniforms.uAlpha!.value = t.alpha * opacity
  }

  private request(ask: WantedTile[], now: number): void {
    const list = [...new Map(ask.sort((a, b) => b.dist - a.dist).map((t) => [tileKey(t), t])).values()].reverse()
    for (const t of list) { const l = this.loads.get(tileKey(t)); if (l) l.wanted = now }
    // Lo que ya no interesa deja sitio.
    for (const [k, l] of this.loads) if (now - l.wanted > 0.4) { l.abort.abort(); this.loads.delete(k) }
    for (const t of list) {
      if (this.loads.size >= PARALLEL) break
      const k = tileKey(t)
      // Tras varios fallos seguidos se espera más, para no insistir sin conexión.
      if (this.loads.has(k) || now - (this.failed.get(k) ?? -Infinity) < 15 || (this.failures > 8 && this.loads.size > 0)) continue
      void this.load(t, k, now)
    }
  }

  private async load(id: TileId, k: string, now: number): Promise<void> {
    const abort = new AbortController()
    this.loads.set(k, { abort, wanted: now })
    try {
      const r = await fetch(this.source.url(id), { signal: abort.signal, credentials: 'omit' })
      // El mosaico no llega a algunas zonas, como los polos de Venus: no es un fallo.
      if (r.status === 404) { this.failed.set(k, Infinity); return }
      if (!r.ok) throw new Error(String(r.status))
      const bmp = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
      if (abort.signal.aborted) { bmp.close(); return }
      const texture = new THREE.Texture(bmp as unknown as HTMLImageElement)
      texture.flipY = false
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = 4
      texture.needsUpdate = true
      texture.onUpdate = () => { bmp.close(); texture.onUpdate = null }
      const { geometry, center } = patch(id)
      const material = this.base.clone()
      material.uniforms = { ...this.uniforms, uMap: { value: texture }, uAlpha: { value: 0 } }
      const mesh = new THREE.Mesh(geometry, material)
      mesh.position.copy(center)
      mesh.frustumCulled = false
      mesh.visible = false
      // Las más detalladas, encima.
      mesh.renderOrder = 0.1 + id.z * 0.01
      this.group.add(mesh)
      this.tiles.set(k, { id, mesh, texture, alpha: 0, used: now })
      this.failures = 0
    } catch {
      if (!abort.signal.aborted) { this.failed.set(k, now); this.failures++ }
    } finally {
      if (this.loads.get(k)?.abort === abort) this.loads.delete(k)
    }
  }

  /** Libera las que llevan más tiempo sin verse; tras un rato lejos del suelo, todas. */
  private trim(now: number): void {
    const idle = [...this.tiles].filter(([, t]) => now - t.used > 2).sort((a, b) => a[1].used - b[1].used)
    let extra = this.tiles.size - this.keep
    for (const [k, t] of idle) {
      if (extra-- <= 0 && now - t.used < 40) break
      this.drop(k, t)
    }
  }
  private drop(k: string, t: Tile): void {
    this.group.remove(t.mesh)
    t.mesh.geometry.dispose()
    t.mesh.material.dispose()
    t.texture.dispose()
    this.tiles.delete(k)
  }
  get bytes(): number { return this.tiles.size * 256 * 256 * 4 * 1.333 }
  dispose(): void {
    this.solid.geometry.dispose()
    this.solid.material.dispose()
    for (const l of this.loads.values()) l.abort.abort()
    this.loads.clear()
    for (const [k, t] of this.tiles) this.drop(k, t)
    this.base.dispose()
  }
}
