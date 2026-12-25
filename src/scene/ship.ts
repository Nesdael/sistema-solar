/** Dibuja la nave, su cabina y a la persona sobre la escena principal, en un lienzo transparente medido en metros. */
import * as THREE from 'three'
import { getBody } from '@/data'
import { rig } from '@/engine/camera'
import { kmTo, pilot, usePilot } from '@/engine/pilot'
import { isLite, type QualityName } from '@/engine/quality'
import { world } from '@/engine/world'
import { useApp } from '@/store/useApp'
import { km, num } from '@/ui/format'
import { makeCockpit, makeShip, makeSuit } from './shipParts'

const LIGHT = 299792.458
const DUST = 170, BOX = 46
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), qi = new THREE.Quaternion(), white = new THREE.Color('#fff')
const mark = (n: number): [string, string] => { const { lang } = useApp.getState(); return n >= LIGHT * 0.1 ? [num(n / LIGHT, lang, 2), 'c'] : [num(n, lang), 'km/s'] }
const smooth = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** Rapidez en la unidad que mejor se lee; por encima de un décimo de la luz, en veces la luz. */
export const speedText = (n: number): string => mark(n).join(' ')

/** Tres esferas: velocidad, radar y horizonte. */
export function drawInstruments(c: CanvasRenderingContext2D, W: number, H: number): void {
  const s = usePilot.getState(), lang = useApp.getState().lang, es = lang === 'es', suit = s.craft === 'suit', S = H / 330, cell = W / 3
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.fillStyle = '#050b16'; c.fillRect(0, 0, W, H)
  const text = (t: string, x: number, y: number, size: number, color = '#f8fafc'): void => { c.font = `500 ${size * S}px "Space Grotesk", Inter, sans-serif`; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y) }
  const arc = (x: number, y: number, r: number, a0: number, a1: number, color: string, width: number): void => { c.beginPath(); c.arc(x, y, r, a0, a1); c.strokeStyle = color; c.lineWidth = width * S; c.stroke() }

  // Velocidad, en escala logarítmica.
  let x = cell / 2, y = H * 0.55, R = H * 0.41
  const A0 = Math.PI * 0.8, A1 = Math.PI * 2.2, lo = suit ? -1 : 0, hi = suit ? 1.5 : 7.5, frac = Math.max(0, Math.min(1, (Math.log10(Math.max(1e-9, s.speed)) - lo) / (hi - lo)))
  arc(x, y, R, A0, A1, 'rgba(148,163,184,.25)', 14)
  if (frac > 0.002) arc(x, y, R, A0, A0 + (A1 - A0) * frac, s.speed > LIGHT && !suit ? '#8b5cf6' : '#22d3ee', 14)
  for (let i = 0; i <= 10; i++) { const a = A0 + ((A1 - A0) * i) / 10; c.beginPath(); c.moveTo(x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8); c.lineTo(x + Math.cos(a) * R * 0.88, y + Math.sin(a) * R * 0.88); c.strokeStyle = '#64748b'; c.lineWidth = 2 * S; c.stroke() }
  const [n, unit] = suit ? [num(s.speed, lang, 2), 'm/s'] : mark(s.speed)
  text(n, x, y - 4 * S, n.length > 6 ? 46 : 58); text(unit, x, y + 40 * S, 24, '#94a3b8')
  text(suit ? `${es ? 'Propelente' : 'Propellant'} ${Math.round(s.fuel * 100)} %` : `${es ? 'Potencia' : 'Power'} ${Math.round(s.power * 100)} %`, x, y + 108 * S, 22, suit && s.fuel < 0.25 ? '#fbbf24' : '#94a3b8')

  // Radar: visto desde arriba, con el morro hacia arriba y distancias logarítmicas.
  x = cell * 1.5; y = H * 0.5; R = H * 0.44
  for (const k of [1, 0.66, 0.33]) arc(x, y, R * k, 0, Math.PI * 2, 'rgba(34,211,238,.28)', 1.6)
  c.fillStyle = 'rgba(34,211,238,.07)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, R, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); c.fill()
  if (!useApp.getState().reducedMotion) {
    const g = c.createConicGradient(((performance.now() / 2600) % 1) * Math.PI * 2 - Math.PI / 2, x, y)
    g.addColorStop(0, 'rgba(34,211,238,0)'); g.addColorStop(0.9, 'rgba(34,211,238,0)'); g.addColorStop(1, 'rgba(34,211,238,.22)')
    c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.fill()
  }
  qi.copy(suit ? pilot.suit.q : pilot.q).invert()
  const dot = (dir: THREE.Vector3, far: number, color: string, size: number, label?: string, hot = false): void => {
    const flat = Math.hypot(dir.x, dir.z) || 1e-6, k = (far * R * Math.min(1, 0.25 + flat)) / flat, px = x + dir.x * k, py = y + dir.z * k
    c.fillStyle = color; c.beginPath(); c.arc(px, py, size * S, 0, Math.PI * 2); c.fill()
    if (hot) arc(px, py, (size + 6) * S, 0, Math.PI * 2, '#22d3ee', 2.5)
    if (label) text(label, px, py + (py > y + R * 0.7 ? -18 : 20) * S, 18, hot ? '#a5f0fc' : '#cbd5e1')
  }
  if (suit) {
    const p = v.copy(pilot.suit.p).negate(), d = p.length()
    p.normalize().applyQuaternion(qi)
    dot(p, Math.min(1, Math.log10(1 + d) / 3.2), '#22d3ee', 7, es ? 'Nave' : 'Ship', true)
    text(`${num(d, lang)} m`, x, y + R * 0.72, 24)
  } else {
    const list = world.bodies.filter((b) => b.visible && (b.data.id === s.dest || b.data.id === s.near || ['star', 'planet', 'dwarf'].includes(b.data.kind) || (b.data.kind === 'moon' && b.data.radiusKm > 180 && (b.data.parent === s.near || b.data.parent === getBody(s.near).parent))))
    let far = 0
    const seen = list.map((b) => { const dir = new THREE.Vector3(b.pos[0] - pilot.pos[0], b.pos[1] - pilot.pos[1], b.pos[2] - pilot.pos[2]), d = dir.length(), h = Math.max(1e-6, d - b.radius); far = Math.max(far, h); return { b, dir: dir.divideScalar(d || 1).applyQuaternion(qi), h } })
    const min = Math.log10(Math.max(1e-6, Math.min(...seen.map((o) => o.h)) * 0.35)), max = Math.log10(far)
    for (const { b, dir, h } of seen) dot(dir, 0.08 + 0.9 * Math.min(1, (Math.log10(h) - min) / (max - min || 1)), b.data.color, b.data.kind === 'star' ? 9 : b.data.kind === 'planet' ? 6 : 4, b.data.id === s.dest ? b.data.name[es ? 0 : 1] : undefined, b.data.id === s.dest)
  }
  c.fillStyle = '#f8fafc'; c.beginPath(); c.moveTo(x, y - 11 * S); c.lineTo(x + 8 * S, y + 9 * S); c.lineTo(x, y + 4 * S); c.lineTo(x - 8 * S, y + 9 * S); c.fill()

  // Horizonte del mundo más cercano: arriba es lo contrario de su centro.
  x = cell * 2.5; y = H * 0.41; R = H * 0.33
  const near = world.get(s.near), up = v.set(pilot.pos[0] - near.pos[0], pilot.pos[1] - near.pos[1], pilot.pos[2] - near.pos[2]).normalize().applyQuaternion(qi), pitch = Math.asin(Math.max(-1, Math.min(1, -up.z))), off = Math.max(-1.25, Math.min(1.25, pitch / 0.9)) * R
  c.save(); c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.clip()
  c.translate(x, y); c.rotate(Math.atan2(up.x, up.y))
  c.fillStyle = '#12305c'; c.fillRect(-R * 2, -R * 4, R * 4, R * 4 + off); c.fillStyle = '#3a2a1c'; c.fillRect(-R * 2, off, R * 4, R * 4)
  c.strokeStyle = '#f8fafc'; c.lineWidth = 2.5 * S; c.beginPath(); c.moveTo(-R * 2, off); c.lineTo(R * 2, off); c.stroke(); c.lineWidth = 1.4 * S
  for (let i = -8; i <= 8; i++) if (i) { const yy = off - (i * (Math.PI / 18) * R) / 0.9, l = (i % 3 ? 14 : 30) * S; c.beginPath(); c.moveTo(-l, yy); c.lineTo(l, yy); c.stroke() }
  c.restore()
  arc(x, y, R, 0, Math.PI * 2, 'rgba(148,163,184,.5)', 3)
  c.strokeStyle = '#22d3ee'; c.lineWidth = 4 * S; c.beginPath(); c.moveTo(x - 44 * S, y); c.lineTo(x - 16 * S, y); c.lineTo(x, y + 12 * S); c.lineTo(x + 16 * S, y); c.lineTo(x + 44 * S, y); c.stroke()
  text(near.data.name[es ? 0 : 1], x, H * 0.82, 21, '#94a3b8'); text(km(s.alt, lang), x, H * 0.92, 25)
}

export class ShipView {
  private gl: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private cam = new THREE.PerspectiveCamera(45, 1, 0.04, 6000)
  private ship = makeShip()
  private suit = makeSuit()
  private screens = document.createElement('canvas')
  private sheet: THREE.CanvasTexture
  private cockpit: ReturnType<typeof makeCockpit>
  private sun = new THREE.DirectionalLight('#fff6e8', 3.4)
  private fill = new THREE.DirectionalLight('#fff', 0)
  private lamp = new THREE.PointLight('#a5f0fc', 2.2, 9)
  private glow = new THREE.PointLight('#38bdf8', 0.12, 3)
  private dust: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>
  private grains = new Float32Array(DUST * 3)
  private shake = new THREE.Vector3()
  private env: THREE.WebGLRenderTarget
  private over: HTMLCanvasElement
  private w = 1
  private h = 1
  private dpr = 1
  private last = 0
  private tick = 0
  private lit = 1

  constructor(canvas: HTMLCanvasElement, over: HTMLCanvasElement) {
    this.over = over
    const gl = (this.gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }))
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.setClearColor(0, 0)
    gl.shadowMap.enabled = true
    gl.shadowMap.type = THREE.PCFShadowMap
    this.screens.width = 1536; this.screens.height = 330
    this.sheet = new THREE.CanvasTexture(this.screens); this.sheet.colorSpace = THREE.SRGBColorSpace; this.sheet.anisotropy = 8
    this.cockpit = makeCockpit(this.sheet)
    // Reflejos: un cielo casi negro con dos franjas suaves de luz.
    const sky = new THREE.Scene(), dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float a=smoothstep(.35,.95,p.y),b=(1.-smoothstep(0.,.16,abs(p.y+.12)))*.35;gl_FragColor=vec4(vec3(.05,.06,.08)+vec3(1.3,1.35,1.5)*a+vec3(.5,.6,.8)*b,1.);}' }))
    sky.add(dome)
    const pm = new THREE.PMREMGenerator(gl)
    this.env = pm.fromScene(sky, 0.03); pm.dispose(); dome.geometry.dispose(); dome.material.dispose()
    this.scene.environment = this.env.texture
    const s = this.sun
    s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.03
    Object.assign(s.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60 })
    for (let i = 0; i < this.grains.length; i++) this.grains[i] = (Math.random() - 0.5) * BOX
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST * 6), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(DUST * 8), 4))
    this.dust = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))
    this.dust.frustumCulled = false
    this.scene.add(this.ship.group, this.suit.group, this.cockpit.group, s, s.target, this.fill, this.fill.target, this.lamp, this.glow, this.dust)
  }

  resize(w: number, h: number, dpr: number, quality: QualityName): void {
    this.w = w; this.h = h; this.dpr = dpr
    this.gl.setPixelRatio(dpr); this.gl.setSize(w, h, false)
    this.sun.castShadow = !isLite(quality)
    this.over.width = w * dpr; this.over.height = h * dpr
  }

  /** Luz del Sol, tapada por el mundo más cercano, y la que ese mundo refleja. */
  private light(dt: number): void {
    const near = world.get(usePilot.getState().near), p = pilot.pos, sun = v.set(-p[0], -p[1], -p[2]).normalize(), to = w.set(near.pos[0] - p[0], near.pos[1] - p[1], near.pos[2] - p[2]), d = to.length(), size = Math.asin(Math.min(1, near.radius / Math.max(near.radius, d)))
    to.divideScalar(d || 1)
    const star = near.data.kind === 'star', free = star ? 1 : smooth(size - 0.05, size + 0.04, Math.acos(Math.max(-1, Math.min(1, to.dot(sun)))))
    this.lit += (free - this.lit) * (1 - Math.exp(-dt * 5))
    this.sun.position.copy(sun).multiplyScalar(30); this.sun.intensity = 3.4 * this.lit
    const phase = star ? 0 : Math.max(0, 0.5 - 0.5 * to.dot(sun)) ** 1.5
    this.fill.position.copy(to).multiplyScalar(30); this.fill.color.set(near.data.color).lerp(white, 0.35); this.fill.intensity = 2.2 * phase * Math.sin(size) ** 2
    this.scene.environmentIntensity = 0.1 + 0.32 * this.lit + 0.2 * phase * Math.sin(size)
  }

  frame(now: number, reduced: boolean): void {
    const dt = Math.min(0.1, now - this.last), s = usePilot.getState(), suit = s.craft === 'suit', first = s.view === 'first', cam = this.cam, u = pilot.suit
    this.last = now
    cam.aspect = this.w / Math.max(1, this.h); cam.fov = rig.camera.fov; cam.updateProjectionMatrix()
    cam.quaternion.copy(rig.camera.quaternion)
    this.light(dt)
    const roomy = this.w / this.h > 1.15 && this.w >= 760, inside = !suit && first
    this.ship.group.quaternion.copy(pilot.q)
    this.ship.group.visible = !inside
    this.cockpit.group.visible = inside
    this.cockpit.dash.visible = roomy
    this.suit.group.visible = suit && !first
    this.suit.group.position.copy(u.p); this.suit.group.quaternion.copy(u.q)
    // La aceleración echa la cámara un poco hacia atrás.
    this.shake.lerp(reduced ? v.set(0, 0, 0) : v.copy(pilot.push), 1 - Math.exp(-dt * 3))
    if (suit) { cam.position.copy(u.p); if (!first) cam.position.add(v.set(0.85, 0.75, 3.3).applyQuaternion(cam.quaternion)) }
    else if (first) { cam.position.set(0, 0, 0); this.cockpit.group.quaternion.copy(pilot.q); this.cockpit.group.position.copy(this.shake).multiplyScalar(0.018).applyQuaternion(pilot.q) }
    else cam.position.set(0, 3.1, 25 + Math.max(0, 1.2 - cam.aspect) * 16).add(w.copy(this.shake).multiplyScalar(-1.6)).applyQuaternion(cam.quaternion)
    // Motores, luces y chorros del traje.
    const thrust = suit ? 0.04 : Math.max(0.06, Math.min(1, Math.max(0, -pilot.push.z) + Math.hypot(pilot.push.x, pilot.push.y) * 0.25))
    for (const f of this.ship.flames) { const p = f.material.uniforms.uPower!; p.value += (thrust - p.value) * (1 - Math.exp(-dt * 4)); f.material.uniforms.uTime!.value = now; f.visible = !suit }
    this.ship.glow.emissiveIntensity = suit ? 0.05 : 0.5 + thrust * 1.6
    for (const h of this.ship.halos) { h.visible = !suit; h.material.opacity = 0.25 + thrust * 0.75; h.scale.setScalar(h.userData.size * (0.7 + thrust * 0.8)) }
    const blink = now % 1.6
    this.ship.lights.forEach((l, i) => { l.visible = i === 2 ? blink < 0.09 : true })
    this.suit.jets.forEach((f) => { f.material.uniforms.uPower!.value = s.auto === 'home' ? 0.5 : pilot.push.length(); f.material.uniforms.uTime!.value = now })
    this.suit.limbs.forEach((l, i) => { l.rotation.x = 0.5 + Math.sin(now * 0.6 + i * 1.7) * 0.06 + pilot.push.z * 0.12 })
    this.lamp.visible = suit; this.lamp.position.set(-5.4, 0.2, 1.2).applyQuaternion(pilot.q)
    this.glow.visible = inside; this.glow.position.set(0, -0.2, -0.75).applyQuaternion(pilot.q)
    // La sombra se ajusta a lo que hay delante: la cabina y el traje son mucho menores que la nave.
    const reach = suit && !first && u.p.length() > 14 ? 2 : inside ? 2.5 : 11, sc = this.sun.shadow.camera
    if (sc.right !== reach) { sc.left = sc.bottom = -reach; sc.right = sc.top = reach; sc.updateProjectionMatrix() }
    if (reach === 2) this.sun.target.position.copy(u.p); else this.sun.target.position.set(0, 0, 0)
    this.sun.position.add(this.sun.target.position)
    this.specks(dt, suit, s.speed, reduced)
    if (++this.tick % 3 === 0 && inside && roomy) { drawInstruments(this.screens.getContext('2d')!, 1536, 330); this.sheet.needsUpdate = true }
    this.gl.render(this.scene, cam)
    this.marks(suit)
  }

  /** Motas que pasan: sin ellas no se notaría el avance. */
  private specks(dt: number, suit: boolean, speed: number, reduced: boolean): void {
    const c = this.cam.position, fast = Math.min(130, 10 + 15 * Math.log10(1 + speed)), moves = pilot.vel.lengthSq() > 0
    const dir = suit ? v.copy(pilot.suit.v) : v.copy(pilot.vel).normalize().multiplyScalar(moves ? fast : 0)
    this.dust.visible = !reduced && (suit || moves)
    if (!this.dust.visible) return
    const pos = this.dust.geometry.attributes.position as THREE.BufferAttribute, col = this.dust.geometry.attributes.color as THREE.BufferAttribute, len = suit ? 0.03 : 0.004 + fast * 0.0004, p = pos.array as Float32Array, k = col.array as Float32Array, g = this.grains, n = BOX / 2
    for (let i = 0; i < DUST; i++) {
      let fade = 1
      for (let a = 0; a < 3; a++) {
        const o = i * 3 + a, base = suit ? c.getComponent(a) : 0, step = dir.getComponent(a)
        if (!suit) g[o] = g[o]! - step * dt
        let r = (g[o]! - base) % BOX
        if (r > n) r -= BOX; else if (r < -n) r += BOX
        if (!suit) g[o] = r
        p[i * 6 + a] = base + r; p[i * 6 + 3 + a] = base + r + step * len + (a === 1 ? 0.012 : 0)
        fade *= 1 - Math.abs(r / n) ** 3
      }
      const e = fade * (suit ? 0.35 : 0.08 + 0.32 * Math.min(1, fast / 90))
      for (let j = 0; j < 2; j++) { const o = i * 8 + j * 4; k[o] = 0.75; k[o + 1] = 0.86; k[o + 2] = 1; k[o + 3] = j ? 0 : e }
    }
    pos.needsUpdate = col.needsUpdate = true
  }

  /** Marcas sobre la vista: destino, dirección del movimiento y, desde fuera, la nave. */
  private marks(suit: boolean): void {
    const c = this.over.getContext('2d')!, s = usePilot.getState(), lang = useApp.getState().lang, es = lang === 'es', W = this.w, H = this.h, zoom = 1 / Math.tan((rig.camera.fov * Math.PI) / 360)
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, W, H)
    q.copy(rig.camera.quaternion).invert()
    const CYAN = '#22d3ee', GREEN = '#a7f3d0', mx = Math.min(60, W * 0.12), my = W < 760 ? 190 : 120, low = suit ? 120 : Math.max(120, H * 0.3)
    const place = (dir: THREE.Vector3): { d: THREE.Vector3; x: number; y: number; out: boolean } => {
      const d = dir.applyQuaternion(q), z = Math.max(0.02, -d.z), x = W / 2 + ((d.x / z) * zoom * H) / 2, y = H / 2 - ((d.y / z) * zoom * H) / 2
      return { d, x, y, out: d.z >= -0.02 || x < mx || x > W - mx || y < my || y > H - low }
    }
    const way = (dir: THREE.Vector3): void => {
      const { x, y, out } = place(dir)
      if (out) return
      c.strokeStyle = GREEN; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 7, y); c.arc(x, y, 7, 0, 7)
      for (const [a, b] of [[-1, 0], [1, 0], [0, -1]] as const) { c.moveTo(x + a * 7, y + b * 7); c.lineTo(x + a * 14, y + b * 14) }
      c.stroke()
    }
    const box = (dir: THREE.Vector3, size: number, label: string, note: string): void => {
      const at = place(dir)
      let { x, y } = at
      c.shadowColor = '#000'; c.shadowBlur = 4
      if (at.out) {
        const a = Math.atan2(-at.d.y, at.d.x), k = Math.min((W / 2 - mx) / Math.max(1e-3, Math.abs(Math.cos(a))), (H / 2 - (at.d.y < 0 ? low : my)) / Math.max(1e-3, Math.abs(Math.sin(a))))
        x = W / 2 + Math.cos(a) * k; y = H / 2 + Math.sin(a) * k; size = 10
        c.fillStyle = CYAN; c.beginPath(); c.moveTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); c.lineTo(x + Math.cos(a + 2.4) * 9, y + Math.sin(a + 2.4) * 9); c.lineTo(x + Math.cos(a - 2.4) * 9, y + Math.sin(a - 2.4) * 9); c.fill()
      } else {
        const r = (size = Math.max(14, Math.min(H * 0.32, size))), l = Math.min(10, r * 0.5)
        c.strokeStyle = CYAN; c.lineWidth = 1.6; c.beginPath()
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { c.moveTo(x + a * r, y + b * (r - l)); c.lineTo(x + a * r, y + b * r); c.lineTo(x + a * (r - l), y + b * r) }
        c.stroke()
      }
      c.textAlign = x < 90 ? 'left' : x > W - 90 ? 'right' : 'center'
      c.fillStyle = '#f8fafc'; c.font = '500 13px Inter, sans-serif'; c.fillText(label, x, y + size + 17)
      c.fillStyle = '#cbd5e1'; c.font = '12px Inter, sans-serif'; c.fillText(note, x, y + size + 33)
      c.shadowBlur = 0
    }
    if (suit) {
      const d = v.copy(this.cam.position).negate(), L = d.length() || 1
      box(d.divideScalar(L), (9 / L) * zoom * H * 0.5, es ? 'Tu nave' : 'Your ship', `${num(s.away, lang)} m`)
      if (pilot.suit.v.length() > 0.15) way(v.copy(pilot.suit.v).normalize())
      return
    }
    const b = world.get(s.dest), d = v.set(b.pos[0] - pilot.pos[0], b.pos[1] - pilot.pos[1], b.pos[2] - pilot.pos[2]), L = d.length() || 1
    if (b.visible && !(s.auto === 'orbit' && s.near === s.dest)) box(d.divideScalar(L), ((b.radius * b.reach * 1.12) / L) * zoom * H * 0.5, b.data.name[es ? 0 : 1], km(kmTo(s.dest, pilot.pos), lang))
    if (s.auto !== 'orbit' && s.speed > 0.01 && pilot.vel.lengthSq() > 0) way(v.copy(pilot.vel).normalize())
  }

  dispose(): void {
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.LineSegments || o instanceof THREE.Sprite)) return
      ;(o.geometry as THREE.BufferGeometry).dispose()
      for (const m of ([] as THREE.Material[]).concat(o.material as THREE.Material)) { for (const t of Object.values(m)) if (t instanceof THREE.Texture) t.dispose(); m.dispose() }
    })
    this.env.dispose(); this.sheet.dispose(); this.sun.shadow.map?.dispose(); this.gl.dispose()
  }
}
