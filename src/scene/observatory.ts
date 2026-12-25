/** Dibujo del observatorio: cielo, astros y aire en WebGL; líneas y nombres en un lienzo 2D encima. */
import * as THREE from 'three'
import { DEG, type Vec3 } from '@/astronomy/constants'
import { equatorialDir } from '@/astronomy/cosmos'
import { altaz, back, dot, faintest, lift, mul, project, radec, refraction, SKY_BODIES, toRadec, unit, type Lens, type Seen, type Sky } from '@/astronomy/skyview'
import RELIEF from '@/data/relief.json'
import type { L } from '@/data/types'
import { bodyThing, dirOf, obs, tangent, TOOLS, useObs, type Band, type SkyThing } from '@/engine/observatory'
import { loadTexture, shared } from '@/engine/textures'
import { AIR_FRAG, BACK_FRAG, DISC_FRAG, DISC_VERT, FULL_VERT, OSTAR_FRAG, OSTAR_VERT } from './shaders/observatory'

const BASE = import.meta.env.BASE_URL
const HIPS = 'https://alasky.cds.unistra.fr/hips-image-services/hips2fits'
/** Borde interior y exterior de los anillos de Saturno en su mapa, en radios medios. */
const RING: [number, number] = [1.1757, 2.4067]
/** Sondeo real que se pide de cada espectro al mirar de cerca y campo mayor en que se usa. */
const SURVEY: Record<Band, { hips: string; credit: string; max: number }> = {
  visible: { hips: 'CDS/P/DSS2/color', credit: 'Digitized Sky Survey, STScI/NASA, CDS', max: 9 },
  infrared: { hips: 'CDS/P/allWISE/color', credit: 'AllWISE, IPAC/NASA, CDS', max: 9 },
  ultraviolet: { hips: 'CDS/P/GALEXGR6_7/color', credit: 'GALEX, STScI/NASA, CDS', max: 9 },
  xray: { hips: 'CDS/P/RASS', credit: 'ROSAT, MPE, CDS', max: 12 },
  radio: { hips: 'CDS/P/NVSS', credit: 'NVSS, NRAO/AUI/NSF, CDS', max: 9 },
}
const COLOR: Record<string, string> = { sun: '#ffdf9e', moon: '#e8edf5', mercury: '#c9c2b8', venus: '#fff1cf', mars: '#ff9d6b', jupiter: '#ffe0b8', saturn: '#f1dba6', uranus: '#aef0ee', neptune: '#8fb4ff' }
const BV: Record<string, number> = { sun: 0.6, moon: 0.6, mercury: 0.9, venus: 0.7, mars: 1.6, jupiter: 0.85, saturn: 1, uranus: 0.3, neptune: 0.1 }
const NAMES = Object.fromEntries(SKY_BODIES.map((id) => [id, bodyThing(id).name])) as Record<string, L>
const MOONS: L[] = [['Ío', 'Io'], ['Europa', 'Europa'], ['Ganimedes', 'Ganymede'], ['Calisto', 'Callisto']]
type P2 = { x: number; y: number }
type Disc = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
const smooth = THREE.MathUtils.smoothstep

export class ObservatoryView {
  private readonly gl: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.Camera()
  private readonly ctx: CanvasRenderingContext2D
  private readonly full = new THREE.BufferGeometry()
  private readonly quad = new THREE.PlaneGeometry(2, 2)
  private readonly black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  private readonly u = { uF: { value: new THREE.Vector3() }, uR: { value: new THREE.Vector3() }, uU: { value: new THREE.Vector3() }, uK: { value: 1 }, uRes: { value: new THREE.Vector2() }, uM: { value: new THREE.Matrix3() }, uHide: { value: 1 } }
  private readonly back: THREE.ShaderMaterial
  private readonly air: THREE.ShaderMaterial
  private readonly stars: THREE.ShaderMaterial
  private readonly dots: THREE.ShaderMaterial
  private readonly dotGeo = new THREE.BufferGeometry()
  private readonly discs = new Map<string, Disc>()
  private readonly maps = new Map<string, Promise<THREE.Texture>>()
  private readonly owned: THREE.Texture[] = []
  private band: Band | null = null
  private photo: { dir: Vec3; fov: number; band: Band } | null = null
  private aimed: { dir: Vec3; fov: number } | null = null
  private calm = 0
  private wait: AbortController | null = null
  private failed = 0
  private dead = false
  private w = 1
  private h = 1
  private ratio = 1

  constructor(canvas: HTMLCanvasElement, private readonly over: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
    // Los colores de los sombreadores ya son los de la pantalla.
    this.gl.outputColorSpace = THREE.LinearSRGBColorSpace
    this.ctx = over.getContext('2d')!
    this.black.needsUpdate = true
    this.full.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
    const flat = { depthTest: false, depthWrite: false } as const
    // De J2000 a galácticas: imagen de cada eje.
    const gx = equatorialDir(0, 0), gy = equatorialDir(90, 0), gz = equatorialDir(0, 90)
    const gal = new THREE.Matrix3().set(gx[0], gy[0], gz[0], gx[1], gy[1], gz[1], gx[2], gy[2], gz[2])
    this.back = new THREE.ShaderMaterial({ ...flat, vertexShader: FULL_VERT, fragmentShader: BACK_FRAG, uniforms: { ...this.u, uMap: { value: this.black }, uPhoto: { value: this.black }, uGal: { value: gal }, uBand: { value: 0 }, uGain: { value: 1 }, uHas: { value: 0 }, uHalf: { value: 1 }, uPc: { value: new THREE.Vector3(1, 0, 0) }, uPr: { value: new THREE.Vector3() }, uPu: { value: new THREE.Vector3() } } })
    this.add(new THREE.Mesh(this.full, this.back), 0)
    const add = { ...flat, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation } as const
    const point = (sparkle: number) => ({ uLimit: { value: 6 }, uPx: { value: 1 }, uFade: { value: 1 }, uTime: { value: 0 }, uSparkle: { value: sparkle } })
    this.stars = new THREE.ShaderMaterial({ ...add, vertexShader: OSTAR_VERT, fragmentShader: OSTAR_FRAG, uniforms: { ...this.u, ...point(1) } })
    this.dots = new THREE.ShaderMaterial({ ...add, vertexShader: OSTAR_VERT, fragmentShader: OSTAR_FRAG, uniforms: { ...this.u, ...point(0) } })
    const cat = shared.stars
    if (cat) {
      const n = cat.getUint32(0, true), pos = new Float32Array(n * 3), star = new Float32Array(n * 2)
      for (let i = 0; i < n; i++) {
        const o = 8 + i * 8
        pos.set(radec((cat.getUint16(o, true) / 65535) * 360, (cat.getInt16(o + 2, true) / 32767) * 90), i * 3)
        star.set([cat.getUint8(o + 6) / 11 - 2, (cat.getUint8(o + 7) - 40) / 80], i * 2)
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      g.setAttribute('aStar', new THREE.BufferAttribute(star, 2))
      this.add(new THREE.Points(g, this.stars), 1)
    }
    this.dotGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(13 * 3), 3))
    this.dotGeo.setAttribute('aStar', new THREE.BufferAttribute(new Float32Array(13 * 2), 2))
    this.add(new THREE.Points(this.dotGeo, this.dots), 2)
    // Aire: suma su luz y tapa en parte lo que hay detrás.
    this.air = new THREE.ShaderMaterial({ ...flat, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, vertexShader: FULL_VERT, fragmentShader: AIR_FRAG, uniforms: { ...this.u, uSun: { value: new THREE.Vector3() }, uMoon: { value: new THREE.Vector3() }, uMoonLit: { value: 0 }, uTown: { value: 0 }, uDark: { value: 0 }, uGround: { value: 1 }, uAir: { value: 1 } } })
    this.add(new THREE.Mesh(this.full, this.air), 9)
  }
  private add<T extends THREE.Object3D>(o: T, order: number): T { o.frustumCulled = false; o.renderOrder = order; this.scene.add(o); return o }

  resize(w: number, h: number, ratio: number): void {
    this.w = w; this.h = h; this.ratio = ratio
    this.gl.setPixelRatio(ratio)
    this.gl.setSize(w, h, false)
    this.over.width = Math.round(w * ratio)
    this.over.height = Math.round(h * ratio)
  }
  private map(name: string, ext = 'webp'): Promise<THREE.Texture> {
    let m = this.maps.get(name)
    // Sin conversión de color: se trabaja en los valores de la pantalla.
    if (!m) this.maps.set(name, (m = loadTexture(`${BASE}textures/${name}.${ext}`, true).then((t) => { if (this.dead) t.dispose(); else this.owned.push(t); return t })))
    return m
  }
  private disc(id: string): Disc {
    let m = this.discs.get(id)
    if (!m) {
      const mat = new THREE.ShaderMaterial({
        depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, vertexShader: DISC_VERT, fragmentShader: DISC_FRAG,
        uniforms: { uRes: this.u.uRes, uBox: { value: new THREE.Vector4() }, uAng: { value: 0 }, uSpan: { value: 1.45 }, uMap: { value: this.black }, uRing: { value: this.black }, uSlopes: { value: this.black }, uSlope: { value: 0 }, uLod: { value: 0 }, uE1: { value: new THREE.Vector3() }, uE2: { value: new THREE.Vector3() }, uD: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector3() }, uX: { value: new THREE.Vector3() }, uS: { value: new THREE.Vector3() }, uKind: { value: id === 'sun' ? 2 : id === 'moon' ? 1 : 0 }, uSoft: { value: 0.02 }, uTotal: { value: 0 }, uShade: { value: new THREE.Vector4(9, 9, 1, 1) }, uRingR: { value: id === 'saturn' ? new THREE.Vector2(...RING) : new THREE.Vector2() } },
      })
      m = this.add(new THREE.Mesh(this.quad, mat), id === 'sun' ? 3 : id === 'moon' ? 5 : 4)
      this.discs.set(id, m)
      // La textura compartida ya no conserva sus píxeles: aquí se carga otra vez.
      if (id === 'saturn') void this.map('saturn_ring', 'png').then((t) => { mat.uniforms.uRing!.value = t }).catch(() => undefined)
      if (id === 'moon') void this.map('moon_slopes_2k').then((t) => { mat.uniforms.uSlopes!.value = t; mat.uniforms.uSlope!.value = RELIEF.moon.slope * 1.6 }).catch(() => undefined)
      if (id !== 'sun') void this.map(id === 'venus' ? 'venus_atmosphere_1k' : `${id}_${id === 'moon' ? '4k' : id === 'mercury' ? '1k' : '2k'}`).then((t) => { mat.uniforms.uMap!.value = t }).catch(() => undefined)
    }
    return m
  }

  frame(time: number, reduced: boolean): void {
    const s = obs.sky, st = useObs.getState(), l = obs.lens
    if (!s) return
    const { u } = this, visible = st.band === 'visible', px = this.ratio
    u.uF.value.set(...l.f); u.uR.value.set(...l.r); u.uU.value.set(...l.u)
    u.uK.value = l.k * px; u.uRes.value.set(this.w * px, this.h * px)
    u.uM.value.set(...s.m[0], ...s.m[1], ...s.m[2]); u.uHide.value = st.ground ? 1 : 0
    const sun = s.bodies[0]!, moon = s.bodies[1]!, base = visible ? faintest(st.bortle, sun.alt, moon.alt, moon.lit, s.eclipse) : 5
    const limit = base + TOOLS[st.tool].gain
    if (this.band !== st.band) {
      const want = (this.band = st.band)
      void this.map(visible ? 'milky_way_4k' : `sky_${want}`).then((t) => { if (this.band !== want) return; this.back.uniforms.uMap!.value = t; this.back.uniforms.uBand!.value = want === 'visible' ? 0 : 1 }).catch(() => undefined)
    }
    this.photos(s, st.photos, st.band, sun.alt)
    const b = this.back.uniforms, has = b.uHas!.value as number
    // La Vía Láctea solo se ve si el cielo es bastante oscuro.
    b.uGain!.value = visible ? smooth(base, 4.3, 7.4) * (st.tool === 'eye' ? 1.15 : 0.7) : 1
    const p = this.stars.uniforms, q = this.dots.uniforms
    p.uLimit!.value = limit; p.uPx!.value = px; p.uTime!.value = time; p.uSparkle!.value = reduced ? 0 : 1; p.uFade!.value = visible ? 1 - has : 0
    q.uLimit!.value = limit; q.uPx!.value = px * 1.15

    const pos = this.dotGeo.getAttribute('position') as THREE.BufferAttribute, star = this.dotGeo.getAttribute('aStar') as THREE.BufferAttribute
    s.bodies.forEach((x, i) => {
      const big = x.size * l.k > 1.6 || i < 2
      pos.setXYZ(i, ...x.dir)
      star.setXY(i, big ? 99 : x.mag, BV[x.id]!)
      this.place(x, s, l, big && !(st.ground && x.alt < -1.5))
    })
    // Las lunas de Galileo, cuando Júpiter ya se ve como un disco.
    const jup = s.bodies.find((x) => x.id === 'jupiter')!, show = jup.size * l.k > 1.2
    s.moons.forEach((d, i) => { pos.setXYZ(9 + i, ...d); star.setXY(9 + i, show && Math.acos(Math.min(1, dot(d, jup.dir))) > jup.size ? [5, 5.3, 4.6, 5.7][i]! : 99, 0.9) })
    pos.needsUpdate = true
    star.needsUpdate = true

    const a = this.air.uniforms
    ;(a.uSun!.value as THREE.Vector3).set(...altaz(sun.az, sun.alt))
    ;(a.uMoon!.value as THREE.Vector3).set(...altaz(moon.az, moon.alt))
    a.uMoonLit!.value = moon.lit; a.uTown!.value = (st.bortle - 1) / 8; a.uGround!.value = st.ground ? 1 : 0; a.uAir!.value = visible ? 1 : 0
    a.uDark!.value = smooth(s.eclipse, 0.9, 1) ** 3
    this.gl.render(this.scene, this.camera)
    this.draw(s, l, limit)
  }

  /** Coloca y orienta el disco de un astro. */
  private place(b: Seen, s: Sky, l: Lens, wanted: boolean): void {
    if (!wanted && !this.discs.has(b.id)) return
    const m = this.disc(b.id), h = lift(mul(s.m, b.dir)), at = project(l, h), u = m.material.uniforms, px = this.ratio
    m.visible = wanted && at !== null
    if (!at || !m.visible) return
    // La proyección agranda un poco lo que está lejos del centro.
    const t = tangent(l, h), scale = 1 + ((at.x - this.w / 2) ** 2 + (at.y - this.h / 2) ** 2) / (4 * l.k * l.k), r = Math.max(b.size * l.k * scale, b.id === 'sun' || b.id === 'moon' ? 3 : 0) * px
    const e1 = unit(back(s.m, t.e1)), e2 = unit(back(s.m, t.e2)), set = (k: string, v: Vec3): void => { (u[k]!.value as THREE.Vector3).set(...v) }
    ;(u.uBox!.value as THREE.Vector4).set((at.x - this.w / 2) * px, (this.h / 2 - at.y) * px, r, 0)
    u.uAng!.value = t.angle
    const map = u.uMap!.value as THREE.Texture, wide = (map.userData.size as number[] | undefined)?.[0] ?? 1
    u.uLod!.value = Math.max(0, Math.log2(wide / (6.28 * Math.max(r, 1))))
    u.uSoft!.value = Math.min(0.4, 0.8 / Math.max(r, 1))
    u.uSpan!.value = b.id === 'saturn' ? 2.5 : b.id === 'sun' && s.eclipse > 0.98 ? 4.7 : 1.45
    set('uE1', e1); set('uE2', e2); set('uD', b.dir); set('uN', b.north); set('uX', b.prime); set('uS', b.sun)
    if (b.id === 'sun') u.uTotal!.value = smooth(s.eclipse, 0.997, 1)
    else if (b.id === 'moon') { const d = s.shadow.dir; (u.uShade!.value as THREE.Vector4).set(dot(d, e1) / b.size, dot(d, e2) / b.size, dot(d, b.dir) > 0 ? s.shadow.umbra / b.size : 1e-4, s.shadow.penumbra / b.size) }
  }

  /** Pide la foto real del campo cuando la mirada se queda quieta. */
  private photos(s: Sky, on: boolean, band: Band, sunAlt: number): void {
    const u = this.back.uniforms, narrow = obs.look.fov, fov = (narrow * Math.max(this.w, this.h)) / Math.min(this.w, this.h)
    const want = on && narrow <= SURVEY[band].max && (band !== 'visible' || sunAlt < -6), cur = this.photo?.band === band ? this.photo : null
    const dir = back(s.m, unit(altaz(obs.look.az, obs.look.alt - refraction(obs.look.alt)))), angle = (a: Vec3): number => Math.acos(Math.min(1, dot(dir, a))) / DEG
    const off = cur ? angle(cur.dir) : 99, near = cur !== null && fov * 0.5 + off < cur.fov * 0.56
    u.uHas!.value += ((want && near ? 1 : 0) - u.uHas!.value) * 0.12
    if (u.uHas!.value < 0.004) u.uHas!.value = 0
    const credit = u.uHas!.value > 0.3 ? SURVEY[band].credit : ''
    if (useObs.getState().credit !== credit) useObs.setState({ credit })
    if (!want || this.wait || performance.now() < this.failed || (cur && fov * 0.5 + off < cur.fov * 0.5 && cur.fov < fov * 3.2)) { this.aimed = null; return }
    if (!this.aimed || angle(this.aimed.dir) > fov * 0.03 || Math.abs(this.aimed.fov / fov - 1) > 0.03) { this.aimed = { dir, fov }; this.calm = performance.now(); return }
    if (performance.now() - this.calm < 450) return
    const { ra, dec } = toRadec(dir), side = Math.min(60, fov * 1.5), n = this.w > 900 ? 1200 : 800, wait = (this.wait = new AbortController())
    fetch(`${HIPS}?hips=${encodeURIComponent(SURVEY[band].hips)}&width=${n}&height=${n}&projection=STG&coordsys=icrs&ra=${ra.toFixed(5)}&dec=${dec.toFixed(5)}&fov=${side.toFixed(4)}&format=jpg`, { signal: wait.signal })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob() })
      .then((x) => createImageBitmap(x, { imageOrientation: 'flipY', colorSpaceConversion: 'none' }))
      .then((bmp) => {
        if (this.dead) { bmp.close(); return }
        const t = new THREE.Texture(bmp as unknown as HTMLImageElement), old = u.uPhoto!.value as THREE.Texture, a = ra * DEG, d = dec * DEG, c = radec(ra, dec)
        t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true
        t.onUpdate = () => { bmp.close(); t.onUpdate = null }
        u.uPhoto!.value = t
        if (old !== this.black) old.dispose()
        // El norte arriba y el este a la izquierda, como se ve el cielo.
        ;(u.uPc!.value as THREE.Vector3).set(...c)
        ;(u.uPr!.value as THREE.Vector3).set(Math.sin(a), -Math.cos(a), 0)
        ;(u.uPu!.value as THREE.Vector3).set(-Math.sin(d) * Math.cos(a), -Math.sin(d) * Math.sin(a), Math.cos(d))
        // Los grados de cada píxel se miden en el centro de la foto.
        u.uHalf!.value = (side / 2) * DEG
        this.photo = { dir: c, fov: side, band }
        u.uHas!.value = Math.min(u.uHas!.value as number, 0.05)
      })
      .catch(() => { if (!wait.signal.aborted) this.failed = performance.now() + 20000 })
      .finally(() => { this.wait = null })
  }

  private draw(s: Sky, l: Lens, limit: number): void {
    const c = this.ctx, st = useObs.getState(), fov = obs.look.fov, lang = document.documentElement.lang === 'en' ? 1 : 0, bright = s.bodies[0]!.alt > -4 && st.band === 'visible'
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0)
    c.clearRect(0, 0, this.w, this.h)
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'
    const see = (d: Vec3): P2 | null => { const h = lift(mul(s.m, d)); return st.ground && h[2] < 0 ? null : project(l, h) }
    const inside = (p: P2 | null, m = 40): p is P2 => p !== null && p.x > -m && p.y > -m && p.x < this.w + m && p.y < this.h + m
    const taken: [number, number, number, number][] = []
    const text = (t: string, x: number, y: number, size: number, color: string, weight = 400, force = false): void => {
      c.font = `${weight} ${size}px "Inter Variable", system-ui, sans-serif`
      const w = c.measureText(t).width / 2 + 3, z = size * 0.65
      if (!force && taken.some((b) => b[0] < x + w && b[2] > x - w && b[1] < y + z && b[3] > y - z)) return
      taken.push([x - w, y - z, x + w, y + z])
      c.strokeStyle = 'rgb(3 7 18 / .75)'; c.lineWidth = 3
      c.strokeText(t, x, y)
      c.fillStyle = color
      c.fillText(t, x, y)
    }
    const path = (pts: Vec3[], local = false): void => {
      let pen = false
      c.beginPath()
      for (const d of pts) {
        const p = local ? (st.ground && d[2] < -0.001 ? null : project(l, d)) : see(d)
        if (!p || Math.abs(p.x) > 9000 || Math.abs(p.y) > 9000) { pen = false; continue }
        if (pen) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y)
        pen = true
      }
      c.stroke()
    }
    if (st.grid !== 'none') {
      const eq = st.grid === 'equator', step = fov > 60 ? 15 : fov > 20 ? 10 : fov > 6 ? 2 : fov > 1.5 ? 0.5 : fov > 0.3 ? 0.1 : 0.02, at = eq ? radec : altaz, mid = eq ? toRadec(back(s.m, l.f)) : { ra: obs.look.az, dec: obs.look.alt }
      const span = Math.min(90, fov * 1.4), cosd = Math.max(0.05, Math.cos(Math.min(89, Math.abs(mid.dec)) * DEG)), wide = Math.min(180, span / cosd), sa = step * (cosd < 0.4 ? 3 : 1), fine = Math.max(step / 8, span / 60)
      c.strokeStyle = eq ? 'rgb(167 139 250 / .36)' : 'rgb(34 211 238 / .28)'; c.lineWidth = 1
      for (let a = Math.ceil((mid.ra - wide) / sa) * sa; a <= mid.ra + wide; a += sa) { const pts: Vec3[] = []; for (let b = Math.max(-90, mid.dec - span); b <= Math.min(90, mid.dec + span); b += fine) pts.push(at(a, b)); path(pts, !eq) }
      const rows: number[] = []
      for (let b = Math.ceil((mid.dec - span) / step) * step; b <= mid.dec + span; b += step) if (Math.abs(b) < 89.9) rows.push(b)
      for (const b of rows) { const pts: Vec3[] = []; for (let a = mid.ra - wide; a <= mid.ra + wide; a += fine / cosd) pts.push(at(a, b)); path(pts, !eq) }
      for (const b of rows) { const q = at(mid.ra, b), p = eq ? see(q) : st.ground && b < 0 ? null : project(l, q); if (inside(p, 0)) text(`${+b.toFixed(2)}°`, p.x + 18, p.y - 8, 10, eq ? '#c4b5fd' : '#67e8f9') }
    }
    const figures = obs.data?.figures ?? []
    if (st.lines && fov > 3) {
      const own = st.picked?.kind === 'con' ? st.picked.id : ''
      for (const f of figures) {
        if (dot(mul(s.m, f.dir), l.f) < -0.45) continue
        c.strokeStyle = f.id === own ? 'rgb(34 211 238 / .95)' : bright ? 'rgb(255 255 255 / .3)' : 'rgb(120 160 220 / .42)'
        c.lineWidth = f.id === own ? 2 : 1.1
        for (const line of f.lines) path(line)
      }
    }
    // Primero lo que importa más: los nombres que no caben se omiten.
    if (st.ground && fov > 4) (lang ? ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] : ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']).forEach((t, i) => { const p = project(l, altaz(i * 45, -0.9 - fov * 0.012)); if (inside(p, 0)) text(t, p.x, p.y, i % 2 ? 12 : 17, i % 2 ? '#94a3b8' : '#f8fafc', 600, true) })
    for (const b of s.bodies) {
      const p = see(b.dir)
      if (inside(p) && (b.mag < limit || st.band !== 'visible') && (st.names || st.picked?.id === b.id)) text(NAMES[b.id]![lang], p.x, p.y + Math.min(this.h * 0.4, b.size * l.k * (b.id === 'saturn' ? 1.4 : 1)) + 15, 13, COLOR[b.id]!, 600)
    }
    if (st.names) {
      const j = s.bodies.find((b) => b.id === 'jupiter')!
      if (j.size * l.k > 6) s.moons.forEach((d, i) => { const p = see(d); if (inside(p) && Math.acos(Math.min(1, dot(d, j.dir))) > j.size) text(MOONS[i]![lang], p.x, p.y + 13, 11, '#e2e8f0') })
      if (st.lines && fov > 14) for (const f of figures) { const p = see(f.dir); if (inside(p)) text(f.name[lang].toUpperCase(), p.x, p.y, fov > 90 ? 9.5 : 11, bright ? 'rgb(255 255 255 / .75)' : 'rgb(150 185 235 / .8)', 500) }
      const cut = Math.min(limit, fov > 110 ? 1.2 : fov > 60 ? 1.9 : fov > 30 ? 2.8 : fov > 14 ? 3.8 : 6)
      if (st.band === 'visible') for (const t of obs.data?.stars ?? []) { if (t.mag > cut) break; const p = see(t.dir); if (inside(p)) text(t.name[lang], p.x, p.y + 13, 11, '#cbd5e1') }
      if (fov < 45) for (const t of obs.data?.deep ?? []) {
        const p = t.mag > limit + 1.5 || (fov > 20 && t.mag > 6.5) ? null : see(t.dir), r = Math.max(5, (t.size / 120) * DEG * l.k)
        if (!inside(p)) continue
        if (r < 260) { c.strokeStyle = 'rgb(110 231 160 / .55)'; c.lineWidth = 1; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.stroke() }
        text(fov < 14 ? t.name[lang] : t.id, p.x, p.y + Math.min(r, 200) + 10, 11, '#9ff0c0')
      }
    }
    this.mark(s, l, st.picked, see, inside, (t, x, y) => text(t[lang], x, y, 13, '#67e8f9', 600, true))
  }
  private mark(s: Sky, l: Lens, t: SkyThing | null, see: (d: Vec3) => P2 | null, inside: (p: P2 | null) => p is P2, text: (t: L, x: number, y: number) => void): void {
    const d = t && dirOf(t), p = d ? see(d) : null, c = this.ctx
    if (!t || !inside(p)) return
    const b = t.kind === 'body' ? s.bodies.find((x) => x.id === t.id) : null, r = Math.max(13, b ? b.size * l.k + 9 : 0)
    // Un disco grande que ya se sigue no necesita marca.
    if (r < (useObs.getState().follow ? 40 : Math.max(this.w, this.h) * 0.4)) {
      c.strokeStyle = '#22d3ee'; c.lineWidth = 1.6
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(p.x, p.y, r, i * 1.5708 + 0.45, i * 1.5708 + 1.12); c.stroke() }
    }
    if (t.id === 'radiant') text(t.name, p.x, p.y + 26)
  }
  dispose(): void {
    this.dead = true
    this.wait?.abort()
    const photo = this.back.uniforms.uPhoto!.value as THREE.Texture
    if (photo !== this.black) photo.dispose()
    this.scene.traverse((o) => { const m = o as Partial<THREE.Mesh>; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose() })
    for (const t of this.owned) t.dispose()
    this.black.dispose()
    this.gl.dispose()
    this.gl.forceContextLoss()
  }
}
