/**
 * Erupciones solares ocasionales: un arco de plasma que se eleva desde una región
 * activa y material expulsado. Es una representación artística, no un evento real.
 */
import * as THREE from 'three'
import type { QualityConfig } from '@/engine/quality'
import { EJECTA_FRAG, EJECTA_VERT, PROM_FRAG, PROM_VERT } from './shaders/space'

const DURATION = 17
const X = new THREE.Vector3(1, 0, 0)
const ease = THREE.MathUtils.smoothstep

/** Hebra del arco, con los pies en la superficie alrededor de +X. */
function strand(k: number): THREE.TubeGeometry {
  const w = 0.11 + k * 0.035, h = 0.24 + k * 0.075, tilt = (k - 1) * 0.16
  const side = new THREE.Vector3(0, Math.cos(tilt), Math.sin(tilt))
  const pts = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 23) * Math.PI
    return X.clone().addScaledVector(side, Math.cos(a) * w).normalize().multiplyScalar(0.99 + Math.sin(a) ** 0.8 * h)
  })
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.009 + k * 0.003, 6)
}

export class Eruption {
  readonly group = new THREE.Group()
  /** Dirección local de la región activa (xyz) e intensidad del fogonazo (w). */
  readonly flash = { value: new THREE.Vector4(1, 0, 0, 0) }
  private start = -Infinity
  private next = 0
  private wasNear = false
  private readonly grow = { value: 0 }
  private readonly power = { value: 0 }
  private readonly age = { value: 0 }
  private readonly px = { value: 1 }

  constructor(private readonly q: QualityConfig, time: { value: number }) {
    for (let k = 0; k < 3; k++) {
      this.group.add(new THREE.Mesh(strand(k), new THREE.ShaderMaterial({
        vertexShader: PROM_VERT, fragmentShader: PROM_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { uTime: time, uSeed: { value: 0.21 + k * 0.29 }, uGrow: this.grow, uPower: this.power },
      })))
    }
    const n = q.noiseOctaves > 3 ? 900 : 250
    const seeds = new Float32Array(n * 4).map(() => Math.random())
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    g.setAttribute('aRnd', new THREE.BufferAttribute(seeds, 4))
    this.group.add(new THREE.Points(g, new THREE.ShaderMaterial({
      vertexShader: EJECTA_VERT, fragmentShader: EJECTA_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uAge: this.age, uPx: this.px },
    })))
    this.group.visible = false
    for (const o of this.group.children) o.renderOrder = -4
  }

  /** Empieza ahora en una región activa visible. `view` es la dirección de la cámara en ejes del Sol. */
  begin(now: number, view: THREE.Vector3): void {
    const d = new THREE.Vector3()
    // Latitudes de las regiones activas y, a ser posible, cerca del borde: allí se aprecia el arco.
    for (let i = 0; i < 40; i++) {
      const lat = (0.12 + Math.random() * 0.4) * (Math.random() < 0.5 ? -1 : 1), lon = Math.random() * Math.PI * 2
      d.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon))
      const c = d.dot(view)
      if (c > 0.05 && c < 0.6) break
    }
    this.group.quaternion.setFromUnitVectors(X, d)
    this.flash.value.set(d.x, d.y, d.z, 0)
    this.start = now
    this.next = now + DURATION + 14 + Math.random() * 30
  }

  /** `size` es el diámetro aparente del Sol en alturas de pantalla. */
  update(now: number, near: boolean, size: number, view: THREE.Vector3): void {
    if (near && !this.wasNear) this.next = Math.max(this.next, now + 5)
    this.wasNear = near
    if (near && now >= this.next) this.begin(now, view)
    const t = (now - this.start) / DURATION
    this.group.visible = t < 1
    if (t >= 1) {
      this.flash.value.w = 0
      return
    }
    this.age.value = t
    this.px.value = this.q.dpr * THREE.MathUtils.clamp(size * 1.6, 0.25, 1.4)
    this.grow.value = 0.15 + 1.35 * (1 - (1 - t) ** 2.4)
    this.power.value = ease(t, 0, 0.1) * (1 - ease(t, 0.55, 0.98)) * 1.5
    this.flash.value.w = ease(t, 0, 0.05) * (1 - ease(t, 0.08, 0.5))
  }
}
