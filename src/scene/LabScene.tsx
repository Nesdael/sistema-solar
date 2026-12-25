/** Escena del laboratorio: lienzo propio, sin nada en común con la simulación principal. */
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import type { Vec3 } from '@/astronomy/constants'
import { accelerations, G, hostOf } from '@/astronomy/gravity'
import { zoneOf } from '@/data/maker'
import type { LabBody } from '@/data/whatIf'
import { bodies, drawRadius, focusAt, lab, tickLab, useLab } from '@/engine/lab'
import { rng } from '@/engine/cosmosGen'
import { loadTexture, TIERS } from '@/engine/textures'
import { useApp } from '@/store/useApp'
import RELIEF from '@/data/relief.json'
import { NOISE } from './shaders/common'
import { AIR_FRAG, GLOBE_FRAG, MADE_FRAG, RING_FRAG, RING_VERT } from './shaders/lab'

const VERT = /* glsl */ `varying vec3 vN;varying vec3 vL;varying vec3 vW;varying vec2 vUv;void main(){vUv=uv;vL=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
/** Planetas y estrellas. `uLight`: dirección hacia cada estrella e intensidad. */
const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMap;uniform float uHas;uniform float uStar;uniform float uGas;uniform vec3 uColor;uniform vec4 uLight[4];uniform vec3 uTint[4];uniform vec3 uCamW;uniform float uTime;uniform float uSeed;
varying vec3 vN;varying vec3 vL;varying vec3 vW;varying vec2 vUv;
${NOISE}
void main(){
  vec3 N=normalize(vN),V=normalize(uCamW-vW);float m=max(dot(N,V),0.);vec3 c=uColor;
  if(uHas>.5)c=texture2D(uMap,vUv).rgb;
  else if(uGas>.5){float y=vL.y*7.+snoise(vec3(vL.x*2.,vL.y*6.,vL.z*2.)+uSeed)*.5;c*=.72+.35*sin(y*2.4+uSeed)+.12*sin(y*6.1);}
  else{float n=snoise(vL*2.2+uSeed)*.5+snoise(vL*5.+uSeed)*.3+snoise(vL*12.+uSeed)*.2;c*=.8+.45*n;}
  if(uStar>.5){
    float g=uHas>.5?dot(c,vec3(.4)):.62+.2*snoise(vL*9.+uTime*.06)+.12*snoise(vL*22.-uTime*.1);
    c=uColor*(.3+.95*g)*(.35+.65*sqrt(m))*1.25;
  }else{
    vec3 l=vec3(.055,.06,.075);for(int i=0;i<4;i++)l+=uTint[i]*uLight[i].w*max(dot(N,uLight[i].xyz),0.);
    c=c*l*1.35+vec3(.16,.24,.4)*pow(1.-m,3.5)*(.16+.5*dot(l,vec3(.33)));
  }
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`
/** Resplandor de una estrella o borde de un agujero negro: un plano de cara a la cámara. */
const GLOW = /* glsl */ `precision highp float;uniform vec3 uColor;uniform float uHole;uniform float uSize;varying vec2 vUv;
void main(){vec2 q=(vUv*2.-1.)*uSize;float r=length(q),a;vec3 c=uColor;
  if(uHole>.5){a=exp(-pow((r-1.32)/.1,2.))*1.1+.25*exp(-max(0.,r-1.3)*2.2)*step(1.,r);c=vec3(1.,.72,.42);}
  else a=step(1.,r)*(.42*exp(-(r-1.)*3.2)+.09*exp(-(r-1.)*.9));
  a*=smoothstep(uSize,uSize*.55,r);gl_FragColor=vec4(c*a,1.);
  #include <colorspace_fragment>
}`
const ZONE = /* glsl */ `precision highp float;uniform float uIn;varying vec2 vUv;void main(){float r=length(vUv*2.-1.);float a=smoothstep(uIn-.02,uIn+.02,r)*smoothstep(1.,.96,r);if(a<.01)discard;gl_FragColor=vec4(.16,.75,.42,a*.13);}`
const FLAT = /* glsl */ `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`

/** Muchos segmentos en una sola llamada de dibujo, reescritos en cada fotograma. */
class Lines {
  readonly mesh: LineSegments2
  private n = 0
  private readonly pos: THREE.InstancedInterleavedBuffer
  private readonly col: THREE.InstancedInterleavedBuffer
  constructor(private readonly max: number, width: number) {
    const g = new LineSegmentsGeometry()
    g.setPositions(new Float32Array(max * 6)); g.setColors(new Float32Array(max * 6))
    this.pos = (g.attributes.instanceStart as THREE.InterleavedBufferAttribute).data as THREE.InstancedInterleavedBuffer
    this.col = (g.attributes.instanceColorStart as THREE.InterleavedBufferAttribute).data as THREE.InstancedInterleavedBuffer
    this.mesh = new LineSegments2(g, new LineMaterial({ linewidth: width, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    this.mesh.frustumCulled = false
  }
  begin(): void { this.n = 0 }
  /** De `a` a `b`, con el color multiplicado por la fuerza de cada extremo. */
  seg(ax: number, ay: number, az: number, bx: number, by: number, bz: number, c: THREE.Color, ka: number, kb: number): void {
    if (this.n >= this.max) return
    const i = this.n++ * 6, p = this.pos.array as Float32Array, k = this.col.array as Float32Array
    p[i] = ax; p[i + 1] = az; p[i + 2] = -ay; p[i + 3] = bx; p[i + 4] = bz; p[i + 5] = -by
    k[i] = c.r * ka; k[i + 1] = c.g * ka; k[i + 2] = c.b * ka; k[i + 3] = c.r * kb; k[i + 4] = c.g * kb; k[i + 5] = c.b * kb
  }
  end(): void {
    this.mesh.geometry.instanceCount = this.n
    this.mesh.visible = this.n > 0
    this.pos.needsUpdate = this.col.needsUpdate = true
  }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.material.dispose() }
}

/** Color aproximado de un cuerpo negro. */
export function heatColor(k: number, out = new THREE.Color()): THREE.Color {
  const t = Math.max(1000, Math.min(40000, k)) / 100
  const r = t <= 66 ? 255 : 329.7 * (t - 60) ** -0.1332, g = t <= 66 ? 99.47 * Math.log(t) - 161.1 : 288.1 * (t - 60) ** -0.0755, b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(t - 10) - 305
  const c = (v: number): number => Math.max(0, Math.min(255, v)) / 255
  return out.setRGB(c(r), c(g), c(b), THREE.SRGBColorSpace)
}

interface View { /** Giro acumulado, en vueltas. */ turn: number; ring: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null; mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; glow: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null; look: string; map: string | undefined }
/** Etiquetas en HTML: la interfaz las crea y la escena las coloca. */
export const labTags = new Map<string, HTMLElement>()
/** Dónde está cada cuerpo en la pantalla, para elegirlo con un toque. */
export const labScreen = new Map<string, { x: number; y: number; r: number }>()

const CYAN = new THREE.Color('#22d3ee'), AMBER = new THREE.Color('#ffb84d'), WHITE = new THREE.Color('#ffffff')

const flag = (b: LabBody): string => (b.world ? `mundo${b.world.made ? '-hecho' : ''}${b.world.ring ? '-anillo' : ''}` : b.look)
function Stage() {
  const lite = useApp((s) => s.resolved === 'minimal' || s.resolved === 'low')
  const scene = useThree((s) => s.scene)
  const v = useMemo(() => {
    const root = new THREE.Group(), sphere = new THREE.SphereGeometry(1, lite ? 32 : 64, lite ? 20 : 40), plane = new THREE.PlaneGeometry(2, 2)
    const trails = new Lines(9000, 1.6), future = new Lines(4000, 1.4), arrows = new Lines(400, 2.2)
    root.add(trails.mesh, future.mesh, arrows.mesh)
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), new THREE.MeshBasicMaterial({ color: '#000', side: THREE.BackSide, depthWrite: false }))
    sky.renderOrder = -1
    const zone = new THREE.Mesh(plane, new THREE.ShaderMaterial({ vertexShader: FLAT, fragmentShader: ZONE, uniforms: { uIn: { value: 0.5 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide }))
    zone.rotation.x = -Math.PI / 2
    // Estrellas de fondo: un cielo cualquiera, no el real.
    const n = lite ? 1200 : 3000, at = new Float32Array(n * 3), tone = new Float32Array(n * 3), c = new THREE.Color(), rnd = rng(17)
    for (let i = 0; i < n; i++) { const z = rnd() * 2 - 1, a = rnd() * 6.2832, r = Math.sqrt(1 - z * z) * 380; at.set([Math.cos(a) * r, z * 380, Math.sin(a) * r], i * 3); heatColor(3500 + rnd() ** 2 * 9000, c).multiplyScalar(0.12 + 0.88 * rnd() ** 7); tone.set([c.r, c.g, c.b], i * 3) }
    const dots = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3)).setAttribute('color', new THREE.BufferAttribute(tone, 3)), new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    dots.frustumCulled = false
    root.add(sky, dots, zone)
    return { root, dots, sphere, plane, trails, future, arrows, sky, zone, views: new Map<string, View>(), maps: new Map<string, THREE.Texture | null>(), dead: false, acc: new Float64Array(600), f: [0, 0, 0] as Vec3, q: new THREE.Quaternion(), tilt: new THREE.Quaternion(), p: new THREE.Vector3() }
  }, [lite])
  useEffect(() => {
    v.dead = false
    void loadTexture(`${import.meta.env.BASE_URL}textures/milky_way_2k.webp`).then((t) => { if (v.dead) { t.dispose(); return } v.sky.material.map = t; v.sky.material.color.set('#3f434d'); v.sky.material.needsUpdate = true }).catch(() => undefined)
    scene.add(v.root)
    return () => {
      v.dead = true
      scene.remove(v.root)
      for (const l of [v.trails, v.future, v.arrows]) l.dispose()
      for (const x of v.views.values()) { x.mesh.material.dispose(); x.glow?.material.dispose(); x.ring?.geometry.dispose(); x.ring?.material.dispose() }
      for (const t of v.maps.values()) t?.dispose()
      v.views.clear(); v.maps.clear(); v.sphere.dispose(); v.plane.dispose(); v.sky.geometry.dispose(); v.sky.material.map?.dispose(); v.sky.material.dispose(); v.zone.material.dispose(); v.dots.geometry.dispose(); v.dots.material.dispose()
    }
  }, [v, scene])

  const texture = (name: string): THREE.Texture | null => {
    const t = v.maps.get(name)
    if (t !== undefined) return t
    v.maps.set(name, null)
    void loadTexture(`${import.meta.env.BASE_URL}textures/${name}_${(TIERS[name]?.[lite ? 0 : 1] ?? 1024) / 1024}k.webp`, name.endsWith('_height') || name.endsWith('_specular'), undefined, name.endsWith('_height') ? THREE.RedFormat : THREE.RGBAFormat).then((x) => { if (v.dead) x.dispose(); else v.maps.set(name, x) }).catch(() => undefined)
    return null
  }
  const viewOf = (b: LabBody): View => {
    const old = v.views.get(b.id)
    if (old && old.look === flag(b) && old.map === b.map) return old
    if (old) { v.root.remove(old.mesh); old.mesh.material.dispose(); if (old.glow) { v.root.remove(old.glow); old.glow.material.dispose() } if (old.ring) { v.root.remove(old.ring); old.ring.geometry.dispose(); old.ring.material.dispose() } }
    let seed = 0
    for (const c of b.id) seed = (seed * 31 + c.charCodeAt(0)) % 997
    const w = b.world, V3 = (): { value: THREE.Vector3 } => ({ value: new THREE.Vector3() })
    if (w) {
      const mars = b.id === 'mars', km = mars ? 3389.5 : 6371, rel = RELIEF[mars ? 'mars' : 'earth']
      const uniforms = { uMap: { value: null }, uMask: { value: null }, uHeight: { value: null }, uHas: { value: 0 }, uMars: { value: mars ? 1 : 0 }, uSpan: { value: new THREE.Vector2(rel.low * km, rel.high * km) }, uRing: { value: new THREE.Vector2() }, uSea: { value: 0 }, uStill: { value: new THREE.Vector2() }, uDry: { value: 0 }, uHeat: { value: 0 }, uAir: { value: 1 }, uSun: V3(), uTone: { value: new THREE.Color(1, 1, 1) }, uAxis: V3(), uCamW: V3(), uCamD: V3(), uUnit: { value: 1 }, uSunV: V3(), uColor: { value: new THREE.Color(mars ? '#c98d63' : '#4f8dff') }, uBody: { value: new THREE.Color() }, uWater: { value: new THREE.Color() }, uGas: { value: 0 }, uIce: { value: 0 }, uSeed: { value: 0 }, uLevel: { value: 0 }, uTime: { value: 0 }, uLight: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uTint: { value: [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0)) } }
      const mesh = new THREE.Mesh(v.sphere, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: w.made ? MADE_FRAG : GLOBE_FRAG, uniforms })), glow = new THREE.Mesh(v.plane, new THREE.ShaderMaterial({ vertexShader: FLAT, fragmentShader: AIR_FRAG, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
      const ring = w.ring ? new THREE.Mesh(new THREE.RingGeometry(1, 3, 128, 1), new THREE.ShaderMaterial({ vertexShader: RING_VERT, fragmentShader: RING_FRAG, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide })) : null
      mesh.frustumCulled = glow.frustumCulled = false
      v.root.add(mesh, glow)
      if (ring) { ring.frustumCulled = false; ring.renderOrder = 1; v.root.add(ring) }
      const x: View = { mesh, glow, ring, look: flag(b), map: b.map, turn: 0 }
      v.views.set(b.id, x)
      return x
    }
    const mesh = new THREE.Mesh(v.sphere, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uMap: { value: null }, uHas: { value: 0 }, uStar: { value: b.look === 'star' ? 1 : 0 }, uGas: { value: b.look === 'gas' ? 1 : 0 }, uColor: { value: new THREE.Color(b.color) }, uLight: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uTint: { value: [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0)) }, uCamW: { value: new THREE.Vector3() }, uTime: { value: 0 }, uSeed: { value: seed } } }))
    mesh.frustumCulled = false
    const bright = b.look === 'star' || b.look === 'hole'
    const glow = bright ? new THREE.Mesh(v.plane, new THREE.ShaderMaterial({ vertexShader: FLAT, fragmentShader: GLOW, uniforms: { uColor: { value: new THREE.Color() }, uHole: { value: b.look === 'hole' ? 1 : 0 }, uSize: { value: 6 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })) : null
    v.root.add(mesh)
    if (glow) { glow.frustumCulled = false; v.root.add(glow) }
    const x: View = { mesh, glow, ring: null, look: flag(b), map: b.map, turn: 0 }
    v.views.set(b.id, x)
    return x
  }

  /** Apunta dónde cae un cuerpo en la pantalla. */
  const place = (b: LabBody, x: View, r: number, cam: THREE.PerspectiveCamera, size: { width: number; height: number }): void => {
    v.p.copy(x.mesh.position).project(cam)
    const px = ((r / Math.max(0.05, cam.position.distanceTo(x.mesh.position))) * size.height) / (2 * Math.tan((cam.fov * Math.PI) / 360))
    if (v.p.z < 1) labScreen.set(b.id, { x: (v.p.x * 0.5 + 0.5) * size.width, y: (0.5 - v.p.y * 0.5) * size.height, r: px }); else labScreen.delete(b.id)
  }
  /** Luz que le llega a un cuerpo de cada estrella. */
  const shine = (b: LabBody, u: Record<string, THREE.IUniform>, suns: readonly LabBody[]): void => {
    suns.forEach((q, i) => {
      const dx = q.p[0] - b.p[0], dy = q.p[1] - b.p[1], dz = q.p[2] - b.p[2], d = Math.hypot(dx, dy, dz) || 1
      // Se suaviza la caída con la distancia: si no, los planetas lejanos no se verían.
      ;(u.uLight!.value as THREE.Vector4[])[i]!.set(dx / d, dz / d, -dy / d, Math.min(1.5, (q.lum / (d * d)) ** 0.12))
      heatColor(q.temp, (u.uTint!.value as THREE.Color[])[i])
    })
    for (let i = suns.length; i < 4; i++) (u.uLight!.value as THREE.Vector4[])[i]!.set(0, 1, 0, 0)
  }
  /** Un mundo visto de cerca: mar, anillo, luz y aire. */
  const world = (b: LabBody, x: View, r: number, sun: LabBody | undefined, cam: THREE.PerspectiveCamera): void => {
    const u = x.mesh.material.uniforms, w = b.world!, at = <T,>(k: string): T => u[k]!.value as T
    if (w.made) {
      const k = w.made, q = Math.min(0.999, Math.max(0.001, k.sea)), g = Math.sqrt(-2 * Math.log(q < 0.5 ? q : 1 - q))
      at<THREE.Color>('uBody').set(b.color); at<THREE.Color>('uWater').set(k.seaColor)
      // El aire azulea sobre el agua; sin ella, toma el color del suelo.
      at<THREE.Color>('uColor').set(k.sea > 0 ? '#5f9bff' : b.color).lerp(WHITE, 0.25)
      u.uGas!.value = k.gas ? 1 : 0; u.uIce!.value = k.ice; u.uSeed!.value = (k.seed % 997) * 0.37
      // Altura del agua para cubrir esa parte: el relieve generado sigue más o menos una campana.
      u.uLevel!.value = k.sea <= 0 ? -9 : k.sea >= 1 ? 9 : 0.215 * (q < 0.5 ? -1 : 1) * (g - (2.30753 + 0.27061 * g) / (1 + 0.99229 * g + 0.04481 * g * g))
    } else {
      u.uMask!.value = b.id === 'mars' ? null : texture('earth_specular')
      u.uHeight!.value = texture(`${b.map}_height`)
    }
    at<THREE.Vector2>('uRing').set(w.ring?.[0] ?? 0, w.ring?.[1] ?? 0)
    u.uSea!.value = w.sea ?? -99
    u.uDry!.value = w.still ? 1 : 0
    if (w.still) at<THREE.Vector2>('uStill').set(w.still[0], w.still[1])
    u.uHeat!.value = w.heat ? 1 : 0
    u.uAir!.value = w.air ?? 1
    u.uUnit!.value = r
    const q = at<THREE.Vector3>('uSun')
    if (sun) { q.set(sun.p[0] - b.p[0], sun.p[2] - b.p[2], -(sun.p[1] - b.p[1])).normalize(); heatColor(sun.temp, at<THREE.Color>('uTone')) } else at<THREE.Color>('uTone').set(0, 0, 0)
    at<THREE.Vector3>('uAxis').set(0, 1, 0).applyQuaternion(v.tilt)
    at<THREE.Vector3>('uCamW').copy(cam.position)
    at<THREE.Vector3>('uCamD').copy(cam.position).sub(x.mesh.position)
    at<THREE.Vector3>('uSunV').copy(q).transformDirection(cam.matrixWorldInverse)
    x.glow!.position.copy(x.mesh.position); x.glow!.quaternion.copy(cam.quaternion); x.glow!.scale.setScalar(r * 1.6)
    if (x.ring) { x.ring.position.copy(x.mesh.position); x.ring.quaternion.copy(v.tilt).multiply(v.q.setFromAxisAngle(v.p.set(1, 0, 0), -Math.PI / 2)); x.ring.scale.setScalar(r) }
  }

  useFrame((st, raw) => {
    const dt = Math.min(raw, 0.1)
    tickLab(dt)
    const s = useLab.getState(), list = bodies(), c = lab.cam, inv = 1 / c.dist, f = focusAt(v.f), cam = st.camera as THREE.PerspectiveCamera, now = st.clock.elapsedTime
    // La cámara está siempre a una unidad de lo que mira: lo que cambia es la escala. Así no se pierde precisión.
    cam.position.set(Math.cos(c.pitch) * Math.cos(c.yaw), Math.sin(c.pitch), Math.cos(c.pitch) * Math.sin(c.yaw))
    cam.lookAt(0, 0, 0)
    cam.updateMatrixWorld()
    const suns = list.filter((b) => b.lum > 0).sort((a, b) => b.lum - a.lum).slice(0, 4), top = Math.max(1, st.size.width / st.size.height < 1 ? 1.6 : 1)
    const seen = new Set<string>()
    for (const b of list) {
      seen.add(b.id)
      const x = viewOf(b), u = x.mesh.material.uniforms, r = drawRadius(b, c.dist * top) * inv
      x.mesh.position.set((b.p[0] - f[0]) * inv, (b.p[2] - f[2]) * inv, -(b.p[1] - f[1]) * inv)
      x.mesh.scale.setScalar(r)
      v.tilt.setFromAxisAngle(v.p.set(1, 0, 0), (-b.tilt * Math.PI) / 180)
      // A velocidades altas el giro se limita: si no, parecería que parpadea.
      if (s.playing) x.turn += Math.max(-0.22 * dt, Math.min(0.22 * dt, (s.rate * dt * (s.back ? -1 : 1) * 24) / (b.spin || 24)))
      x.mesh.quaternion.copy(v.tilt).multiply(v.q.setFromAxisAngle(v.p.set(0, 1, 0), (x.turn % 1) * 2 * Math.PI))
      const map = b.map ? texture(b.map) : null
      u.uMap!.value = map
      u.uHas!.value = map ? 1 : 0
      if (b.world) { world(b, x, r, suns[0], cam); if (b.world.made) { u.uTime!.value = now; shine(b, u, suns) } place(b, x, r, cam, st.size); continue }
      u.uTime!.value = now
      ;(u.uCamW!.value as THREE.Vector3).copy(cam.position)
      if (b.look === 'star') heatColor(b.temp, u.uColor!.value as THREE.Color)
      else if (b.look === 'hole') (u.uColor!.value as THREE.Color).set('#000000')
      else (u.uColor!.value as THREE.Color).set(b.color)
      if (b.look === 'hole') u.uStar!.value = 1
      shine(b, u, suns)
      if (x.glow) {
        x.glow.position.copy(x.mesh.position)
        x.glow.quaternion.copy(cam.quaternion)
        x.glow.scale.setScalar(r * 6)
        heatColor(b.temp, x.glow.material.uniforms.uColor!.value as THREE.Color)
      }
      place(b, x, r, cam, st.size)
    }
    for (const [id, x] of v.views) if (!seen.has(id)) { v.root.remove(x.mesh); x.mesh.material.dispose(); if (x.glow) { v.root.remove(x.glow); x.glow.material.dispose() } if (x.ring) { v.root.remove(x.ring); x.ring.geometry.dispose(); x.ring.material.dispose() } v.views.delete(id); labScreen.delete(id) }

    // Estelas, respecto a lo que se mira.
    const color = new THREE.Color(), rel = s.focus !== 'center'
    v.trails.begin()
    if (s.trails) for (const b of list) {
      if (b.m === 0) continue
      if (b.look === 'star') heatColor(b.temp, color); else color.set(b.color)
      let px = 0, py = 0, pz = 0, open = false
      const n = lab.past.length
      for (let i = 0; i <= n; i++) {
        const snap = i < n ? lab.past[i]!.at : null, p = snap ? snap.get(b.id) : b.p, o = rel ? (snap ? snap.get(s.focus) : f) : null
        if (!p || (rel && !o)) { open = false; continue }
        const x = (p[0] - (o?.[0] ?? 0)) * inv, y = (p[1] - (o?.[1] ?? 0)) * inv, z = (p[2] - (o?.[2] ?? 0)) * inv
        if (open) v.trails.seg(px, py, pz, x, y, z, color, 0.75 * ((i - 1) / n) ** 1.5, 0.75 * (i / n) ** 1.5)
        px = x; py = y; pz = z; open = true
      }
    }
    // Colas de los cometas: apuntan al lado contrario de su estrella y crecen al acercarse.
    if (suns[0]) for (const b of list) {
      if (b.look !== 'comet') continue
      const q = suns[0], d = [b.p[0] - q.p[0], b.p[1] - q.p[1], b.p[2] - q.p[2]] as const, r = Math.hypot(...d) || 1, near = r / Math.sqrt(q.lum), k = Math.max(0, 1 - near / 5) ** 1.5
      if (k < 0.01) continue
      const len = (0.1 + 0.55 * k) * r * 0.6 * inv, x = (b.p[0] - f[0]) * inv, y = (b.p[1] - f[1]) * inv, z = (b.p[2] - f[2]) * inv, ux = d[0] / r, uy = d[1] / r, uz = d[2] / r
      color.set('#bfe6ff')
      for (let j = -3; j <= 3; j++) { const s = j * 0.045, X = ux - uy * s, Y = uy + ux * s, c1 = 0.75 * k * (1 - Math.abs(j) * 0.2); v.trails.seg(x, y, z, x + X * len * 0.4, y + Y * len * 0.4, z + uz * len * 0.4, color, c1, c1 * 0.45); v.trails.seg(x + X * len * 0.4, y + Y * len * 0.4, z + uz * len * 0.4, x + X * len, y + Y * len, z + uz * len, color, c1 * 0.45, 0) }
    }
    v.trails.end()
    // Predicción, a trazos.
    v.future.begin()
    if (lab.future) {
      const o = rel ? lab.future.get(s.focus) : undefined
      for (const b of list) {
        const p = lab.future.get(b.id)
        if (!p || (rel && !o)) continue
        color.set(b.look === 'star' ? '#ffe0b0' : b.color).lerp(WHITE, 0.35)
        for (let i = 0; i + 1 < p.length / 3; i += 2) {
          const at = (k: number, a: number): number => (p[k * 3 + a]! - (o ? o[k * 3 + a]! : 0)) * inv, x = at(i + 1, 0)
          if (Number.isNaN(x)) break
          const k = 0.6 * (1 - i / (p.length / 3))
          v.future.seg(at(i, 0), at(i, 1), at(i, 2), x, at(i + 1, 1), at(i + 1, 2), color, k, k)
        }
      }
    }
    v.future.end()
    // Flechas de velocidad y de fuerza.
    v.arrows.begin()
    const arrow = (b: LabBody, dx: number, dy: number, dz: number, size: number, col: THREE.Color): void => {
      const d = Math.hypot(dx, dy, dz)
      if (!d || !Number.isFinite(d)) return
      const x = (b.p[0] - f[0]) * inv, y = (b.p[1] - f[1]) * inv, z = (b.p[2] - f[2]) * inv, ux = dx / d, uy = dy / d, uz = dz / d, r = drawRadius(b, c.dist * top) * inv, L = r + size
      const X = x + ux * L, Y = y + uy * L, Z = z + uz * L, h = Math.min(0.018, size * 0.35)
      v.arrows.seg(x + ux * r, y + uy * r, z + uz * r, X, Y, Z, col, 0.55, 1)
      // Punta: dos trazos en el plano de la órbita.
      for (const k of [1, -1]) v.arrows.seg(X, Y, Z, X - (ux * 0.9 - k * uy * 0.45) * h, Y - (uy * 0.9 + k * ux * 0.45) * h, Z - uz * 0.9 * h, col, 1, 1)
    }
    if (s.vectors) {
      const o = list.find((b) => b.id === s.focus), sp = list.map((b) => Math.hypot(b.v[0] - (o?.v[0] ?? 0), b.v[1] - (o?.v[1] ?? 0), b.v[2] - (o?.v[2] ?? 0))), most = Math.max(...sp.filter((_, i) => list[i]!.m > 0), 1e-9)
      list.forEach((b, i) => { if (b.m > 0 || b.id === s.selected) arrow(b, b.v[0] - (o?.v[0] ?? 0), b.v[1] - (o?.v[1] ?? 0), b.v[2] - (o?.v[2] ?? 0), 0.13 * Math.sqrt(sp[i]! / most), CYAN) })
    }
    if (s.forces) {
      const me = list.find((b) => b.id === s.selected)
      if (me) {
        // De un cuerpo elegido se ve lo que tira cada uno de los demás.
        const pulls = list.filter((b) => b !== me && b.m > 0).map((b) => { const d = [b.p[0] - me.p[0], b.p[1] - me.p[1], b.p[2] - me.p[2]] as const, r = Math.hypot(...d); return { d, a: (G * b.m) / (r * r) } }).sort((a, b) => b.a - a.a).slice(0, 6)
        for (const q of pulls) arrow(me, q.d[0], q.d[1], q.d[2], 0.16 * Math.max(0.12, (q.a / pulls[0]!.a) ** 0.25), AMBER)
      } else {
        if (v.acc.length < list.length * 3) v.acc = new Float64Array(list.length * 3)
        accelerations(list, v.acc)
        const at = list.map((_, i) => Math.hypot(v.acc[i * 3]!, v.acc[i * 3 + 1]!, v.acc[i * 3 + 2]!)), most = Math.max(...at.filter((_, i) => list[i]!.m > 0), 1e-30)
        list.forEach((b, i) => { if (b.m > 0) arrow(b, v.acc[i * 3]!, v.acc[i * 3 + 1]!, v.acc[i * 3 + 2]!, 0.13 * Math.max(0.15, (at[i]! / most) ** 0.2), AMBER) })
      }
    }
    v.arrows.end()

    // Zona habitable, si hay una estrella y se ve desde lejos.
    const one = ['sun-mass', 'creator'].includes(lab.scenario.id) ? zoneOf(suns) : null
    // De cerca solo estorba.
    v.zone.visible = one !== null && c.dist > one.near * 0.25
    if (one && v.zone.visible) { const { near: a, far: z } = one; v.zone.position.set((one.p[0] - f[0]) * inv, (one.p[2] - f[2]) * inv, -(one.p[1] - f[1]) * inv); v.zone.scale.setScalar(z * inv); v.zone.material.uniforms.uIn!.value = a / z }

    // Nombres: primero los de más masa; los que chocarían con otro se esconden.
    const taken: { x: number; y: number; w: number }[] = [], order = [...list].sort((a, b) => (b.id === s.selected ? 1e9 : b.m) - (a.id === s.selected ? 1e9 : a.m))
    for (const b of order) {
      const el = labTags.get(b.id), at = labScreen.get(b.id)
      if (!el) continue
      const w = el.offsetWidth || 60, x = at ? at.x + at.r + 7 : -999, y = at ? at.y : -999, host = b.look === 'star' ? null : (hostOf(b, list) as LabBody | null), up = host ? labScreen.get(host.id) : null
      const near = at && up && host!.look !== 'star' && Math.hypot(at.x - up.x, at.y - up.y) < up.r + 12
      const ok = at !== undefined && !near && y > 60 && y < st.size.height - 40 && x > 0 && x < st.size.width && taken.every((t) => Math.abs(t.y - y) > 18 || x > t.x + t.w + 4 || x + w + 4 < t.x)
      if (ok) { taken.push({ x, y, w }); el.style.transform = `translate(${x.toFixed(1)}px,${(y - 11).toFixed(1)}px)` }
      el.style.opacity = ok ? '1' : '0'
      el.style.pointerEvents = ok ? 'auto' : 'none'
    }
  })
  return null
}

/** Deja sitio a los paneles: `side` y `foot` son la parte de la pantalla que tapan. */
function Offset({ side, foot }: { side: number; foot: number }) {
  const { camera, size } = useThree()
  useEffect(() => {
    const c = camera as THREE.PerspectiveCamera
    c.setViewOffset(size.width, size.height, (size.width * side) / 2, (size.height * foot) / 2, size.width, size.height)
    return () => c.clearViewOffset()
  }, [camera, size, side, foot])
  return null
}

export function LabScene({ side, foot, label }: { side: number; foot: number; label: string }) {
  const lite = useApp((s) => s.resolved === 'minimal' || s.resolved === 'low')
  return (
    <Canvas camera={{ fov: 45, near: 0.0008, far: 900, position: [1, 1, 1] }} dpr={[1, lite ? 1 : 1.75]} flat gl={{ antialias: !lite, powerPreference: 'high-performance' }} role="img" aria-label={label}>
      <Stage />
      <Offset side={side} foot={foot} />
    </Canvas>
  )
}
