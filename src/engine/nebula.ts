/** Orientación de las nebulosas y vuelo a través de ellas. */
import * as THREE from 'three'
import { deepPlace } from '@/data/cosmos'
import { nebulaOf, type Nebula } from '@/data/nebulae'
import { anglesOf } from './camera'
import { deepFrame, GAL_TO_SCENE, SCENE_TO_GAL } from './deep'

/** Distancia desde la que se ve entera, en radios. */
export const NEBULA_FIT = 2.5
const frameOf = (n: Nebula): THREE.Quaternion => deepFrame(n.radius * NEBULA_FIT, new THREE.Quaternion())
/** Ángulos de la cámara para mirarla desde el lado de la Tierra. */
export function nebulaView(n: Nebula): { yaw: number; pitch: number } {
  return anglesOf(new THREE.Vector3(...deepPlace(`neb-${n.id}`)!.pos).normalize().negate().applyMatrix3(GAL_TO_SCENE).applyQuaternion(frameOf(n).invert()))
}
/** Ejes de su cubo (columnas) en coordenadas galácticas: derecha, arriba y hacia la Tierra, como se ve al llegar. */
export function nebulaAxes(n: Nebula): THREE.Matrix3 {
  const z = new THREE.Vector3(...deepPlace(`neb-${n.id}`)!.pos).normalize().negate(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(frameOf(n)).applyMatrix3(SCENE_TO_GAL)
  const x = new THREE.Vector3().crossVectors(up, z).normalize(), y = new THREE.Vector3().crossVectors(z, x)
  return new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeBasis(x, y, z))
}
/** Punto del camino que la atraviesa, de 0 a 1, en pársecs desde el Sol. Esquiva el centro, donde están las estrellas. */
export function crossingPoint(id: string, s: number): [number, number, number] {
  const n = nebulaOf(id)!, p = deepPlace(id)!.pos, bend = Math.sin(Math.PI * s)
  const v = new THREE.Vector3(bend * 0.16, -bend * 0.1, 1.2 - 1.95 * s).applyMatrix3(nebulaAxes(n)).multiplyScalar(n.radius)
  return [p[0] + v.x, p[1] + v.y, p[2] + v.z]
}
