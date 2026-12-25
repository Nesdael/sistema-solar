/** Dibujo del comparador: cada cosa en su rectángulo, y encima nombres, regla y recorrido. */
import * as THREE from 'three'
import { AU_KM } from '@/astronomy/constants'
import { PC_KM } from '@/astronomy/cosmos'
import { speedOf } from '@/data/speeds'
import type { Thing } from '@/data/versus'
import { loadTexture } from '@/engine/textures'
import { between, chosen, fillPair, flightSeconds, focusOn, frameOf, place, reach, useVersus, type Cam, type Placed } from '@/engine/versus'
import { useApp } from '@/store/useApp'
import { anyTime, km as kmText, num } from '@/ui/format'
import { VS_FRAG, VS_SKY, VS_VERT } from './shaders/versus'

type Lang = 'es' | 'en'
/** Longitudes de cualquier tamaño, con la unidad que mejor se entiende. */
export function long(km: number, lang: Lang): string {
  const es = lang === 'es', ly = km / (PC_KM / 3.26156), t = (v: number): string => num(+v.toPrecision(3), lang)
  if (km < 0.001) return `${t(km * 1e5)} cm`
  if (km < 2.9e8) return kmText(+km.toPrecision(3), lang)
  if (ly < 0.05) return `${t(km / AU_KM)} ${es ? 'UA' : 'AU'}`
  return ly < 1e6 ? `${t(ly)} ${es ? 'años luz' : 'light-years'}` : `${t(ly / 1e6)} ${es ? 'millones de años luz' : 'million light-years'}`
}
/** Radio en píxeles a partir del cual el borde ya se ve recto: así no se pierde precisión. */
const HUGE = 4e5
/** Lado que hay que cubrir alrededor de cada figura, en radios. */
const AROUND = (t: Thing): number => (t.shape === 'star' ? 1.95 : t.shape === 'hole' ? 2.15 : t.id === 'saturn' ? 2.36 : t.shape === 'rock' ? Math.max(1.4, (t.axes?.[0] ?? 1) * 1.4) : t.shape === 'person' ? 1.35 : 1.06)
const ease = (f: number): number => f * f * f * (f * (f * 6 - 15) + 10)
interface Item { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; at: number; x: number }

export class VersusView {
  private readonly gl: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.Camera()
  private readonly plane = new THREE.PlaneGeometry(2, 2)
  private readonly items = new Map<string, Item>()
  private readonly maps = new Map<string, THREE.Texture>()
  private readonly blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1)
  private readonly fill: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private readonly sky: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private readonly over: HTMLCanvasElement
  private w = 1
  private h = 1
  private ratio = 1
  private gone = false
  private list: Placed[] = []
  private key = ''
  private cam: Cam = { km: 0, x: 0, y: 0 }
  private from: Cam | null = null
  private started = 0
  private aim = ''
  private last = 0
  private dwell = 0
  private level = 0
  private walk = 0
  /** Hueco libre de paneles, en píxeles. */
  rect = { x: 0, y: 0, w: 1, h: 1 }

  constructor(canvas: HTMLCanvasElement, over: HTMLCanvasElement) {
    this.over = over
    this.gl = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
    this.gl.outputColorSpace = THREE.LinearSRGBColorSpace
    this.blank.needsUpdate = true
    this.sky = new THREE.Mesh(this.plane, new THREE.ShaderMaterial({ vertexShader: VS_VERT, fragmentShader: VS_SKY, depthTest: false, depthWrite: false, uniforms: { uN: { value: new THREE.Vector4(-1, -1, 1, 1) }, uP: { value: new THREE.Vector4() }, uShift: { value: new THREE.Vector2() } } }))
    this.fill = this.make('fill', 0)
    this.sky.frustumCulled = this.fill.frustumCulled = false
    this.sky.renderOrder = -1; this.fill.renderOrder = 1e4
    this.scene.add(this.sky, this.fill)
  }
  private make(frag: keyof typeof VS_FRAG, seed: number): Item['mesh'] {
    const v = (value: unknown): { value: unknown } => ({ value })
    const m = new THREE.Mesh(this.plane, new THREE.ShaderMaterial({
      vertexShader: VS_VERT, fragmentShader: VS_FRAG[frag], depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
      uniforms: { uN: v(new THREE.Vector4()), uP: v(new THREE.Vector4()), uPx: v(0.01), uTime: v(0), uSeed: v(seed), uShow: v(1), uA: v(new THREE.Color('#fff')), uB: v(new THREE.Color('#fff')), uAxes: v(new THREE.Vector2(1, 1)), uTilt: v(new THREE.Vector3(0.12, 0.1, 0)), uTex: v(this.blank), uRing: v(this.blank), uReady: v(0), uFill: v(new THREE.Vector4()) },
    }))
    m.frustumCulled = false
    return m
  }
  private map(name: string, ext = 'webp'): Promise<THREE.Texture> {
    const old = this.maps.get(name)
    return old ? Promise.resolve(old) : loadTexture(`${import.meta.env.BASE_URL}textures/${name}.${ext}`).then((t) => { if (this.gone) t.dispose(); else this.maps.set(name, t); return t })
  }
  private add(t: Thing): Item {
    let seed = 0
    for (const c of t.id) seed = (seed * 31 + c.charCodeAt(0)) % 997
    const mesh = this.make(t.shape, t.shape === 'star' ? Math.max(3, Math.min(17, 13 * (t.radius / 695700) ** -0.24)) : (seed % 97) * 0.37), u = mesh.material.uniforms
    // Los colores se guardan tal cual y cada sombreador los pasa a lineales, salvo las estrellas, que ya brillan por sí mismas.
    const tone = (hex: string, into: THREE.Color): void => { into.setHex(parseInt(hex.slice(1), 16), THREE.LinearSRGBColorSpace) }
    tone(t.color, u.uA!.value as THREE.Color); tone(t.second ?? t.color, u.uB!.value as THREE.Color)
    if (t.shape === 'star') { const c = u.uA!.value as THREE.Color; const e = t.id === 'sun' ? 2.6 : 4.2; c.setRGB(c.r ** e, c.g ** e, c.b ** e) } else if (!t.second) (u.uB!.value as THREE.Color).multiplyScalar(0.72)
    if (t.axes) (u.uAxes!.value as THREE.Vector2).set(...t.axes)
    if (t.shape === 'map') {
      void this.map(t.id === 'venus' ? 'venus_atmosphere_1k' : `${t.id}_1k`).then((x) => { u.uTex!.value = x; u.uReady!.value = 1; return this.map(t.id === 'venus' ? 'venus_atmosphere_2k' : `${t.id}_2k`) }).then((x) => { u.uTex!.value = x }).catch(() => undefined)
      if (t.id === 'saturn') void this.map('saturn_ring', 'png').then((x) => { x.wrapS = THREE.ClampToEdgeWrapping; u.uRing!.value = x; (u.uFill!.value as THREE.Vector4).w = 1; (u.uTilt!.value as THREE.Vector3).set(0.22, 0.38, 0) }).catch(() => undefined)
    }
    this.scene.add(mesh)
    const item = { mesh, at: this.last, x: 0 }
    this.items.set(t.id, item)
    return item
  }
  resize(w: number, h: number, dpr: number): void {
    this.w = w; this.h = h; this.ratio = Math.min(2, devicePixelRatio)
    this.gl.setPixelRatio(dpr); this.gl.setSize(w, h, false)
    this.over.width = w * this.ratio; this.over.height = h * this.ratio
  }
  /** Coloca el rectángulo de una figura; falso si queda fuera. */
  private box(mesh: Item['mesh'], sx: number, sy: number, r: number, around: number): boolean {
    let R = r, cx = sx, cy = sy
    if (R > HUGE) {
      // Demasiado grande para la precisión de la tarjeta: se cambia por otra algo menor con el borde en el mismo sitio.
      const mx = this.rect.x + this.rect.w / 2, my = this.rect.y + this.rect.h / 2, dx = mx - sx, dy = my - sy, d = Math.hypot(dx, dy) || 1, off = d - R
      R = HUGE; cx = mx - (dx / d) * (R + off); cy = my - (dy / d) * (R + off)
    }
    const a = R * around, x0 = Math.max(0, cx - a), x1 = Math.min(this.w, cx + a), y0 = Math.max(0, cy - a), y1 = Math.min(this.h, cy + a)
    if (x1 <= x0 || y1 <= y0 || r < 0.35) return false
    const u = mesh.material.uniforms
    ;(u.uN!.value as THREE.Vector4).set((x0 / this.w) * 2 - 1, 1 - (y1 / this.h) * 2, (x1 / this.w) * 2 - 1, 1 - (y0 / this.h) * 2)
    ;(u.uP!.value as THREE.Vector4).set((x0 - cx) / R, (cy - y1) / R, (x1 - cx) / R, (cy - y0) / R)
    u.uPx!.value = 1 / (R * this.gl.getPixelRatio())
    return true
  }
  private sx(x: number): number { return this.rect.x + this.rect.w / 2 + (x - this.cam.x) / this.cam.km }
  private sy(): number { return this.rect.y + this.rect.h / 2 + this.cam.y / this.cam.km }
  /** Arrastrar y acercar a mano. */
  pan(dx: number, dy: number): void { this.from = null; this.cam.x -= dx * this.cam.km; this.cam.y += dy * this.cam.km }
  zoom(f: number, px: number, py: number): void {
    const a = this.list[0], b = this.list.at(-1)
    if (!a || !b) return
    this.from = null
    const k = Math.max(a.t.radius / (this.h * 6), Math.min((b.x + b.t.radius) / (this.w * 0.12), this.cam.km * f)), ox = px - this.rect.x - this.rect.w / 2, oy = py - this.rect.y - this.rect.h / 2
    this.cam.x += ox * (this.cam.km - k); this.cam.y -= oy * (this.cam.km - k); this.cam.km = k
  }
  at(px: number, py: number): string | null {
    let best: string | null = null, near = Infinity
    for (const q of this.list) { const d = Math.hypot(px - this.sx(q.x), py - this.sy()), r = Math.max(16, (q.t.radius / this.cam.km) * 1.04); if (d < r && r < near) { near = r; best = q.t.id } }
    return best
  }

  frame(time: number, reduced: boolean): void {
    const dt = Math.min(0.1, time - this.last), s = useVersus.getState(), key = s.ids.join()
    this.last = time
    if (key !== this.key) {
      const old = this.list.find((q) => q.t.id === s.focus) ?? this.list[0]
      this.key = key; this.list = place(chosen(s.ids))
      const now = this.list.find((q) => q.t.id === old?.t.id)
      if (old && now) this.cam.x += now.x - old.x
      for (const [id, it] of this.items) if (!s.ids.includes(id)) { this.scene.remove(it.mesh); it.mesh.material.dispose(); this.items.delete(id) }
      this.list.forEach((q, i) => { const it = this.items.get(q.t.id) ?? this.add(q.t); it.x = q.x; it.mesh.renderOrder = this.list.length - i })
      this.aim = ''
    }
    // Vuelo hasta lo elegido, o hasta verlo todo.
    const aim = `${key}|${s.focus}|${this.rect.w}|${this.rect.h}`, goal = frameOf(this.list, s.focus, this.rect.w, this.rect.h)
    if (aim !== this.aim) { const size = this.aim !== '' && this.aim.split('|').slice(0, 2).join() === aim.split('|').slice(0, 2).join(); this.aim = aim; this.started = time; this.from = this.cam.km === 0 || size || reduced ? null : { ...this.cam }; if (!this.from) this.cam = goal }
    if (this.from) { const f = Math.min(1, (time - this.started) / flightSeconds(this.from, goal)); this.cam = f >= 1 ? goal : between(this.from, goal, ease(f)); if (f >= 1) this.from = null }
    const pair = s.mode === 'fill' ? fillPair(s.ids, s.focus) : null, settled = !this.from
    this.level += ((pair && settled ? 1 : 0) - this.level) * (reduced ? 1 : pair ? 1 - Math.exp(-dt * 0.75) : 1)
    this.walk = s.mode === 'cross' && settled ? this.walk + dt / 7 : 0
    // El paseo de menor a mayor se para un momento en cada cosa.
    this.dwell = settled ? this.dwell + dt : 0
    if (s.mode === 'tour' && this.dwell > 2.4) { this.dwell = 0; this.next() }

    const sky = this.sky.material.uniforms, asp = this.w / this.h
    ;(sky.uP!.value as THREE.Vector4).set(-asp, -1, asp, 1)
    ;(sky.uShift!.value as THREE.Vector2).set(reduced ? 0 : Math.log(this.cam.km) * 0.12, 0)
    const y = this.sy()
    this.fill.visible = false
    for (const q of this.list) {
      const it = this.items.get(q.t.id)!, u = it.mesh.material.uniforms, grow = reduced ? 1 : ease(Math.min(1, (time - it.at) / 0.9)), r = (q.t.radius / this.cam.km) * grow, x = this.sx(q.x)
      it.mesh.visible = this.box(it.mesh, x, y, r, AROUND(q.t))
      u.uTime!.value = reduced ? 0 : time % 5000
      if (!reduced) (u.uTilt!.value as THREE.Vector3).z = (q.t.shape === 'star' ? 0.03 : 0.1) * time + 1
      if (pair && pair.big.id === q.t.id && this.level > 0.002) {
        const f = this.fill.material.uniforms
        ;(f.uA!.value as THREE.Color).setHex(parseInt(pair.small.color.slice(1), 16), THREE.LinearSRGBColorSpace); (f.uB!.value as THREE.Color).setHex(parseInt(q.t.color.slice(1), 16), THREE.LinearSRGBColorSpace)
        ;(f.uFill!.value as THREE.Vector4).set(pair.small.radius / pair.big.radius, -1.02 + 2.06 * Math.min(1, this.level * 1.03), 0, 0)
        this.fill.visible = this.box(this.fill, x, y, r, 1.02)
        u.uShow!.value = Math.max(0, 1 - this.level * 6); it.mesh.visible = it.mesh.visible && (u.uShow!.value as number) > 0.01
        f.uShow!.value = Math.min(1, this.level * 6)
      } else u.uShow!.value = 1
      // Lo que llena la pantalla como una pared se atenúa, para que se distinga lo que hay delante.
      const wall = q.t.id === s.focus ? 0 : Math.max(0, Math.min(1, (Math.log10(Math.max(r, 1)) - 3.1) / 1.6))
      u.uShow!.value = (u.uShow!.value as number) * (1 - 0.68 * wall)
      if (q.t.shape === 'star') (u.uFill!.value as THREE.Vector4).x = 1 - 0.96 * Math.min(1, wall * 1.6)
    }
    this.gl.render(this.scene, this.camera)
    this.draw(useApp.getState().lang)
  }
  private next(): void {
    const s = useVersus.getState(), i = this.list.findIndex((q) => q.t.id === s.focus), n = this.list[i + 1]
    if (n) useVersus.setState({ focus: n.t.id })
    else useVersus.setState({ mode: 'none' })
  }

  /* ---------- Rótulos ---------- */
  private draw(lang: Lang): void {
    const c = this.over.getContext('2d')!, s = useVersus.getState(), R = this.rect, y = this.sy(), k = this.cam.km
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0); c.clearRect(0, 0, this.w, this.h)
    c.textAlign = 'center'; c.lineJoin = 'round'
    const text = (t: string, x: number, ty: number, color: string, size = 13): void => { c.font = `${size > 12 ? 500 : 400} ${size}px Inter, sans-serif`; c.strokeStyle = 'rgba(3,7,18,.85)'; c.lineWidth = 3.5; c.strokeText(t, x, ty); c.fillStyle = color; c.fillText(t, x, ty) }
    const rows: { x0: number; x1: number; y: number }[] = [], i = lang === 'es' ? 0 : 1
    for (const q of [...this.list].reverse()) {
      const x = this.sx(q.x), r = q.t.radius / k, side = r * reach(q.t)
      if (x + side < R.x || x - side > R.x + R.w) continue
      const name = q.t.name[i]!, size = long(q.t.radius * 2, lang)
      c.font = '500 13px Inter, sans-serif'
      const half = Math.max(c.measureText(name).width, c.measureText(size).width * 0.93) / 2 + 5, lx = Math.max(R.x + half, Math.min(R.x + R.w - half, x))
      // Lo grande lleva el nombre debajo o dentro; lo diminuto, arriba y con una línea que lo señala.
      let ly = r < 5 ? y - 46 : Math.min(y + r + (q.t.shape === 'hole' ? r * 0.35 : 0) + 20, R.y + R.h - 58)
      const step = r < 5 ? -36 : 36
      for (let g = 0; g < 9 && rows.some((b) => lx - half < b.x1 && lx + half > b.x0 && Math.abs(b.y - ly) < 34); g++) ly += step
      if (ly > R.y + R.h - 40 || ly < R.y + 16) continue
      rows.push({ x0: lx - half, x1: lx + half, y: ly })
      if (r < 5) { c.strokeStyle = 'rgba(165,240,252,.65)'; c.lineWidth = 1.2; if (ly > y - 60) { c.beginPath(); c.moveTo(lx, ly + 21); c.lineTo(x, y - Math.max(6, r + 3)); c.stroke() } c.beginPath(); c.arc(x, y, Math.max(5, r + 2.5), 0, 7); c.stroke(); if (r < 1) { c.fillStyle = q.t.color; c.beginPath(); c.arc(x, y, 1.1, 0, 7); c.fill() } }
      text(name, lx, ly, q.t.id === s.focus ? '#a5f0fc' : '#f8fafc'); text(size, lx, ly + 15, '#b6c2d3', 12)
    }
    if (s.mode === 'cross' && this.walk > 0) {
      const q = this.list.find((p) => p.t.id === s.focus)
      if (q) {
        const r = q.t.radius / k, x = this.sx(q.x), f = Math.min(1, this.walk % 1.25), px = x - r + 2 * r * f, v = speedOf(s.speed), g = c.createLinearGradient(px - Math.min(160, 2 * r * f), 0, px, 0)
        g.addColorStop(0, 'rgba(255,217,138,0)'); g.addColorStop(1, '#ffe7b0')
        c.strokeStyle = 'rgba(248,250,252,.35)'; c.lineWidth = 1; c.setLineDash([3, 5]); c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.stroke(); c.setLineDash([])
        c.strokeStyle = g; c.lineWidth = 3; c.beginPath(); c.moveTo(x - r, y); c.lineTo(px, y); c.stroke()
        c.fillStyle = '#fff7e0'; c.shadowColor = '#ffd98a'; c.shadowBlur = 16; c.beginPath(); c.arc(px, y, 5, 0, 7); c.fill(); c.shadowBlur = 0
        text(anyTime((q.t.radius * 2 * f) / v.kms / 31557600, lang), Math.max(R.x + 70, Math.min(R.x + R.w - 70, px)), y - 18, '#ffe7b0', 14)
      }
    }
    // Regla con una longitud redonda.
    const raw = k * Math.min(130, R.w * 0.3), e = 10 ** Math.floor(Math.log10(raw)), nice = (raw / e >= 5 ? 5 : raw / e >= 2 ? 2 : 1) * e, unit = nice >= 3e8 ? (nice / (PC_KM / 3.26156) < 0.05 ? AU_KM : PC_KM / 3.26156) : 1, q = raw / unit, e2 = 10 ** Math.floor(Math.log10(q)), len = unit === 1 ? nice : (q / e2 >= 5 ? 5 : q / e2 >= 2 ? 2 : 1) * e2 * unit
    const x0 = R.x + 12, y0 = R.y + R.h - 12, px = len / k
    c.strokeStyle = '#94a3b8'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0, y0 - 5); c.lineTo(x0, y0); c.lineTo(x0 + px, y0); c.lineTo(x0 + px, y0 - 5); c.stroke()
    c.textAlign = 'left'; text(long(len, lang), x0 + 2, y0 - 8, '#cbd5e1', 12)
  }
  dispose(): void {
    this.gone = true
    for (const it of this.items.values()) it.mesh.material.dispose()
    for (const t of this.maps.values()) t.dispose()
    this.fill.material.dispose(); this.sky.material.dispose(); this.plane.dispose(); this.blank.dispose(); this.gl.dispose()
  }
}
/** Al tocar algo se mira de cerca; al tocar el fondo, se vuelve a ver todo. */
export const touch = (v: VersusView, x: number, y: number): void => focusOn(v.at(x, y))
