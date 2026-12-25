/** Dibujo de la vida de una estrella: un trazado de rayos y, encima, órbitas y medidas. */
import * as THREE from 'three'
import { blackbody } from '@/astronomy/starPhysics'
import { engulfed, orbitThen, RSUN_PER_AU, type StageId } from '@/astronomy/stellarLife'
import { getBody } from '@/data'
import { nowOf, useLife } from '@/engine/life'
import { useApp } from '@/store/useApp'
import { km } from '@/ui/format'
import { LIFE_FRAG } from './shaders/life'

const TAN = Math.tan((20 * Math.PI) / 180), PLANETS = [['mercury', 0.387], ['venus', 0.723], ['earth', 1], ['mars', 1.524]] as const
/** Radios solares por unidad cuando se enseñan los planetas a su escala. */
const FIXED = 118
const LAYERS = ['uStar', 'uCloud', 'uDisc', 'uShell', 'uBlast', 'uBeam', 'uHole', 'uWind'] as const
type Layer = (typeof LAYERS)[number]
/** Lo que se ve en cada etapa. */
const LOOK: Record<StageId, (f: number) => Partial<Record<Layer, number>>> = {
  cloud: () => ({ uCloud: 1 }), proto: (f) => ({ uStar: Math.min(1, f * 6), uDisc: 1, uCloud: Math.max(0, 0.5 - f * 2) }), pre: (f) => ({ uStar: 1, uDisc: Math.max(0, 0.85 - f * 1.2) }),
  main: () => ({ uStar: 1 }), sub: () => ({ uStar: 1 }), giant: (f) => ({ uStar: 1, uWind: Math.max(0, f - 0.5) * 1.6 }), helium: () => ({ uStar: 1 }), agb: (f) => ({ uStar: 1, uWind: 0.4 + f }),
  planetary: (f) => ({ uStar: 1, uShell: Math.min(1, 0.25 + f * 6), uWind: Math.max(0, 1 - f * 6) }), white: (f) => ({ uStar: 1, uShell: Math.max(0, 0.5 - f * 5) }), blue: () => ({ uStar: 1 }),
  super: (f) => ({ uStar: 1, uWind: 0.3 + f * 0.8 }), wolf: () => ({ uStar: 1, uWind: 1.3 }), supernova: (f) => ({ uStar: f < 0.015 ? 1 : 0, uBlast: f < 0.015 ? 0 : 1 }),
  neutron: (f) => ({ uStar: 1, uBeam: 1 - f * 0.6, uBlast: Math.max(0, 0.6 - f * 6) }), hole: (f) => ({ uHole: 1, uBlast: Math.max(0, 0.5 - f * 6) }), brown: () => ({ uStar: 1 }),
}
/** Tamaño en pantalla: crece mucho menos que el de verdad, para que quepan todos. */
const shown = (R: number, id: StageId): number => (id === 'hole' ? 0.5 : id === 'planetary' ? Math.min(0.9, 0.42 * R ** 0.3) : id === 'proto' ? 0.42 : Math.max(0.09, Math.min(3, 1.1 * R ** (R > 1 ? 0.17 : 0.22))))

export class LifeView {
  private readonly gl: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly cam = new THREE.Camera()
  private readonly mat: THREE.ShaderMaterial
  private readonly over: HTMLCanvasElement
  private weights = Object.fromEntries(LAYERS.map((k) => [k, 0])) as Record<Layer, number>
  private R = 1
  private scale = 1
  private last = 0
  private seen = -1
  private w = 1
  private h = 1
  private ratio = 1
  yaw = 0.4
  pitch = 0.42
  dist = 10
  /** Desplazamiento para centrar el dibujo en el hueco que dejan los paneles, de −1 a 1. */
  shift = { x: 0, y: 0 }

  constructor(canvas: HTMLCanvasElement, over: HTMLCanvasElement) {
    this.over = over
    this.gl = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
    const num = (v: number): { value: number } => ({ value: v })
    this.mat = new THREE.ShaderMaterial({
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: LIFE_FRAG, depthTest: false,
      uniforms: { uRes: { value: new THREE.Vector2() }, uEye: { value: new THREE.Vector3() }, uCam: { value: new THREE.Matrix3() }, uTan: num(TAN), uTime: num(0), uR: num(1), uF: num(0), uGrain: num(8), uGlow: num(1), uSteps: num(40), uColor: { value: new THREE.Color() }, uShift: { value: new THREE.Vector2() }, ...Object.fromEntries(LAYERS.map((k) => [k, num(0)])) },
    })
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat)
    quad.frustumCulled = false
    this.scene.add(quad)
  }
  resize(w: number, h: number, dpr: number, steps: number): void {
    this.w = w; this.h = h; this.ratio = Math.min(2, devicePixelRatio)
    this.gl.setPixelRatio(dpr); this.gl.setSize(w, h, false)
    this.mat.uniforms.uSteps!.value = steps
    this.over.width = w * this.ratio; this.over.height = h * this.ratio
  }
  frame(time: number, reduced: boolean): void {
    const dt = Math.min(0.1, time - this.last), s = useLife.getState(), st = s.stages[s.stage]!, n = nowOf(s), u = this.mat.uniforms, k = 1 - Math.exp(-dt * 7)
    this.last = time
    // Al saltar de etapa no se mezclan las formas de una con las de otra.
    const jump = this.seen !== s.stage && (st.id === 'supernova' || this.seen < 0)
    this.seen = s.stage
    const look = LOOK[st.id](s.f)
    for (const l of LAYERS) { const to = look[l] ?? 0; this.weights[l] += (to - this.weights[l]) * (jump ? 1 : k); u[l]!.value = this.weights[l] < 0.004 ? 0 : this.weights[l] }
    const pulse = !reduced && (st.id === 'agb' || st.id === 'super') ? 1 + 0.035 * Math.sin(time * 1.4) : 1
    const fixed = s.planets && s.sun, size = fixed ? Math.max(0.035, n.R / FIXED) : shown(n.R, st.id)
    this.R += (size - this.R) * (jump ? 1 : k)
    this.scale = fixed ? FIXED : n.R / Math.max(1e-6, shown(n.R, st.id))
    u.uR!.value = this.R * pulse
    // El gas de un resto recién nacido conserva la forma que tenía al acabar la etapa anterior.
    u.uF!.value = (st.id === 'white' || st.id === 'neutron' || st.id === 'hole') ? 1 : s.f
    u.uTime!.value = reduced ? 0 : time % 4000
    // Las estrellas grandes tienen pocas células de gas y enormes; las pequeñas, muchísimas.
    u.uGrain!.value = st.id === 'white' || st.id === 'neutron' ? 40 : Math.max(2.6, Math.min(26, 14 * n.R ** -0.32))
    u.uGlow!.value = fixed ? 0.35 : Math.min(2.2, 0.35 + Math.log10(1 + n.L) * 0.45) * Math.min(1, n.T / 3000)
    const c = blackbody(Math.max(900, n.T)), f = Math.min(1, (n.T / 2600) ** 1.4)
    ;(u.uColor!.value as THREE.Color).setRGB(c[0] ** 3 * f, c[1] ** 3 * f, c[2] ** 3 * f)
    if (!reduced) this.yaw += dt * 0.03
    const cp = Math.cos(this.pitch), eye = u.uEye!.value as THREE.Vector3
    eye.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp).multiplyScalar(this.dist)
    const m = new THREE.Matrix4().lookAt(eye, new THREE.Vector3(), new THREE.Vector3(0, 1, 0))
    ;(u.uCam!.value as THREE.Matrix3).setFromMatrix4(m)
    ;(u.uRes!.value as THREE.Vector2).set(this.gl.domElement.width, this.gl.domElement.height)
    // El desplazamiento va en alturas de media pantalla, como las coordenadas del sombreador.
    ;(u.uShift!.value as THREE.Vector2).set((this.shift.x * this.w) / this.h, this.shift.y)
    this.gl.render(this.scene, this.cam)
    this.draw(fixed, n.R, n.M, st.id, eye, m)
  }

  private draw(fixed: boolean, R: number, M: number, id: StageId, eye: THREE.Vector3, m: THREE.Matrix4): void {
    const c = this.over.getContext('2d')!, { w, h } = this, i = useApp.getState().lang === 'es' ? 0 : 1, s = useLife.getState()
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0); c.clearRect(0, 0, w, h)
    const cx = (w / 2) * (1 + this.shift.x), cy = (h / 2) * (1 - this.shift.y), inv = m.clone().setPosition(eye).invert(), v = new THREE.Vector3(), zoom = h / 2 / TAN
    const put = (x: number, y: number, z: number): [number, number, number] => { v.set(x, y, z).applyMatrix4(inv); return [cx + (v.x / -v.z) * zoom, cy - (v.y / -v.z) * zoom, -v.z] }
    const label = (t: string, x: number, y: number, color = '#cbd5e1'): void => { c.font = '12px Inter, sans-serif'; c.textAlign = 'center'; c.shadowColor = '#000'; c.shadowBlur = 4; c.fillStyle = color; c.fillText(t, x, y); c.shadowBlur = 0 }
    // El gas no está a la escala de la estrella: ahí la regla engañaría.
    if (id === 'cloud' || id === 'proto' || id === 'supernova' || (id === 'planetary' && !fixed)) return
    const disc = (this.R / Math.sqrt(Math.max(1, this.dist ** 2 - this.R ** 2))) * zoom
    if (fixed) {
      PLANETS.forEach(([body, au], j) => {
        const gone = engulfed(s.stages, s.stage, s.f, au), a = (orbitThen(au, M) * RSUN_PER_AU) / FIXED, name = getBody(body).name[i]!
        if (gone) return
        c.lineWidth = 1.2; c.strokeStyle = getBody(body).color
        let pen = false
        c.globalAlpha = 0.6; c.beginPath()
        for (let k = 0; k <= 120; k++) { const t = (k / 120) * Math.PI * 2, [x, y, z] = put(Math.cos(t) * a, 0, Math.sin(t) * a), hid = z > this.dist && Math.hypot(x - cx, y - cy) < disc; if (hid) pen = false; else if (pen) c.lineTo(x, y); else { c.moveTo(x, y); pen = true } }
        c.stroke(); c.globalAlpha = 1
        const t = 0.9 + j * 1.35 + (useApp.getState().reducedMotion ? 0 : (this.last * 0.22) / (au / M) ** 1.5), [x, y, z] = put(Math.cos(t) * a, 0, Math.sin(t) * a)
        if (z > this.dist && Math.hypot(x - cx, y - cy) < disc) return
        c.fillStyle = getBody(body).color; c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill(); label(name, x, y + 19, '#f8fafc')
      })
    } else if (R > 1.35 || R < 0.72) {
      // Una referencia conocida: el Sol de hoy, o la Tierra junto a los restos.
      const tiny = R < 0.05, ref = tiny ? 0.00916 : 1, r = ref / this.scale, px = (r / this.dist) * zoom
      if (px > 2 && px < h * 0.45 && id !== 'hole' && id !== 'neutron') {
        const x = cx + (px > disc ? 0 : disc + px + 26), out = x + px > w - 8, y = out ? cy + disc + px + 20 : cy
        c.setLineDash([4, 4]); c.strokeStyle = '#a5f0fc'; c.lineWidth = 1.3; c.beginPath(); c.arc(out ? cx : x, y, px, 0, 7); c.stroke(); c.setLineDash([])
        label(tiny ? ['La Tierra', 'Earth'][i]! : ['El Sol de hoy', 'Today’s Sun'][i]!, out ? cx : x, y + px + 17, '#a5f0fc')
      }
    }
    // Regla: lo que mide de verdad un trozo de pantalla.
    const unit = (zoom / this.dist), length = Math.min(110, w * 0.25), rs = (length / unit) * this.scale
    const y = this.over.dataset.rule ? +this.over.dataset.rule : h - 110, x0 = 20
    c.strokeStyle = '#94a3b8'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0, y - 5); c.lineTo(x0, y); c.lineTo(x0 + length, y); c.lineTo(x0 + length, y - 5); c.stroke()
    c.textAlign = 'left'; c.font = '12px Inter, sans-serif'; c.fillStyle = '#cbd5e1'; c.fillText(km(rs * 695700, i ? 'en' : 'es'), x0 + 2, y - 9)
  }
  dispose(): void { this.mat.dispose(); (this.scene.children[0] as THREE.Mesh).geometry.dispose(); this.gl.dispose() }
}
