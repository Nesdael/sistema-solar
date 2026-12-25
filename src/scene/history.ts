/** Lienzo de la historia del universo: un programa por escena, con fundido entre ellas. */
import * as THREE from 'three'
import { ERAS } from '@/data/history'
import { SCENES } from './shaders/history'

const FADE = 1.1
export class HistoryView {
  private readonly gl: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly cam = new THREE.Camera()
  private readonly quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  private readonly mats = new Map<number, THREE.ShaderMaterial>()
  private readonly ready = new Set<number>()
  private readonly maps: THREE.Texture[] = []
  private readonly blank = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255]), 1, 1)
  private readonly at = new Map<number, number>()
  private era = -1
  private before = -1
  private fade = 1
  private last = 0
  private steps = 40
  private gone = false
  look = { x: 0, y: 0 }
  shift = { x: 0, y: 0 }

  constructor(canvas: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
    this.gl.autoClear = false
    this.quad.frustumCulled = false
    this.blank.needsUpdate = true
    this.scene.add(this.quad)
  }
  resize(w: number, h: number, dpr: number, steps: number): void { this.gl.setPixelRatio(dpr); this.gl.setSize(w, h, false); this.steps = steps }

  private map(name: string): THREE.Texture {
    const t = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/${name}.webp`)
    t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4
    this.maps.push(t)
    return t
  }
  /** Prepara una escena sin parar la imagen. */
  private make(i: number): void {
    const e = ERAS[i]
    if (!e || this.mats.has(i)) return
    const sc = SCENES[e.id], v = (value: unknown): { value: unknown } => ({ value }), t = e.id === 'cmb' ? [this.map('cmb')] : e.id === 'today' ? ['earth_4k', 'earth_night_2k', 'earth_clouds_2k'].map((n) => this.map(n)) : []
    const m = new THREE.ShaderMaterial({
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: sc.frag, depthTest: false, depthWrite: false, transparent: true,
      uniforms: { uRes: v(new THREE.Vector2()), uShift: v(new THREE.Vector2()), uLook: v(new THREE.Vector2()), uTime: v(0), uF: v(0), uA: v(1), uMode: v(sc.mode), uSteps: v(40), uTex: v(t[0] ?? this.blank), uTex2: v(t[1] ?? this.blank), uTex3: v(t[2] ?? this.blank) },
    })
    this.mats.set(i, m)
    const probe = new THREE.Scene(), q = new THREE.Mesh(this.quad.geometry, m)
    q.frustumCulled = false; probe.add(q)
    void this.gl.compileAsync(probe, this.cam).catch(() => undefined).then(() => { if (!this.gone) this.ready.add(i) })
  }
  frame(time: number, era: number, f: number, reduced: boolean): void {
    const dt = Math.min(0.1, time - this.last)
    this.last = time
    this.make(era)
    if (era !== this.era && this.ready.has(era)) {
      this.before = this.era; this.era = era; this.fade = this.before < 0 ? 1 : 0
      const [x, y] = SCENES[ERAS[era]!.id].look ?? [0, 0]
      this.look = { x, y }
    }
    if (this.era === era) this.make(era + 1)
    if (this.era < 0) return
    this.at.set(era, f)
    this.fade = Math.min(1, this.fade + dt / (reduced ? 0.3 : FADE))
    this.gl.clear()
    if (this.fade < 1) this.draw(this.before, time, 1, reduced)
    this.draw(this.era, time, this.fade * this.fade * (3 - 2 * this.fade), reduced)
    // Solo se guardan las escenas vecinas.
    for (const [i, m] of this.mats) if (Math.abs(i - era) > 2 && i !== this.before && i !== this.era) { m.dispose(); this.mats.delete(i); this.ready.delete(i) }
  }
  private draw(i: number, time: number, alpha: number, reduced: boolean): void {
    const m = this.mats.get(i)
    if (!m) return
    const u = m.uniforms, c = this.gl.domElement
    ;(u.uRes!.value as THREE.Vector2).set(c.width, c.height)
    ;(u.uShift!.value as THREE.Vector2).set((this.shift.x * c.width) / c.height, this.shift.y)
    ;(u.uLook!.value as THREE.Vector2).set(this.look.x, this.look.y)
    u.uTime!.value = reduced ? 20 : 20 + (time % 3000); u.uF!.value = this.at.get(i) ?? 0; u.uA!.value = alpha; u.uSteps!.value = this.steps
    this.quad.material = m
    this.gl.render(this.scene, this.cam)
  }
  dispose(): void { this.gone = true; for (const m of this.mats.values()) m.dispose(); for (const t of this.maps) t.dispose(); this.blank.dispose(); this.quad.geometry.dispose(); this.gl.dispose() }
}
