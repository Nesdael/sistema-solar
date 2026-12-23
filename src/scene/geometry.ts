import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const spheres = new Map<number, THREE.SphereGeometry>()
/** Esferas unidad compartidas por nivel de detalle. */
export function sphereLod(segments: number): THREE.SphereGeometry {
  const n = segments < 16 ? 24 : segments
  let g = spheres.get(n)
  if (!g) spheres.set(n, (g = new THREE.SphereGeometry(1, n, Math.round(n / 2))))
  return g
}

/** Segmentos de la malla de un cuerpo según los píxeles que ocupa. */
export const bodySegments = (px: number, max: number): number => (px > 420 ? max : px > 90 ? Math.min(64, max) : 24)

/** Roca irregular: icosaedro deformado con varias octavas senoidales. */
export function rockGeometry(seed: number, detail: number, rough = 0.32): THREE.BufferGeometry {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail)
  g.deleteAttribute('uv')
  g.deleteAttribute('normal')
  g = mergeVertices(g)
  const p = g.getAttribute('position') as THREE.BufferAttribute
  const v = new THREE.Vector3()
  const s = seed * 12.9898
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    let n = 0
    let f = 1.6
    let a = rough
    for (let o = 0; o < 4; o++) {
      n += a * Math.sin(v.x * f + s + o) * Math.sin(v.y * f * 1.13 + s * 1.7) * Math.cos(v.z * f * 0.91 + s * 0.6)
      f *= 2.1
      a *= 0.52
    }
    v.multiplyScalar(1 + n)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

/** Lee las mallas compactas de asteroides reales generadas por build-extras.mjs. */
export async function loadShape(id: string): Promise<THREE.BufferGeometry> {
  const r = await fetch(`${import.meta.env.BASE_URL}models/${id}.bin`)
  if (!r.ok) throw new Error(`${r.status} ${id}`)
  const b = await r.arrayBuffer()
  const [nv, ni] = new Uint32Array(b, 0, 2) as unknown as [number, number]
  const k = new Float32Array(b, 8, 1)[0]! / 32767
  const q = new Int16Array(b, 12, nv * 3)
  const pos = new Float32Array(nv * 3)
  // Los modelos usan +Z como eje de rotación; la escena usa +Y. Quedan medidos en radios medios.
  for (let i = 0; i < nv; i++) {
    pos[i * 3] = q[i * 3]! * k
    pos[i * 3 + 1] = q[i * 3 + 2]! * k
    pos[i * 3 + 2] = -q[i * 3 + 1]! * k
  }
  const off = 12 + Math.ceil((nv * 6) / 4) * 4
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(b.slice(off, off + ni * 4)), 1))
  g.computeVertexNormals()
  return g
}

/** Copia de una forma con la cara que mira hacia `dir` aplanada en un gran cráter, como el que dejó DART. */
export function crater(shape: THREE.BufferGeometry, dir: THREE.Vector3): THREE.BufferGeometry {
  const g = shape.clone(), p = g.getAttribute('position') as THREE.BufferAttribute
  const n = dir.clone().normalize(), v = new THREE.Vector3(), side = new THREE.Vector3(0, 1, 0).cross(n).normalize(), up = n.clone().cross(side)
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const h = v.dot(n), x = v.dot(side), y = v.dot(up), r2 = x * x + y * y
    // Cuenco poco hondo con un resalte alargado en el centro.
    const floor = 0.6 + 0.24 * r2 + 0.05 * Math.exp(-((x / 0.34) ** 2) - (y / 0.12) ** 2)
    // Mínimo suave: el borde del cráter queda redondeado.
    const k = 0.05, t = Math.max(0, Math.min(1, 0.5 + (h - floor) / (2 * k)))
    const to = h + (floor - h) * t - k * t * (1 - t)
    if (to < h) v.addScaledVector(n, to - h)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}
