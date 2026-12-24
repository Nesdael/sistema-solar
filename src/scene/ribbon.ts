import * as THREE from 'three'
import { ORBIT_FRAG, ORBIT_VERT } from './shaders/orbits'

/** Cinta de grosor constante en píxeles para trayectorias abiertas. `t` va de 0 a 1 según la longitud recorrida. */
export class Ribbon {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>
  /** Días de cada punto y fracción recorrida, para saber dónde está la nave. */
  private jd = new Float64Array(0)
  private t = new Float32Array(0)
  length = 0

  constructor(color: string) {
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
      vertexShader: ORBIT_VERT, fragmentShader: ORBIT_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(color) }, uHead: { value: 0 }, uOpacity: { value: 0 }, uNearFade: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uHalf: { value: 2 }, uWidth: { value: 0.6 }, uPix: { value: 1 },
        uBase: { value: 1 }, uPast: { value: 0 }, uFuture: { value: 0 }, uArrow: { value: 0 }, uArrows: { value: 8 }, uOpen: { value: 1 },
      },
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = -2
    this.mesh.visible = false
  }
  get ready(): boolean { return this.jd.length > 1 }
  get u(): Record<string, THREE.IUniform> { return this.mesh.material.uniforms }

  /** `pts`: tres coordenadas por punto; `jd`: su fecha. */
  set(pts: readonly number[], jd: readonly number[]): void {
    const n = jd.length, len = new Float64Array(n)
    for (let i = 1; i < n; i++) len[i] = len[i - 1]! + Math.hypot(pts[i * 3]! - pts[i * 3 - 3]!, pts[i * 3 + 1]! - pts[i * 3 - 2]!, pts[i * 3 + 2]! - pts[i * 3 - 1]!)
    this.length = len[n - 1]!
    this.jd = Float64Array.from(jd)
    this.t = Float32Array.from(len, (x) => x / this.length)
    // Un solo búfer sirve de punto anterior, actual y siguiente, leído con distinto desfase.
    const data = new Float32Array((n + 2) * 6), t = new Float32Array(n * 2), side = new Float32Array(n * 2), index = new Uint32Array((n - 1) * 6)
    for (let i = -1; i <= n; i++) {
      const j = Math.max(0, Math.min(n - 1, i)), o = (i + 1) * 6
      for (let c = 0; c < 3; c++) data[o + c] = data[o + 3 + c] = pts[j * 3 + c]!
    }
    for (let i = 0; i < n; i++) {
      t[i * 2] = t[i * 2 + 1] = this.t[i]!
      side[i * 2] = -1
      side[i * 2 + 1] = 1
      if (i < n - 1) index.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3], i * 6)
    }
    const g = new THREE.BufferGeometry(), b = new THREE.InterleavedBuffer(data, 3)
    g.setAttribute('aPrev', new THREE.InterleavedBufferAttribute(b, 3, 0))
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 6))
    g.setAttribute('aNext', new THREE.InterleavedBufferAttribute(b, 3, 12))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity)
    g.setAttribute('aT', new THREE.BufferAttribute(t, 1))
    g.setAttribute('aSide', new THREE.BufferAttribute(side, 1))
    g.setIndex(new THREE.BufferAttribute(index, 1))
    this.mesh.geometry.dispose()
    this.mesh.geometry = g
  }
  /** Fracción recorrida en una fecha. */
  at(jd: number): number {
    const a = this.jd, n = a.length
    if (jd <= a[0]!) return 0
    if (jd >= a[n - 1]!) return 1
    let lo = 0, hi = n - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (a[mid]! <= jd) lo = mid
      else hi = mid
    }
    return this.t[lo]! + ((this.t[hi]! - this.t[lo]!) * (jd - a[lo]!)) / (a[hi]! - a[lo]!)
  }
  dispose(): void {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}

const COS = Math.cos((2.5 * Math.PI) / 180)
/**
 * Muestrea una curva partiendo los tramos hasta que ningún giro pase de unos grados ni ninguno sea muy largo.
 * Los `force` primeros cortes se hacen siempre: una curva en S puede tener el punto medio alineado.
 */
export function trace(nodes: readonly number[], at: (jd: number) => readonly [number, number, number], depth: number, longest: number, force = 0): { pts: number[]; jd: number[] } {
  const pts: number[] = [], jd: number[] = []
  type P = readonly [number, number, number]
  const add = (t: number, p: P): void => { pts.push(p[0], p[1], p[2]); jd.push(t) }
  const split = (t0: number, a: P, t1: number, b: P, k: number): void => {
    const tm = (t0 + t1) / 2, m = at(tm)
    const ux = m[0] - a[0], uy = m[1] - a[1], uz = m[2] - a[2], vx = b[0] - m[0], vy = b[1] - m[1], vz = b[2] - m[2]
    const bend = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) > longest || (ux * vx + uy * vy + uz * vz) < COS * Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz)
    if (k > 0 && (bend || k > depth - force)) {
      split(t0, a, tm, m, k - 1)
      split(tm, m, t1, b, k - 1)
      return
    }
    add(tm, m)
    add(t1, b)
  }
  let p = at(nodes[0]!)
  add(nodes[0]!, p)
  for (let i = 1; i < nodes.length; i++) {
    const q = at(nodes[i]!)
    split(nodes[i - 1]!, p, nodes[i]!, q, depth)
    p = q
  }
  return { pts, jd }
}
