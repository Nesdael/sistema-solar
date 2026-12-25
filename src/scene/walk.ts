/** Dibujo de la exploración a pie: terreno por trozos, piedras, líquidos, cielo y astros; y, en los gigantes, las nubes por dentro. */
import * as THREE from 'three'
import { DEG, type Vec3 } from '@/astronomy/constants'
import { equatorialDir } from '@/astronomy/cosmos'
import type { InSky } from '@/astronomy/ground'
import { findBody } from '@/data'
import { giantAir, GIANTS, GROUNDS, heightAt, type Air, type Rgb } from '@/data/grounds'
import RELIEF from '@/data/relief.json'
import type { QualityName } from '@/engine/quality'
import { loadTexture, shared } from '@/engine/textures'
import { gr, GRIDS, magnitude, rockAt, useGround, type Rock } from '@/engine/walk'
import { DISC_FRAG } from './shaders/observatory'
import { CAST_FRAG, CAST_VERT, DIVE_FRAG, GDISC_VERT, LAND_FRAG, LAND_VERT, LIQUID_FRAG, LIQUID_VERT, PLUME_FRAG, PLUME_VERT, ROCK_FRAG, ROCK_VERT, SKY_VERT, SPACE_FRAG, STAR_FRAG, STAR_VERT, VEIL_FRAG } from './shaders/walk'

const BASE = import.meta.env.BASE_URL, AIR_ID: Record<Air, number> = { none: 0, earth: 1, mars: 2, venus: 3, titan: 4, pluto: 5 }
/** Cuadros por lado de cada trozo y tamaños del menor y del mayor, en m. */
const N = 40, LEAF = 12, ROOT = LEAF * 2 ** 10, REACH = 46000
const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep
const COLOR: Record<string, string> = { sun: '#ffdf9e', earth: '#9cc9ff', moon: '#e8edf5', jupiter: '#ffe0b8', saturn: '#f1dba6', mars: '#ff9d6b', venus: '#fff1cf' }

interface Tile { mesh: THREE.Mesh; used: number }
interface HeightMap { tex: THREE.DataTexture; next: Float32Array<ArrayBuffer>; size: number; at: [number, number]; want: [number, number]; row: number }
type Disc = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>

/** Ruido que se repite: valor en rojo, pendientes en verde y azul, otro ruido en alfa. */
function grain(size = 256): THREE.DataTexture {
  const h = new Float32Array(size * size), h2 = new Float32Array(size * size), out = new Uint8Array(size * size * 4)
  let s = 7
  const rnd = (): number => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
  for (const dst of [h, h2]) {
    let amp = 1
    for (let f = 4; f <= 64; f *= 2) {
      const g = Float32Array.from({ length: f * f }, rnd)
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const u = (x / size) * f, v = (y / size) * f, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), i1 = (i + 1) % f, j1 = (j + 1) % f
        const t = g[j * f + i]! * (1 - p) + g[j * f + i1]! * p, w = g[j1 * f + i]! * (1 - p) + g[j1 * f + i1]! * p
        dst[y * size + x]! += amp * (t + (w - t) * q)
      }
      amp *= 0.56
    }
    let lo = Infinity, hi = -Infinity
    for (const v of dst) { if (v < lo) lo = v; if (v > hi) hi = v }
    for (let i = 0; i < dst.length; i++) dst[i] = (dst[i]! - lo) / (hi - lo)
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const at = (a: number, b: number): number => h[((b + size) % size) * size + ((a + size) % size)]!, i = (y * size + x) * 4
    out[i] = at(x, y) * 255
    out[i + 1] = clamp(127.5 + (at(x + 1, y) - at(x - 1, y)) * 900, 0, 255)
    out[i + 2] = clamp(127.5 + (at(x, y + 1) - at(x, y - 1)) * 900, 0, 255)
    out[i + 3] = h2[y * size + x]! * 255
  }
  const t = new THREE.DataTexture(out, size, size)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true
  return t
}
/** Piedra: una esfera deformada, con caras rotas o alisada. */
function pebble(seed: number, round: boolean): THREE.BufferGeometry {
  const base = new THREE.IcosahedronGeometry(1, round ? 3 : 2), p = base.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3()
  const cuts = Array.from({ length: round ? 0 : 7 }, (_, i) => new THREE.Vector4(...new THREE.Vector3(Math.sin(seed * 3.1 + i * 2.4), Math.sin(seed * 1.7 + i * 1.3) * 0.8, Math.cos(seed * 2.3 + i * 2.9)).normalize().toArray(), 0.62 + 0.25 * Math.abs(Math.sin(seed + i * 5.1))))
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = Math.sin(v.x * 2.6 + seed) * Math.cos(v.y * 2.9 - seed * 2) + 0.5 * Math.sin(v.z * 5.3 + v.x * 3.7 + seed * 4)
    v.multiplyScalar(1 + n * (round ? 0.06 : 0.13))
    for (const c of cuts) { const d = v.x * c.x + v.y * c.y + v.z * c.z - c.w; if (d > 0) v.addScaledVector(new THREE.Vector3(c.x, c.y, c.z), -d * 0.92) }
    p.setXYZ(i, v.x, v.y * (round ? 0.72 : 0.78), v.z)
  }
  if (round) { base.deleteAttribute('uv'); base.deleteAttribute('normal'); base.computeVertexNormals(); return base }
  base.computeVertexNormals()
  return base
}

export class WalkView {
  private readonly gl: THREE.WebGLRenderer
  private readonly ctx: CanvasRenderingContext2D
  private readonly scene = new THREE.Scene()
  private readonly casters = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(70, 1, 0.25, 90000)
  private readonly eye = new THREE.OrthographicCamera(-46, 46, 46, -46, 1, 700)
  private readonly shadow = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType) })
  private readonly full = new THREE.BufferGeometry()
  private readonly quad = new THREE.PlaneGeometry(2, 2)
  private readonly black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  private readonly grain = grain()
  private readonly index: THREE.BufferAttribute
  private readonly tiles = new Map<string, Tile>()
  private readonly discs = new Map<string, Disc>()
  private readonly maps = new Map<string, Promise<THREE.Texture>>()
  private readonly owned: THREE.Texture[] = []
  private readonly near: HeightMap
  private readonly far: HeightMap
  private readonly rocks: { a: THREE.InstancedMesh; b: THREE.InstancedMesh }[] = []
  private readonly rockAnchor = new THREE.Vector3(1e9, 0, 0)
  private readonly u
  private readonly land: THREE.ShaderMaterial
  private readonly stone: THREE.ShaderMaterial
  private readonly cast = new THREE.ShaderMaterial({ vertexShader: CAST_VERT, fragmentShader: CAST_FRAG })
  private readonly liquid: Disc
  private readonly space: THREE.ShaderMaterial
  private readonly veil: THREE.ShaderMaterial
  private readonly dive: THREE.ShaderMaterial
  private readonly stars: THREE.ShaderMaterial
  private readonly dots: THREE.ShaderMaterial
  private readonly dotGeo = new THREE.BufferGeometry()
  private readonly plumes: Disc[] = []
  private readonly ground = new THREE.Group()
  /** Aparte: el velo del aire es transparente y, en la misma escena, se dibujaría encima del suelo. */
  private readonly sky = new THREE.Scene()
  private readonly diveMesh: THREE.Mesh
  private exposure = 1
  /** La persona está a la sombra de una montaña. */
  private shaded = false
  private version = -1
  private tick = 0
  private split = 2.2
  private low = false
  private w = 1
  private h = 1
  private ratio = 1
  private dead = false

  constructor(canvas: HTMLCanvasElement, private readonly over: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.gl.outputColorSpace = THREE.LinearSRGBColorSpace
    this.gl.autoClear = false
    this.gl.info.autoReset = true
    this.ctx = over.getContext('2d')!
    this.black.needsUpdate = true
    this.full.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
    this.near = this.heightMap(288, 2600); this.far = this.heightMap(288, 68000)
    // Cada trozo lleva alrededor una falda que tapa las juntas.
    const m = N + 3, idx: number[] = []
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i; idx.push(a, a + m, a + 1, a + 1, a + m, a + m + 1) }
    this.index = new THREE.BufferAttribute(new Uint16Array(idx), 1)
    const v3 = (): { value: THREE.Vector3 } => ({ value: new THREE.Vector3() })
    this.u = {
      uSunL: v3(), uAir: { value: 0 }, uDay: { value: 1 }, uHidden: { value: 0 }, uExp: { value: 1 }, uBeam: v3(), uAmb: v3(), uShine: v3(), uShineL: v3(), uLampC: { value: new THREE.Vector3(1.3, 1.2, 1) }, uFog: { value: 0 }, uLamp: { value: 0 }, uR: { value: 1e6 }, uCam: v3(),
      uNear: { value: this.near.tex }, uFar: { value: this.far.tex }, uNearAt: { value: new THREE.Vector4(0, 0, this.near.size, 0) }, uFarAt: { value: new THREE.Vector4(0, 0, this.far.size, 0) }, uGrain: { value: this.grain }, uDepth: { value: this.shadow.depthTexture as THREE.Texture }, uSunMat: { value: new THREE.Matrix4() }, uSunMap: { value: 0 }, uMarch: { value: 1 }, uTime: { value: 0 },
      uF: v3(), uU: v3(), uRight: v3(), uTan: { value: new THREE.Vector2() },
    }
    const c = (): { value: THREE.Vector3 } => v3(), rays = { uF: this.u.uF, uU: this.u.uU, uR: this.u.uRight, uTan: this.u.uTan }
    this.land = new THREE.ShaderMaterial({ vertexShader: LAND_VERT, fragmentShader: LAND_FRAG, uniforms: { ...this.u, uSplit: { value: this.split }, uLow: c(), uHigh: c(), uSteep: c(), uMark: c(), uGloss: { value: 0 }, uGlow: { value: 0 }, uLevel: { value: -1e6 }, uSpanH: { value: 100 }, uGrit: { value: 1 }, uSnow: { value: 0 } } })
    this.stone = new THREE.ShaderMaterial({ vertexShader: ROCK_VERT, fragmentShader: ROCK_FRAG, uniforms: { ...this.u, uReach: { value: 48 }, uColor: c(), uLow: this.land.uniforms.uLow!, uGloss: { value: 0 } } })
    const flat = { depthTest: false, depthWrite: false } as const, add = { ...flat, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation } as const
    const gx = equatorialDir(0, 0), gy = equatorialDir(90, 0), gz = equatorialDir(0, 90)
    this.space = new THREE.ShaderMaterial({ ...flat, vertexShader: SKY_VERT, fragmentShader: SPACE_FRAG, uniforms: { ...rays, uMilky: { value: this.black }, uGal: { value: new THREE.Matrix3() }, uStars: { value: 1 } } })
    this.space.userData.gal = new THREE.Matrix3().set(gx[0], gy[0], gz[0], gx[1], gy[1], gz[1], gx[2], gy[2], gz[2])
    this.veil = new THREE.ShaderMaterial({ ...add, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: SKY_VERT, fragmentShader: VEIL_FRAG, uniforms: { ...this.u, ...rays } })
    this.dive = new THREE.ShaderMaterial({ ...flat, vertexShader: SKY_VERT, fragmentShader: DIVE_FRAG, uniforms: { ...rays, uGrain: { value: this.grain }, uRing: { value: this.black }, uSunL: this.u.uSunL, uSky: c(), uDeep: c(), uPole: c(), uDeck: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uTint: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, uCount: { value: 0 }, uAt: c(), uP: { value: 1 }, uKm: { value: 7e4 }, uTime: this.u.uTime, uExp: { value: 1 }, uSunR: { value: 0.002 }, uRings: { value: 0 }, uSteps: { value: 70 }, uDust: { value: 25 } } })
    const point = (tw: number) => ({ uM: { value: new THREE.Matrix3() }, uPx: { value: 1 }, uLimit: { value: 6 }, uTwinkle: { value: tw }, uTime: this.u.uTime })
    this.stars = new THREE.ShaderMaterial({ ...add, vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, uniforms: point(1) })
    this.dots = new THREE.ShaderMaterial({ ...add, vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, uniforms: point(0) })

    const put = <T extends THREE.Object3D>(o: T, order: number, group: THREE.Object3D = this.sky): T => { o.frustumCulled = false; o.renderOrder = order; group.add(o); return o }
    put(new THREE.Mesh(this.full, this.space), 0)
    const cat = shared.stars
    if (cat) {
      const n = cat.getUint32(0, true), pos = new Float32Array(n * 3), star = new Float32Array(n * 2)
      for (let i = 0; i < n; i++) {
        const o = 8 + i * 8, ra = (cat.getUint16(o, true) / 65535) * 2 * Math.PI, dec = (cat.getInt16(o + 2, true) / 32767) * Math.PI * 0.5
        pos.set([Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)], i * 3)
        star.set([cat.getUint8(o + 6) / 11 - 2, (cat.getUint8(o + 7) - 40) / 80], i * 2)
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aStar', new THREE.BufferAttribute(star, 2))
      put(new THREE.Points(g, this.stars), 1)
    }
    this.dotGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3)); this.dotGeo.setAttribute('aStar', new THREE.BufferAttribute(new Float32Array(8 * 2), 2))
    put(new THREE.Points(this.dotGeo, this.dots), 2)
    put(new THREE.Mesh(this.full, this.veil), 9)

    // Líquido: anillos cada vez más anchos alrededor de la cámara.
    const rings = 90, sides = 96, lp: number[] = [0, 0, 0], li: number[] = []
    for (let r = 0; r < rings; r++) for (let s = 0; s < sides; s++) { const d = 1.2 * 1.13 ** r, a = (s / sides) * Math.PI * 2; lp.push(Math.cos(a) * d, 0, Math.sin(a) * d) }
    for (let s = 0; s < sides; s++) li.push(0, 1 + ((s + 1) % sides), 1 + s)
    for (let r = 0; r < rings - 1; r++) for (let s = 0; s < sides; s++) { const a = 1 + r * sides + s, b = 1 + r * sides + ((s + 1) % sides); li.push(a, b, a + sides, b, b + sides, a + sides) }
    const lg = new THREE.BufferGeometry()
    lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lp), 3)); lg.setIndex(li)
    this.liquid = put(new THREE.Mesh(lg, new THREE.ShaderMaterial({ vertexShader: LIQUID_VERT, fragmentShader: LIQUID_FRAG, side: THREE.DoubleSide, uniforms: { ...this.u, uLevelY: { value: 0 }, uKindL: { value: 0 } } })) as unknown as Disc, 21, this.ground)
    for (let i = 0; i < 6; i++) this.plumes.push(put(new THREE.Mesh(this.quad, new THREE.ShaderMaterial({ ...add, depthTest: true, side: THREE.DoubleSide, vertexShader: PLUME_VERT, fragmentShader: PLUME_FRAG, uniforms: { ...this.u, uAt: c(), uSize: { value: new THREE.Vector2(1, 1) }, uAsh: { value: 0 }, uSeed: { value: i * 0.37 } } })), 30, this.ground))
    this.diveMesh = new THREE.Mesh(this.full, this.dive); this.diveMesh.frustumCulled = false
    this.scene.add(this.ground, this.diveMesh)
    void this.map('milky_way_2k').then((t) => { this.space.uniforms.uMilky!.value = t }).catch(() => undefined)
  }

  private heightMap(n: number, size: number): HeightMap {
    const tex = new THREE.DataTexture(new Float32Array(n * n), n, n, THREE.RedFormat, THREE.FloatType), linear = this.gl.extensions.has('OES_texture_float_linear')
    tex.magFilter = tex.minFilter = linear ? THREE.LinearFilter : THREE.NearestFilter; tex.needsUpdate = true
    return { tex, next: new Float32Array(n * n), size, at: [0, 0], want: [0, 0], row: 0 }
  }
  private map(name: string, ext = 'webp'): Promise<THREE.Texture> {
    let m = this.maps.get(name)
    if (!m) this.maps.set(name, (m = loadTexture(`${BASE}textures/${name}.${ext}`, true).then((t) => { if (this.dead) t.dispose(); else this.owned.push(t); return t })))
    return m
  }
  resize(w: number, h: number, ratio: number, q: QualityName): void {
    this.w = w; this.h = h; this.low = q === 'minimal' || q === 'low'
    // Las nubes de los gigantes cuestan mucho más por píxel.
    this.ratio = GIANTS[gr.body] ? Math.min(ratio, this.low ? 0.45 : q === 'medium' ? 0.55 : 0.7) : ratio
    this.split = this.low ? 1.5 : 2.2
    this.land.uniforms.uSplit!.value = this.split
    this.u.uMarch.value = q === 'minimal' ? 0 : 1
    this.gl.setPixelRatio(this.ratio); this.gl.setSize(w, h, false)
    this.over.width = Math.round(w * ratio); this.over.height = Math.round(h * ratio)
    this.camera.aspect = w / h
    this.camera.fov = w > h ? 62 : 76
    this.camera.updateProjectionMatrix()
  }

  private reset(): void {
    this.version = gr.version
    for (const t of this.tiles.values()) t.mesh.geometry.dispose(), t.mesh.removeFromParent()
    this.tiles.clear()
    for (const r of this.rocks) { r.a.geometry.dispose(); r.a.removeFromParent(); r.b.removeFromParent(); r.a.dispose(); r.b.dispose() }
    this.rocks.length = 0
    for (const d of this.discs.values()) d.visible = false
    const s = gr.spot, w = GROUNDS[gr.body], giant = GIANTS[gr.body]
    this.ground.visible = !giant; this.diveMesh.visible = !!giant
    if (giant) {
      const d = this.dive.uniforms, set = (k: string, c: Rgb): void => { (d[k]!.value as THREE.Vector3).set(...c) }
      set('uSky', giant.sky); set('uDeep', giant.deep)
      d.uCount!.value = giant.decks.length; d.uKm!.value = giant.km; d.uRings!.value = gr.body === 'saturn' ? 1 : 0; d.uSteps!.value = this.low ? 44 : 64; d.uDust!.value = (0.306 * giant.t1) / giant.lapse
      giant.decks.forEach((k, i) => { (d.uDeck!.value as THREE.Vector4[])[i]!.set(heightAt(giant, k.p), k.thick, 0.05 + 0.03 * i, [0.5, 0.42, 0.36][i]!); (d.uTint!.value as THREE.Vector3[])[i]!.set(...k.color) })
      if (gr.body === 'saturn') void this.map('saturn_ring', 'png').then((t) => { d.uRing!.value = t }).catch(() => undefined)
      this.exposure = 0
      return
    }
    if (!s || !w || !gr.terrain) return
    const l = this.land.uniforms, set = (k: string, c: Rgb, m = l): void => { (m[k]!.value as THREE.Vector3).set(...c) }
    set('uLow', s.matter.low); set('uHigh', s.matter.high); set('uSteep', s.matter.steep); set('uMark', s.matter.mark); set('uColor', s.rock.color, this.stone.uniforms)
    l.uGloss!.value = s.matter.gloss ?? 0; this.stone.uniforms.uGloss!.value = (s.matter.gloss ?? 0) * 0.6; l.uLevel!.value = s.liquid?.level ?? -1e6; l.uSnow!.value = s.id === 'himalaya' ? 1 : 0
    l.uSpanH!.value = Math.max(6, (s.recipe.range?.h ?? 0) * 0.35 + s.recipe.hills.h + (s.recipe.dunes?.h ?? 0) + (s.recipe.ridges?.h ?? 0) + (s.recipe.blades?.h ?? 0))
    this.u.uR.value = w.km * 1000; this.u.uAir.value = AIR_ID[w.air]
    this.liquid.visible = !!s.liquid
    this.liquid.material.uniforms.uKindL!.value = s.liquid ? { water: 0, methane: 1, lava: 2 }[s.liquid.kind] : 0
    this.plumes.forEach((m, i) => {
      const p = s.plumes?.[i], u = m.material.uniforms
      m.visible = !!p
      if (!p) return
      m.userData.at = [gr.x + Math.sin(p.az * DEG) * p.at, gr.z - Math.cos(p.az * DEG) * p.at]
      ;(u.uSize!.value as THREE.Vector2).set(p.w, p.h); u.uAsh!.value = p.kind === 'ash' ? 1 : 0
    })
    for (const [k, seed] of [0, 0, 0, 1, 1].entries()) {
      const g = pebble(k * 2.7 + 1 + seed, !!s.rock.round), cap = seed ? 420 : this.low ? 500 : 900, a = new THREE.InstancedMesh(g, this.stone, cap), b = new THREE.InstancedMesh(g, this.cast, cap)
      b.instanceMatrix = a.instanceMatrix; a.count = b.count = 0; a.frustumCulled = b.frustumCulled = false; a.renderOrder = 19
      this.ground.add(a); this.casters.add(b); this.rocks.push({ a, b })
    }
    this.rockAnchor.set(1e9, 0, 0)
    for (const m of [this.near, this.far]) { m.want = [gr.x, gr.z]; m.row = 0; while (!this.bake(m, 40)) { /* completo antes de empezar */ } }
    this.exposure = 0
  }
  /** Rellena unas filas del mapa de alturas y lo cambia cuando está completo. */
  private bake(m: HeightMap, rows: number): boolean {
    const n = m.tex.image.width as number, step = m.size / n, t = gr.terrain!
    for (let end = Math.min(n, m.row + rows); m.row < end; m.row++) for (let i = 0; i < n; i++) m.next[m.row * n + i] = t.height(m.want[0] + (i + 0.5 - n / 2) * step, m.want[1] + (m.row + 0.5 - n / 2) * step, step)
    if (m.row < n) return false
    const old = m.tex.image.data as Float32Array<ArrayBuffer>
    m.tex.image.data = m.next as never; m.next = old; m.at = [m.want[0], m.want[1]]; m.tex.needsUpdate = true; m.row = 0
    const at = m === this.near ? this.u.uNearAt.value : this.u.uFarAt.value
    at.set(m.at[0], m.at[1], m.size, 0)
    return true
  }

  private build(size: number, i: number, j: number): THREE.Mesh {
    const t = gr.terrain!, m = N + 3, step = size / N, x0 = i * size, z0 = j * size, big = N + 3, hs = new Float32Array(big * big)
    for (let b = 0; b < big; b++) for (let a = 0; a < big; a++) hs[b * big + a] = t.height(x0 + (a - 1) * step, z0 + (b - 1) * step, step)
    const pos = new Float32Array(m * m * 3), nor = new Float32Array(m * m * 3), data = new Float32Array(m * m * 4), hAt = (a: number, b: number): number => hs[(b + 1) * big + a + 1]!
    const marked = !!(gr.spot!.recipe.ridges ?? gr.spot!.recipe.cells ?? gr.spot!.recipe.blades ?? gr.spot!.recipe.cracks ?? gr.spot!.recipe.slabs)
    let lo = Infinity, hi = -Infinity
    for (let b = 0; b < m; b++) for (let a = 0; a < m; a++) {
      const k = b * m + a, ca = clamp(a - 1, 0, N), cb = clamp(b - 1, 0, N), skirt = a === 0 || b === 0 || a === m - 1 || b === m - 1 ? step * 1.6 + size * 0.004 : 0, y = hAt(ca, cb)
      if (y < lo) lo = y
      if (y > hi) hi = y
      pos[k * 3] = ca * step; pos[k * 3 + 1] = y - skirt; pos[k * 3 + 2] = cb * step
      const dx = hAt(ca - 1, cb) - hAt(ca + 1, cb), dz = hAt(ca, cb - 1) - hAt(ca, cb + 1), q = Math.hypot(dx, 2 * step, dz)
      nor[k * 3] = dx / q; nor[k * 3 + 1] = (2 * step) / q; nor[k * 3 + 2] = dz / q
      // Altura que tendría en el trozo del doble de tamaño: se pasa de una a otra sin saltos.
      const oa = ca & 1, ob = cb & 1, coarse = oa && ob ? (hAt(ca + 1, cb - 1) + hAt(ca - 1, cb + 1)) / 2 : oa ? (hAt(ca - 1, cb) + hAt(ca + 1, cb)) / 2 : ob ? (hAt(ca, cb - 1) + hAt(ca, cb + 1)) / 2 : y
      data[k * 4] = coarse - skirt; data[k * 4 + 1] = marked ? t.mark(x0 + ca * step, z0 + cb * step) : 0; data[k * 4 + 2] = size === ROOT ? 1e9 : size
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aData', new THREE.BufferAttribute(data, 4)); g.setIndex(this.index)
    // La curvatura baja lo que está lejos: la esfera que lo envuelve lo tiene en cuenta.
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(size / 2, (lo + hi) / 2, size / 2), size * 0.75 + (hi - lo) + (REACH * REACH) / (2 * this.u.uR.value) * Math.min(1, size / 3000))
    const mesh = new THREE.Mesh(g, this.land)
    mesh.userData.at = [x0, z0]; mesh.renderOrder = 20
    this.ground.add(mesh)
    return mesh
  }
  /** Elige los trozos según la distancia y prepara los que faltan, sin pasarse de tiempo. */
  private tiling(): void {
    const start = performance.now(), ready = useGround.getState().ready, limit = ready < 1 ? 26 : 5, floor = gr.terrain!.height(gr.x, gr.z), wanted: [number, number, number, number][] = []
    this.tick++
    const visit = (size: number, i: number, j: number): boolean => {
      const x = i * size, z = j * size, dx = Math.max(x - gr.x, 0, gr.x - x - size), dz = Math.max(z - gr.z, 0, gr.z - z - size), d = Math.hypot(dx, dz, Math.max(0, gr.y - floor - 40))
      if (d > REACH) return true
      const key = `${size},${i},${j}`, t = this.tiles.get(key)
      if (size > LEAF && d < size * this.split) {
        // Se parte solo cuando los cuatro hijos están listos; mientras, se ve el padre.
        let all = true
        for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) if (!has(size / 2, i * 2 + a, j * 2 + b)) all = false
        if (all || !t) { let ok = true; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) ok = visit(size / 2, i * 2 + a, j * 2 + b) && ok; if (ok || !t) return ok }
      }
      if (t) { t.used = this.tick; t.mesh.visible = true; return true }
      wanted.push([d / size, size, i, j])
      return false
    }
    const has = (size: number, i: number, j: number): boolean => { const x = i * size, z = j * size, dx = Math.max(x - gr.x, 0, gr.x - x - size), dz = Math.max(z - gr.z, 0, gr.z - z - size), d = Math.hypot(dx, dz, Math.max(0, gr.y - floor - 40)); if (this.tiles.has(`${size},${i},${j}`)) { this.tiles.get(`${size},${i},${j}`)!.used = this.tick; return true } if (size > LEAF && d < size * this.split && this.tiles.has(`${size / 2},${i * 2},${j * 2}`)) return true; wanted.push([d / size, size, i, j]); return false }
    for (const t of this.tiles.values()) t.mesh.visible = false
    const r = Math.ceil(REACH / ROOT), ci = Math.floor(gr.x / ROOT), cj = Math.floor(gr.z / ROOT)
    let done = true
    for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) done = visit(ROOT, i, j) && done
    wanted.sort((a, b) => b[1] - a[1] || a[0] - b[0])
    let made = 0
    for (const [, size, i, j] of wanted) { const key = `${size},${i},${j}`; if (this.tiles.has(key)) continue; if (performance.now() - start > limit) break; const mesh = this.build(size, i, j); mesh.visible = false; this.tiles.set(key, { mesh, used: this.tick }); made++ }
    if (ready < 1) useGround.setState({ ready: !wanted.length ? 1 : Math.min(0.97, Math.max(ready, this.tiles.size / (this.low ? 420 : 640))) })
    if (made && this.tiles.size > 1100) for (const [k, t] of [...this.tiles].sort((a, b) => a[1].used - b[1].used).slice(0, this.tiles.size - 950)) { if (t.used === this.tick) continue; t.mesh.geometry.dispose(); t.mesh.removeFromParent(); this.tiles.delete(k) }
    for (const t of this.tiles.values()) if (t.mesh.visible) { const [x, z] = t.mesh.userData.at as [number, number]; t.mesh.position.set(x - gr.x, -gr.y, z - gr.z) }
  }
  private stones(): void {
    const s = gr.spot!, t = gr.terrain!, reach = this.stone.uniforms.uReach!.value as number
    if (Math.hypot(gr.x - this.rockAnchor.x, gr.z - this.rockAnchor.z) > 4) {
      this.rockAnchor.set(gr.x, 0, gr.z)
      const count = this.rocks.map(() => 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), k3 = new THREE.Vector3()
      for (const g of [0, 1] as const) {
        const size = GRIDS[g], far = g ? reach * 8.5 : reach + 4, n = Math.ceil(far / size), ci = Math.floor(gr.x / size), cj = Math.floor(gr.z / size)
        for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
          const r: Rock | null = rockAt(s, t.seed, g, i, j)
          if (!r || Math.hypot(r.x - gr.x, r.z - gr.z) > far) continue
          const v = g ? 3 + (r.k > 0.5 ? 1 : 0) : Math.floor(r.k * 2.999), slot = this.rocks[v]!, y = t.height(r.x, r.z)
          if (count[v]! >= slot.a.instanceMatrix.count || (s.liquid && y < s.liquid.level - r.r)) continue
          const wide = 0.8 + 0.5 * ((r.k * 7.3) % 1)
          m.compose(p.set(r.x - gr.x, y + r.r * 0.22, r.z - gr.z), q.setFromEuler(e.set((r.k - 0.5) * 0.7, r.k * 44, ((r.k * 5) % 1 - 0.5) * 0.7)), k3.set(r.r * wide, r.r, r.r * (1.7 - wide)))
          slot.a.setMatrixAt(count[v]!++, m)
        }
      }
      this.rocks.forEach((r, i) => { r.a.count = r.b.count = count[i]!; r.a.instanceMatrix.needsUpdate = true })
    }
    for (const r of this.rocks) { r.a.position.set(this.rockAnchor.x - gr.x, -gr.y, this.rockAnchor.z - gr.z); r.b.position.copy(r.a.position) }
  }

  /** Luz directa y del cielo para cada tipo de aire, con el Sol a 1 en lo alto. */
  private light(air: Air): void {
    const s = gr.sky!, sin = s.sun.dir[1], alt = s.sun.alt, up = smooth(alt, -s.sun.size / DEG, s.sun.size / DEG), open = 1 - s.hidden, { u } = this
    const beam = u.uBeam.value, amb = u.uAmb.value, mass = 1 / (Math.max(sin, 0) + 0.03 * Math.exp(-Math.max(sin, 0) * 12) + 0.012)
    let day = open * smooth(alt, -8, 8)
    beam.set(3, 2.94, 2.85).multiplyScalar(up * open)
    amb.setScalar(0.028 * up * open)
    if (air === 'earth') { beam.set(3 * Math.exp(-0.06 * mass), 2.94 * Math.exp(-0.12 * mass), 2.85 * Math.exp(-0.26 * mass)).multiplyScalar(up * open); amb.set(0.22, 0.32, 0.5).multiplyScalar(day * (0.25 + 0.75 * Math.max(0, sin)) + 0.1 * smooth(alt, -14, -2) * (1 - day)); amb.addScalar(0.004) }
    else if (air === 'mars') { beam.set(1.7 * Math.exp(-0.12 * mass), 1.55 * Math.exp(-0.165 * mass), 1.4 * Math.exp(-0.22 * mass)).multiplyScalar(up * open); amb.set(0.5, 0.34, 0.215).multiplyScalar(smooth(alt, -12, 22) * open + 0.006) }
    else if (air === 'venus') { day = smooth(alt, -9, 30); beam.setScalar(0); amb.set(1.05, 0.6, 0.23).multiplyScalar(0.012 + day) }
    else if (air === 'titan') { day = smooth(alt, -16, 26); beam.setScalar(0); amb.set(0.9, 0.5, 0.17).multiplyScalar(0.008 + day) }
    else if (air === 'pluto') amb.set(0.02, 0.03, 0.05).multiplyScalar(day + 0.05)
    u.uDay.value = day; u.uHidden.value = s.hidden
    // Luz del planeta: la Tierra en la noche lunar, Júpiter en Ío.
    u.uShine.value.set(1, 0.97, 0.92).multiplyScalar(air === 'venus' || air === 'titan' ? 0 : 3 * s.shine)
    u.uShineL.value.set(...s.shineDir)
    if (air !== 'venus' && air !== 'titan') amb.addScalar(0.00012)
    const m = gr.spot!.matter, base = (m.low[1] + m.high[1]) / 2, lux = base * (beam.y * Math.max(sin, 0.2) * 0.95 + amb.y + u.uShine.value.y * 0.5) + (useGround.getState().lamp ? 0.01 : 0) + (air === 'earth' ? 0.05 * day : air === 'mars' ? 0.05 * day : air === 'venus' || air === 'titan' ? 0.07 * day : 0)
    // Los ojos se adaptan, pero no del todo: la noche sigue siendo noche.
    if (this.tick % 24 === 1) this.shaded = beam.y > 0.01 && this.blocked(s.sun)
    // Con aire, abrir tanto el diafragma volvería gris el cielo nocturno; y en el ocaso marciano, blanco el azul que rodea al Sol.
    const dim = air === 'venus' || air === 'titan' ? 0.3 + 0.7 * smooth(day, 0, 0.12) : air === 'mars' ? 1 - 0.55 * smooth(alt, -9, -1) * (1 - smooth(alt, 4, 16)) : air === 'earth' ? 1 - 0.72 * smooth(alt, -16, -4) * (1 - smooth(alt, 3, 14)) : 1
    const want = dim * (this.shaded ? (air === 'none' || air === 'pluto' ? 3 : 1.5) : 1) * Math.min(air === 'mars' ? 34 : air === 'earth' ? 26 : 420, 0.2 / Math.max(lux, 1e-6) ** 0.86 * 0.2 ** -0.14 * 0.95)
    this.exposure = this.exposure === 0 ? want : this.exposure * (want / this.exposure) ** 0.05
    u.uExp.value = this.exposure
    u.uLamp.value = useGround.getState().lamp ? 1 : 0
  }

  frame(time: number, reduced: boolean): void {
    if (this.version !== gr.version) this.reset()
    const s = gr.sky, { u } = this, st = useGround.getState()
    if (!s) return
    const cp = Math.cos(gr.pitch), f = u.uF.value.set(Math.sin(gr.yaw) * cp, Math.sin(gr.pitch), -Math.cos(gr.yaw) * cp)
    this.camera.position.set(0, 0, 0); this.camera.up.set(0, 1, 0); this.camera.lookAt(f); this.camera.updateMatrixWorld()
    const e = this.camera.matrixWorld.elements
    u.uRight.value.set(e[0]!, e[1]!, e[2]!); u.uU.value.set(e[4]!, e[5]!, e[6]!)
    const tan = Math.tan((this.camera.fov * DEG) / 2)
    u.uTan.value.set(tan * this.camera.aspect, tan)
    u.uTime.value = reduced ? 0 : time
    u.uSunL.value.set(...s.sun.dir)
    if (GIANTS[gr.body]) { this.giant(s.sun); this.gl.render(this.scene, this.camera); this.draw(); return }
    if (!gr.terrain) return
    const w = GROUNDS[gr.body]!, clear = st.clear && (w.air === 'titan')
    u.uAir.value = AIR_ID[clear ? 'pluto' : w.air]
    u.uCam.value.set(gr.x, gr.y, gr.z)
    u.uFog.value = clear ? 0 : w.fog
    this.light(clear ? 'pluto' : w.air)
    this.tiling()
    this.stones()
    for (const m of [this.near, this.far]) { if (m.row > 0) this.bake(m, this.low ? 2 : 4); else if (Math.hypot(gr.x - m.at[0], gr.z - m.at[1]) > m.size * 0.14) { m.want = [gr.x, gr.z]; this.bake(m, 2) } }
    this.liquid.material.uniforms.uLevelY!.value = (gr.spot!.liquid?.level ?? 0) - gr.y
    for (const p of this.plumes) if (p.visible) { const at = p.userData.at as [number, number]; (p.material.uniforms.uAt!.value as THREE.Vector3).set(at[0] - gr.x, gr.terrain.height(at[0], at[1]) - gr.y - 40, at[1] - gr.z) }

    // Sombras de las piedras, solo alrededor de la persona.
    const low = s.sun.alt > 0.4 && u.uBeam.value.y > 0.01 && !this.low && gr.y - gr.floor < 60
    u.uSunMap.value = low ? 1 : 0
    if (low) {
      this.eye.position.set(...s.sun.dir).multiplyScalar(300); this.eye.position.y -= gr.y - gr.floor; this.eye.up.set(0, 0, 1); this.eye.lookAt(0, gr.floor - gr.y, 0); this.eye.updateMatrixWorld()
      u.uSunMat.value.multiplyMatrices(this.eye.projectionMatrix, this.eye.matrixWorldInverse)
      this.gl.setRenderTarget(this.shadow); this.gl.clear(); this.gl.render(this.casters, this.eye); this.gl.setRenderTarget(null)
    }

    // Con el suelo iluminado, las estrellas no se distinguen: así salen en las fotos y así lo contaron los astronautas.
    const opaque = !clear && (w.air === 'venus' || w.air === 'titan'), bright = smooth(Math.log10(Math.max(u.uBeam.value.y * Math.max(s.sun.dir[1], 0.05), 1e-5)), -3, -0.5), thick = w.air === 'earth' || w.air === 'mars'
    const limit = opaque ? -9 : thick ? THREE.MathUtils.lerp(6.6, -4, smooth(s.sun.alt, -14, 2)) : THREE.MathUtils.lerp(7, 3.4, bright), p = this.stars.uniforms, q = this.dots.uniforms, m = p.uM!.value as THREE.Matrix3
    m.set(...s.m[0], ...s.m[1], ...s.m[2]); (q.uM!.value as THREE.Matrix3).identity()
    p.uLimit!.value = limit; p.uPx!.value = this.ratio * clamp(this.h / 760, 0.9, 1.5); p.uTwinkle!.value = !reduced && thick ? 1 : 0
    q.uLimit!.value = opaque ? -99 : limit + 1.2; q.uPx!.value = (p.uPx!.value as number) * 1.5
    const inv = (this.space.uniforms.uGal!.value as THREE.Matrix3)
    inv.copy(m).transpose().premultiply(this.space.userData.gal as THREE.Matrix3)
    this.space.uniforms.uStars!.value = opaque ? 0 : smooth(limit, 3.2, 6.8)
    const pos = this.dotGeo.getAttribute('position') as THREE.BufferAttribute, star = this.dotGeo.getAttribute('aStar') as THREE.BufferAttribute, k = this.h / 2 / tan
    this.place(s.sun, k, !opaque, w.air)
    for (let i = 0; i < 8; i++) {
      const b = s.bodies[i], big = !!b && b.size * k > 1.3
      if (b) { pos.setXYZ(i, ...b.dir); this.place(b, k, big && b.alt > -b.size / DEG - 2 && !opaque, w.air) }
      star.setXY(i, b && !big ? magnitude(b.id, b.size, b.lit, s.au) : 99, 0.7)
    }
    pos.needsUpdate = star.needsUpdate = true
    this.gl.clear()
    this.gl.render(this.sky, this.camera)
    this.gl.render(this.scene, this.camera)
    this.draw()
  }

  private place(b: InSky, k: number, wanted: boolean, air: Air): void {
    let m = this.discs.get(b.id)
    if (!wanted) { if (m) m.visible = false; return }
    if (!m) {
      const v = (): { value: THREE.Vector3 } => ({ value: new THREE.Vector3() }), ring = b.id === 'saturn'
      const mat = new THREE.ShaderMaterial({
        depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, vertexShader: GDISC_VERT,
        fragmentShader: b.id === 'earth' ? DISC_FRAG.replace('uniform sampler2D uMap', 'uniform sampler2D uClouds,uMap').replace('float l=dot(n,uS)', 't=mix(t,vec3(.97),textureLod(uClouds,uv,uLod).r*.95);t+=vec3(.05,.12,.25)*pow(1.-z,2.);float l=dot(n,uS)') : DISC_FRAG,
        uniforms: { uClouds: { value: this.black }, uMap: { value: this.black }, uRing: { value: this.black }, uSlopes: { value: this.black }, uSlope: { value: 0 }, uLod: { value: 0 }, uE1: v(), uE2: v(), uD: v(), uN: v(), uX: v(), uS: v(), uKind: { value: b.id === 'sun' ? 2 : b.id === 'moon' ? 0.8 : 0 }, uSoft: { value: 0.05 }, uTotal: { value: 0 }, uShade: { value: new THREE.Vector4(9, 9, 1e-4, 1e-3) }, uRingR: { value: ring ? new THREE.Vector2(1.1757, 2.4067) : new THREE.Vector2() }, uSpan: { value: 1.3 }, uTanR: { value: 1 } },
      })
      m = new THREE.Mesh(this.quad, mat); m.frustumCulled = false
      this.sky.add(m); this.discs.set(b.id, m)
      const load = (key: string, name: string, ext = 'webp'): void => { void this.map(name, ext).then((t) => { mat.uniforms[key]!.value = t }).catch(() => undefined) }
      if (ring) load('uRing', 'saturn_ring', 'png')
      if (b.id === 'earth') load('uClouds', 'earth_clouds_2k')
      if (b.id === 'moon') { load('uSlopes', 'moon_slopes_2k'); mat.uniforms.uSlope!.value = RELIEF.moon.slope * 1.6 }
      const large = b.id === 'jupiter' || b.id === 'saturn' || b.id === 'earth' || b.id === 'moon'
      if (b.id !== 'sun') load('uMap', b.id === 'venus' ? 'venus_atmosphere_1k' : large ? `${b.id}_4k` : `${b.id}_1k`)
    }
    // Lo cercano tapa a lo lejano; el Sol brilla incluso a través del aire.
    m.visible = true
    const { sun } = gr.sky!, u = m.material.uniforms, d = new THREE.Vector3(...b.dir), e1 = new THREE.Vector3(0, 1, 0).cross(d), r = b.size * k, set = (n: string, v: Vec3): void => { (u[n]!.value as THREE.Vector3).set(...v) }
    if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0)
    e1.normalize()
    const e2 = new THREE.Vector3().crossVectors(d, e1)
    // Un par de píxeles como mínimo, para que Fobos o el Sol en Plutón no desaparezcan.
    const least = b.id === 'sun' ? 2.2 : 1.3, size = Math.max(b.size, least / k)
    m.renderOrder = b.id === 'sun' ? (air === 'none' || air === 'pluto' ? 3 : 10) : b.km > sun.km ? 2.5 : 4 + 1 / (1 + b.km / 1e6)
    u.uTanR!.value = Math.tan(size); u.uSoft!.value = Math.min(0.4, 0.9 / Math.max(r, least)); u.uSpan!.value = b.id === 'saturn' ? 2.5 : 1.3
    set('uE1', e1.toArray()); set('uE2', e2.toArray()); set('uD', b.dir); set('uN', b.north); set('uX', b.prime); set('uS', b.sun)
    const map = u.uMap!.value as THREE.Texture, wide = (map.userData.size as number[] | undefined)?.[0] ?? 1
    u.uLod!.value = Math.max(0, Math.log2(wide / (6.28 * Math.max(r * this.ratio, 1))))
  }

  private giant(sun: InSky): void {
    const g = GIANTS[gr.body]!, d = this.dive.uniforms, a = giantAir(g, gr.h), day = smooth(sun.alt, -9, 14)
    ;(d.uAt!.value as THREE.Vector3).set(gr.x % 230400, gr.h, gr.z % 107520)
    d.uP!.value = a.p; d.uSunR!.value = Math.max(sun.size, 0.0022)
    const lat = useGround.getState().lat * DEG
    ;(d.uPole!.value as THREE.Vector3).set(0, Math.sin(lat), -Math.cos(lat))
    // La exposición sube al hundirse, pero la oscuridad acaba ganando.
    const want = (0.95 + 2 * (1 - Math.exp(-a.p * 0.1))) / Math.max(0.06, day) ** 0.7
    this.exposure = this.exposure === 0 ? want : this.exposure + (want - this.exposure) * 0.05
    d.uExp!.value = this.exposure
  }

  /** Nombres de los astros y puntos cardinales. */
  private draw(): void {
    const c = this.ctx, st = useGround.getState(), s = gr.sky!, taken: [number, number][] = [], lang = document.documentElement.lang === 'en' ? 1 : 0, k = this.over.width / this.w, v = new THREE.Vector3()
    c.setTransform(k, 0, 0, k, 0, 0)
    c.clearRect(0, 0, this.w, this.h)
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'
    const text = (t: string, d: Vec3, dy: number, size: number, color: string, weight = 500): void => {
      v.set(...d).project(this.camera)
      if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.2) return
      const x = ((v.x + 1) / 2) * this.w, y = ((1 - v.y) / 2) * this.h + dy
      if (taken.some((q) => Math.abs(q[0] - x) < 46 && Math.abs(q[1] - y) < 15)) return
      taken.push([x, y])
      c.font = `${weight} ${size}px "Inter Variable", system-ui, sans-serif`; c.strokeStyle = 'rgb(3 7 18 / .6)'; c.lineWidth = 3; c.strokeText(t, x, y); c.fillStyle = color; c.fillText(t, x, y)
    }
    if (!st.names) return
    ;(lang ? ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] : ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']).forEach((t, i) => { const a = i * 45 * DEG; text(t, [Math.sin(a), 0, -Math.cos(a)], 0, i % 2 ? 11 : 15, i % 2 ? '#aebccf' : '#f8fafc', 600) })
    const air = GROUNDS[gr.body]?.air, blind = !st.clear && (air === 'venus' || air === 'titan') || !!GIANTS[gr.body]
    if (blind) return
    const tan = Math.tan((this.camera.fov * DEG) / 2), px = this.h / 2 / tan
    for (const b of [s.sun, ...s.bodies]) {
      // El relieve de cerca puede tapar el astro: entonces no se nombra.
      if (b.alt < -b.size / DEG || this.blocked(b)) continue
      text(findBody(b.id)?.name[lang] ?? b.id, b.dir, Math.min(this.h * 0.3, b.size * px * (b.id === 'saturn' ? 1.2 : 1)) + 15, 12.5, COLOR[b.id] ?? '#dbe4f0', 600)
    }
  }
  private blocked(b: InSky): boolean {
    const t = gr.terrain
    if (!t || b.dir[1] > 0.7) return false
    for (let d = 12; d < 30000; d *= 1.5) if (t.height(gr.x + b.dir[0] * d, gr.z + b.dir[2] * d) - (d * d) / (2 * this.u.uR.value) > gr.y + (b.dir[1] + b.size) * d) return true
    return false
  }
  dispose(): void {
    this.dead = true
    for (const root of [this.scene, this.sky, this.casters]) root.traverse((o) => { const m = o as Partial<THREE.Mesh>; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose() })
    for (const t of [...this.owned, this.black, this.grain, this.near.tex, this.far.tex]) t.dispose()
    this.shadow.depthTexture?.dispose(); this.shadow.dispose()
    this.gl.dispose()
    this.gl.forceContextLoss()
  }
}
