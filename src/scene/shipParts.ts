/** Piezas de la nave, la cabina y el traje: todo se construye con código, en metros. Diseño inventado. */
import * as THREE from 'three'
import { HATCH } from '@/engine/pilot'

interface Section { z: number; w: number; h: number; y?: number; n?: number; x?: number }
/** Une secciones de esquinas redondeadas a lo largo del eje Z. */
export function loft(s: readonly Section[], rings = 44, sides = 40): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], index: number[] = [], get = (i: number, k: 'z' | 'w' | 'h' | 'y' | 'n' | 'x'): number => s[Math.max(0, Math.min(s.length - 1, i))]![k] ?? (k === 'n' ? 2.4 : 0)
  const at = (t: number, k: 'z' | 'w' | 'h' | 'y' | 'n' | 'x'): number => {
    const f = t * (s.length - 1), i = Math.min(s.length - 2, Math.floor(f)), u = f - i, p0 = get(i - 1, k), p1 = get(i, k), p2 = get(i + 1, k), p3 = get(i + 2, k)
    const v = 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3)
    return k === 'w' || k === 'h' ? Math.max(0.004, v) : v
  }
  for (let r = 0; r <= rings; r++) {
    const t = r / rings, z = at(t, 'z'), w = at(t, 'w'), h = at(t, 'h'), y = at(t, 'y'), x = at(t, 'x'), e = 2 / Math.max(1.6, at(t, 'n'))
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a)
      pos.push(x + w * Math.sign(c) * Math.abs(c) ** e, y + h * Math.sign(d) * Math.abs(d) ** e, z)
      uv.push((i / sides) * 4, z / 5)
      if (r < rings && i < sides) { const p = r * (sides + 1) + i, q = p + sides + 1; index.push(p, p + 1, q, q, p + 1, q + 1) }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  // La costura de la vuelta comparte normal para que no se vea.
  const n = g.attributes.normal as THREE.BufferAttribute
  for (let r = 0; r <= rings; r++) { const p = r * (sides + 1), q = p + sides, v = [n.getX(p) + n.getX(q), n.getY(p) + n.getY(q), n.getZ(p) + n.getZ(q)] as const, l = Math.hypot(...v) || 1; n.setXYZ(p, v[0] / l, v[1] / l, v[2] / l); n.setXYZ(q, v[0] / l, v[1] / l, v[2] / l) }
  return g
}

function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, color = true): THREE.CanvasTexture {
  const el = document.createElement('canvas')
  el.width = w; el.height = h
  draw(el.getContext('2d')!)
  const t = new THREE.CanvasTexture(el)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  if (color) t.colorSpace = THREE.SRGBColorSpace
  return t
}
/** Números al azar que siempre salen iguales. */
function dice(seed: number): () => number { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }

/** Planchas del casco: color y relieve a juego. */
function plates(): { map: THREE.Texture; bump: THREE.Texture } {
  const rects: [number, number, number, number, number][] = [], r = dice(7)
  const split = (x: number, y: number, w: number, h: number, d: number): void => {
    if (d === 0 || (d < 4 && r() < 0.18)) { rects.push([x, y, w, h, r()]); return }
    const k = 0.3 + r() * 0.4
    if (w > h * (0.6 + r() * 0.8)) { split(x, y, w * k, h, d - 1); split(x + w * k, y, w * (1 - k), h, d - 1) } else { split(x, y, w, h * k, d - 1); split(x, y + h * k, w, h * (1 - k), d - 1) }
  }
  split(0, 0, 1024, 1024, 6)
  const map = canvas(1024, 1024, (c) => {
    for (const [x, y, w, h, v] of rects) { const g = 205 + v * 32; c.fillStyle = v > 0.93 ? '#5b6472' : `rgb(${g} ${g + 2} ${g + 6})`; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(40,46,58,.6)'; c.lineWidth = 2; c.strokeRect(x, y, w, h) }
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(40,46,58,${0.03 + r() * 0.05})`; c.fillRect(r() * 1024, r() * 1024, 2 + r() * 3, 20 + r() * 120) }
  })
  const bump = canvas(1024, 1024, (c) => {
    c.fillStyle = '#999'; c.fillRect(0, 0, 1024, 1024)
    for (const [x, y, w, h, v] of rects) { const g = 140 + v * 40; c.fillStyle = `rgb(${g} ${g} ${g})`; c.fillRect(x + 2, y + 2, w - 4, h - 4); c.strokeStyle = '#222'; c.lineWidth = 3; c.strokeRect(x, y, w, h); c.fillStyle = '#555'; for (const [u, q] of [[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]] as const) c.fillRect(x + u - 1, y + q - 1, 3, 3) }
  }, false)
  return { map, bump }
}

const FLAME = {
  vertexShader: 'varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
  fragmentShader: 'uniform float uPower,uTime;uniform vec3 uColor;varying vec2 vUv;varying vec3 vN,vV;void main(){float e=pow(abs(dot(vN,vV)),2.2),l=1.-vUv.y,k=pow(max(0.,1.-l/max(.05,uPower)),1.7);float f=.88+.12*sin(uTime*60.+l*24.);gl_FragColor=vec4(mix(uColor,vec3(1.),k*k*.75)*1.6,e*k*f*min(1.,uPower*2.));}',
}
/** Chorro que sale hacia +Z desde el origen. */
export function flame(length: number, radius: number, color: string): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const g = new THREE.CylinderGeometry(radius, radius * 0.25, length, 24, 1, true)
  g.rotateX(-Math.PI / 2); g.translate(0, 0, length / 2)
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ ...FLAME, uniforms: { uPower: { value: 0 }, uTime: { value: 0 }, uColor: { value: new THREE.Color(color) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))
}

export interface ShipModel { group: THREE.Group; flames: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[]; lights: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[]; glow: THREE.MeshStandardMaterial; halos: THREE.Sprite[] }

/** Nave de unos 16 metros. El morro mira a −Z. */
export function makeShip(): ShipModel {
  const group = new THREE.Group(), { map, bump } = plates()
  const hull = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.6, roughness: 0.42, metalness: 0.35 })
  const dark = new THREE.MeshStandardMaterial({ color: '#1a2130', roughness: 0.38, metalness: 0.7, bumpMap: bump, bumpScale: 0.8 })
  const metal = new THREE.MeshStandardMaterial({ color: '#8b93a3', roughness: 0.28, metalness: 0.95 })
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0a1420', roughness: 0.06, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 2.4 })
  const blue = new THREE.MeshStandardMaterial({ color: '#0b2b3a', emissive: '#22d3ee', emissiveIntensity: 1.8 })
  const gold = new THREE.MeshStandardMaterial({ color: '#c79a4b', roughness: 0.32, metalness: 0.9, bumpMap: bump, bumpScale: 3 })
  const glow = new THREE.MeshStandardMaterial({ color: '#0a1626', emissive: '#2a86ff', emissiveIntensity: 1 })
  const halo = canvas(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(235,246,255,1)'); g.addColorStop(0.18, 'rgba(120,190,255,.75)'); g.addColorStop(0.5, 'rgba(50,120,255,.2)'); g.addColorStop(1, 'rgba(30,80,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128) }), halos: THREE.Sprite[] = []
  const shine = (x: number, y: number, z: number, size: number): void => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); h.position.set(x, y, z); h.userData.size = size; group.add(h); halos.push(h) }
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; group.add(o); return o }

  // Casco, quilla y cubierta.
  add(loft([{ z: -9.4, w: 0.12, h: 0.06, y: -0.35 }, { z: -8.6, w: 0.75, h: 0.3, y: -0.3 }, { z: -6.4, w: 1.55, h: 0.78, y: -0.1, n: 2.6 }, { z: -3, w: 2.05, h: 1.18, y: 0.05, n: 3 }, { z: 1.5, w: 2.25, h: 1.32, y: 0.1, n: 3.4 }, { z: 5, w: 1.95, h: 1.2, y: 0.12, n: 3.2 }, { z: 6.6, w: 1.5, h: 0.95, y: 0.12, n: 2.8 }], 60, 56), hull)
  add(loft([{ z: -7.4, w: 0.3, h: 0.1 }, { z: -4, w: 1.15, h: 0.42 }, { z: 2, w: 1.35, h: 0.55 }, { z: 6, w: 0.9, h: 0.4 }], 30, 28), dark, 0, -0.95, 0)
  add(loft([{ z: -2.4, w: 0.55, h: 0.12 }, { z: -0.6, w: 0.95, h: 0.42 }, { z: 3.4, w: 0.95, h: 0.5 }, { z: 6.2, w: 0.45, h: 0.3 }], 30, 28), dark, 0, 1.25, 0)
  // Cúpula de la cabina, con sus marcos.
  const canopy = loft([{ z: -7.3, w: 0.2, h: 0.05 }, { z: -6.3, w: 0.85, h: 0.5 }, { z: -4.9, w: 1.12, h: 0.84 }, { z: -3.4, w: 1.05, h: 0.82 }, { z: -2.2, w: 0.6, h: 0.35 }], 36, 40)
  add(canopy, glass, 0, 0.5, 0)
  for (const z of [-6.1, -4.9, -3.6]) { const k = z === -4.9 ? 1 : z > -4 ? 0.95 : 0.79; add(new THREE.TorusGeometry(1.13 * k, 0.045, 8, 40, Math.PI), metal, 0, 0.5, z).scale.set(1, 0.76 * (z < -6 ? 0.86 : 1), 1) }
  add(new THREE.CapsuleGeometry(0.04, 3.6, 4, 8), metal, 0, 1.33, -4.4, Math.PI / 2)

  // Alas en flecha con góndolas.
  const wing = new THREE.Shape([new THREE.Vector2(0, -2.6), new THREE.Vector2(3.9, 0.7), new THREE.Vector2(3.9, 3), new THREE.Vector2(0, 3.6)])
  const slab = new THREE.ExtrudeGeometry(wing, { depth: 0.12, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.1, bevelSegments: 3 })
  { const u = slab.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 5, u.getY(i) / 5) }
  slab.rotateX(Math.PI / 2)
  const flames: ShipModel['flames'] = [], lights: ShipModel['lights'] = []
  for (const s of [-1, 1]) {
    const w = add(slab, hull, 1.7 * s, 0.12, 1.4); w.scale.x = s; w.rotation.z = s * -0.09; (w.material as THREE.Material).side = THREE.DoubleSide
    const x = 5.7 * s, y = -0.35
    add(loft([{ z: -1.9, w: 0.52, h: 0.52 }, { z: -1.2, w: 0.72, h: 0.72 }, { z: 1.8, w: 0.82, h: 0.82 }, { z: 4.6, w: 0.7, h: 0.7 }, { z: 5.3, w: 0.56, h: 0.56 }], 30, 32), hull, x, y, 0.8)
    add(new THREE.TorusGeometry(0.5, 0.09, 12, 36), metal, x, y, -1.12)
    add(new THREE.SphereGeometry(0.44, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), dark, x, y, -1.05, -Math.PI / 2)
    add(new THREE.TorusGeometry(0.79, 0.035, 8, 48), blue, x, y, 0.6)
    add(new THREE.CylinderGeometry(0.42, 0.62, 0.95, 32, 1, true), metal, x, y, 6.4, -Math.PI / 2).material = new THREE.MeshStandardMaterial({ color: '#6d7482', roughness: 0.35, metalness: 0.95, side: THREE.DoubleSide })
    add(new THREE.CircleGeometry(0.44, 32), glow, x, y, 6.15)
    const f = flame(9, 0.52, '#4aa8ff'); f.position.set(x, y, 6.5); group.add(f); flames.push(f); shine(x, y, 6.9, 2.6)
    // Radiadores dorados, aletas y luces de posición.
    add(new THREE.BoxGeometry(2.3, 0.05, 1.5), gold, 3.5 * s, 0.36, 2.75, 0, 0, s * -0.09)
    add(new THREE.BoxGeometry(0.1, 2, 1.7), hull, 1.35 * s, 1.75, 5.1, -0.42, 0, s * -0.38)
    add(new THREE.BoxGeometry(0.115, 0.07, 1.5), blue, 1.73 * s, 2.62, 5.5, -0.42, 0, s * -0.38)
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshBasicMaterial({ color: s < 0 ? '#ff3b3b' : '#35ff7a' }))
    lamp.position.set(6.52 * s, y, 1.4); group.add(lamp); lights.push(lamp)
    add(new THREE.BoxGeometry(0.03, 0.05, 5.2), blue, 2.27 * s, 0.1, 0.9)
    for (const z of [-5.6, 4.6]) for (const u of [0.5, -0.35]) add(new THREE.CylinderGeometry(0.05, 0.09, 0.16, 12), metal, (z < 0 ? 1.68 : 2.05) * s, u, z, 0, 0, s * Math.PI / 2)
  }
  // Motor central, escotilla, antena y nombre.
  add(new THREE.CylinderGeometry(0.62, 0.95, 1, 36, 1, true), new THREE.MeshStandardMaterial({ color: '#6d7482', roughness: 0.35, metalness: 0.95, side: THREE.DoubleSide }), 0, 0.12, 6.95, -Math.PI / 2)
  add(new THREE.CircleGeometry(0.64, 36), glow, 0, 0.12, 6.62)
  const main = flame(13, 0.8, '#5cb6ff'); main.position.set(0, 0.12, 7); group.add(main); flames.push(main); shine(0, 0.12, 7.6, 4)
  add(new THREE.TorusGeometry(0.72, 0.09, 12, 40), metal, -2.24, HATCH.y, HATCH.z, 0, Math.PI / 2)
  add(new THREE.CircleGeometry(0.68, 40), new THREE.MeshStandardMaterial({ color: '#0d2233', emissive: '#a5f0fc', emissiveIntensity: 0.85 }), -2.27, HATCH.y, HATCH.z, 0, -Math.PI / 2)
  add(new THREE.CylinderGeometry(0.02, 0.03, 1.3, 8), metal, 0.3, 2.2, 1.2)
  add(new THREE.SphereGeometry(0.32, 24, 12, 0, Math.PI * 2, 0, 1.1), metal, -0.35, 1.95, 2.3, 0.5)
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); beacon.position.set(0.3, 2.88, 1.2); group.add(beacon); lights.push(beacon)
  const name = canvas(512, 96, (c) => { c.font = '600 76px "Space Grotesk", sans-serif'; c.fillStyle = '#1c2740'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '18px'; c.fillText('ORBITA', 265, 52) })
  const decal = new THREE.MeshStandardMaterial({ map: name, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -4 })
  for (const s of [-1, 1]) { const d = add(new THREE.PlaneGeometry(2.2, 0.42), decal, 2.16 * s, 0.42, -1.9, 0, (s * Math.PI) / 2 + 0.03); d.castShadow = false }
  return { group, flames, lights, glow, halos }
}

/** Forma del tablero: radio y altura de su perfil, de lejos a cerca del piloto. */
const LIP: readonly (readonly [number, number])[] = [[1.42, -0.5], [1.34, -0.285], [1.28, -0.268], [1.225, -0.276], [1.2, -0.292], [0.985, -0.425], [0.96, -0.45], [0.9, -0.7]]
const around = (r: number, y: number, deg: number): THREE.Vector3 => { const a = (deg * Math.PI) / 180; return new THREE.Vector3(Math.sin(a) * r, y, -Math.cos(a) * r) }
function sweep(profile: readonly (readonly [number, number])[], from: number, to: number, steps: number): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], index: number[] = [], n = profile.length
  for (let i = 0; i <= steps; i++) profile.forEach(([r, y], j) => { const p = around(r, y, from + ((to - from) * i) / steps); pos.push(p.x, p.y, p.z); uv.push(i / steps, 1 - j / (n - 1)); if (i < steps && j < n - 1) { const k = i * n + j; index.push(k, k + 1, k + n, k + n, k + 1, k + n + 1) } })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index)
  const flat = g.toNonIndexed(); flat.computeVertexNormals()
  return flat
}
/** Cabina vista desde el asiento, con el ojo en el origen. Las tres pantallas comparten un lienzo. */
export function makeCockpit(screens: THREE.Texture): { group: THREE.Group; dash: THREE.Group } {
  const group = new THREE.Group(), dash = new THREE.Group()
  const shell = new THREE.MeshStandardMaterial({ color: '#141a26', roughness: 0.62, metalness: 0.35, side: THREE.DoubleSide }), frame = new THREE.MeshStandardMaterial({ color: '#2a3242', roughness: 0.4, metalness: 0.7 })
  const strip = new THREE.MeshBasicMaterial({ color: '#22b8d4' }), soft = new THREE.MeshBasicMaterial({ color: '#5a4bb0' })
  const board = new THREE.Mesh(sweep(LIP, -88, 88, 80), shell); board.receiveShadow = true; dash.add(board)
  dash.add(new THREE.Mesh(sweep([[1.232, -0.2725], [1.226, -0.2735]], -80, 80, 80), strip))
  dash.add(new THREE.Mesh(sweep([[0.977, -0.4262], [0.973, -0.43]], -80, 80, 80), soft))
  const screen = new THREE.MeshBasicMaterial({ map: screens, toneMapped: false })
  ;[[-34, -12.6], [-10.8, 10.8], [12.6, 34]].forEach(([f, t], i) => {
    const g = sweep([[1.188, -0.2955], [0.998, -0.413]], f!, t!, 16), u = g.attributes.uv as THREE.BufferAttribute
    for (let k = 0; k < u.count; k++) u.setX(k, (i + u.getX(k)) / 3)
    dash.add(new THREE.Mesh(g, screen))
    const edge = new THREE.Mesh(sweep([[1.194, -0.2935], [0.99, -0.4195]], f! - 0.5, t! + 0.5, 16), frame); edge.position.y = -0.0012; dash.add(edge)
  })
  // Marcos de la cúpula: dos montantes que se juntan arriba y un arco sobre la cabeza.
  const tube = (pts: THREE.Vector3[], r: number, m: THREE.Material): void => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 10); const o = new THREE.Mesh(g, m); o.castShadow = true; group.add(o) }
  for (const s of [-1, 1]) {
    tube([around(1.36, -0.36, 41 * s), around(1.3, 0.08, 39 * s), around(1.2, 0.42, 31 * s), around(1.02, 0.72, 17 * s), new THREE.Vector3(0.12 * s, 0.86, -0.7)], 0.026, frame)
    tube([around(1.345, -0.3, 39.9 * s), around(1.285, 0.08, 37.9 * s), around(1.185, 0.42, 29.9 * s), around(1.005, 0.72, 16 * s)], 0.0035, strip)
    tube([around(1.36, -0.36, 78 * s), around(1.25, 0.25, 74 * s), around(0.95, 0.75, 60 * s)], 0.03, frame)
  }
  group.add(dash)
  return { group, dash }
}

export interface SuitModel { group: THREE.Group; limbs: THREE.Group[]; jets: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] }
/** Astronauta de cuerpo entero, con mochila propulsora. Mira a −Z y el origen está en el pecho. */
export function makeSuit(): SuitModel {
  const group = new THREE.Group(), r = dice(3)
  const folds = canvas(256, 256, (c) => { c.fillStyle = '#888'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(${r() < 0.5 ? '40,40,40' : '220,220,220'},.25)`; c.lineWidth = 2 + r() * 6; c.beginPath(); const y = r() * 256; c.moveTo(-10, y); c.quadraticCurveTo(128, y + (r() - 0.5) * 60, 266, y + (r() - 0.5) * 30); c.stroke() } }, false)
  const cloth = new THREE.MeshStandardMaterial({ color: '#c3c7ce', roughness: 0.85, bumpMap: folds, bumpScale: 2.2 }), grey = new THREE.MeshStandardMaterial({ color: '#8d95a3', roughness: 0.6, metalness: 0.3 }), red = new THREE.MeshStandardMaterial({ color: '#b3392f', roughness: 0.8 })
  const visor = new THREE.MeshPhysicalMaterial({ color: '#c98f2e', roughness: 0.08, metalness: 0.95, clearcoat: 1, envMapIntensity: 2 }), dark = new THREE.MeshStandardMaterial({ color: '#2b3140', roughness: 0.6 })
  const put = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; parent.add(o); return o }
  const torso = loft([{ z: -0.36, w: 0.2, h: 0.14, n: 2.6 }, { z: -0.24, w: 0.235, h: 0.165, n: 2.6 }, { z: 0.02, w: 0.265, h: 0.185, n: 2.8 }, { z: 0.2, w: 0.25, h: 0.175, n: 2.6 }, { z: 0.29, w: 0.15, h: 0.13 }], 24, 32)
  torso.rotateX(-Math.PI / 2)
  put(group, torso, cloth)
  put(group, new THREE.SphereGeometry(0.175, 40, 28), cloth, 0, 0.42, 0)
  const face = put(group, new THREE.SphereGeometry(0.168, 40, 28, Math.PI * 1.13, Math.PI * 0.74, 0.7, 1.35), visor, 0, 0.42, -0.012); face.scale.set(1.04, 1, 1.08)
  put(group, new THREE.TorusGeometry(0.135, 0.022, 10, 36), grey, 0, 0.285, 0, Math.PI / 2)
  put(group, new THREE.BoxGeometry(0.24, 0.15, 0.09), grey, 0, 0.03, -0.2)
  for (const x of [-0.07, 0, 0.07]) put(group, new THREE.CylinderGeometry(0.014, 0.014, 0.03, 12), x ? dark : red, x, 0.05, -0.25, Math.PI / 2)
  const pack = loft([{ z: -0.42, w: 0.2, h: 0.1, n: 4 }, { z: -0.36, w: 0.25, h: 0.14, n: 5 }, { z: 0.32, w: 0.25, h: 0.14, n: 5 }, { z: 0.4, w: 0.2, h: 0.1, n: 4 }], 16, 32); pack.rotateX(-Math.PI / 2)
  put(group, pack, cloth, 0, 0.05, 0.3)
  put(group, new THREE.BoxGeometry(0.34, 0.05, 0.02), red, 0, 0.27, 0.445)
  const jets: SuitModel['jets'] = []
  for (const s of [-1, 1]) for (const y of [0.34, -0.3]) { put(group, new THREE.CylinderGeometry(0.028, 0.04, 0.06, 12), dark, 0.23 * s, y, 0.44, Math.PI / 2); const f = flame(0.75, 0.05, '#dbeafe'); f.position.set(0.23 * s, y, 0.47); group.add(f); jets.push(f) }
  // Brazos y piernas medio doblados, como flota un cuerpo relajado.
  const limbs: THREE.Group[] = [], limb = (x: number, y: number, z: number, rx: number, rz: number, a: number, b: number, w: number, bend: number, foot: boolean): void => {
    const top = new THREE.Group(), low = new THREE.Group()
    top.position.set(x, y, z); top.rotation.set(rx, 0, rz); group.add(top); limbs.push(top)
    put(top, new THREE.SphereGeometry(w * 1.12, 20, 14), cloth)
    put(top, new THREE.CapsuleGeometry(w, a - w, 6, 18), cloth, 0, -a / 2, 0)
    low.position.y = -a; low.rotation.x = bend; top.add(low)
    put(low, new THREE.SphereGeometry(w * 1.02, 18, 12), cloth)
    put(low, new THREE.CapsuleGeometry(w * 0.86, b - w, 6, 18), cloth, 0, -b / 2, 0)
    put(low, new THREE.TorusGeometry(w * 0.8, 0.014, 8, 24), foot ? grey : red, 0, -b + 0.01, 0, Math.PI / 2)
    if (foot) { const g = loft([{ z: -0.17, w: 0.05, h: 0.035 }, { z: -0.08, w: 0.07, h: 0.055 }, { z: 0.06, w: 0.065, h: 0.075 }, { z: 0.1, w: 0.04, h: 0.05 }], 12, 18); put(low, g, grey, 0, -b - 0.05, -0.02) }
    else { put(low, new THREE.SphereGeometry(w * 0.9, 16, 12), grey, 0, -b - 0.045, -0.01).scale.set(0.8, 1.15, 0.7); put(low, new THREE.CapsuleGeometry(0.016, 0.05, 4, 8), grey, foot ? 0 : -Math.sign(x) * 0.045, -b - 0.03, -0.03, 0.5, 0, Math.sign(x) * -0.6) }
  }
  for (const s of [-1, 1]) { limb(0.29 * s, 0.19, 0, 0.55, 0.42 * s, 0.31, 0.29, 0.078, 0.95, false); limb(0.12 * s, -0.36, 0, 0.5, 0.1 * s, 0.42, 0.4, 0.098, -0.85, true) }
  return { group, limbs, jets }
}
