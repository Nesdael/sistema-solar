/**
 * Naves sin un modelo 3D libre, hechas con formas sencillas a partir de sus medidas publicadas.
 * Un metro por unidad; la proa mira a +Z. Al dibujarlas se centran y se escalan como las demás.
 */
import * as THREE from 'three'

type P = readonly [number, number, number]
const SILVER = '#c9ced6', DARK = '#3a3d44', WHITE = '#e6e6e2', GOLD = '#c79a4a', CELL = '#1c2b5c', SHIELD = '#8a7765'

function piece(g: THREE.BufferGeometry, color: string, at: P = [0, 0, 0], turn: P = [0, 0, 0]): THREE.Mesh {
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.3 }))
  m.position.set(...at)
  m.rotation.set(...turn)
  return m
}
/** Tronco de cono a lo largo de Z: radio delante, radio detrás, principio y fin. */
const cone = (front: number, back: number, z0: number, z1: number, color: string, open = false): THREE.Mesh =>
  piece(new THREE.CylinderGeometry(front, back, z1 - z0, 40, 1, open), color, [0, 0, (z0 + z1) / 2], [Math.PI / 2, 0, 0])
const ball = (r: number, color: string, z = 0, squash = 1): THREE.Mesh => { const m = piece(new THREE.SphereGeometry(r, 40, 24), color, [0, 0, z]); m.scale.z = squash; return m }
function rod(a: P, b: P, r: number, color: string): THREE.Mesh {
  const from = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(from), m = piece(new THREE.CylinderGeometry(r, r, d.length(), 8), color)
  m.position.copy(from).addScaledVector(d, 0.5)
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
  return m
}
const group = (...parts: THREE.Object3D[]): THREE.Group => { const g = new THREE.Group(); g.add(...parts); return g }
const four = (f: (a: number) => THREE.Object3D[], from = 0): THREE.Object3D[] => [0, 1, 2, 3].flatMap((i) => f(from + (i * Math.PI) / 2))

/** Esfera de 58 cm y dos pares de antenas de 2,4 y 2,9 m, echadas hacia atrás. */
export const sputnik = (): THREE.Object3D => group(ball(0.29, '#e4e7ec'), cone(0.297, 0.297, -0.02, 0.02, SILVER),
  ...four((a) => { const L = Math.sin(a) ** 2 > 0.5 ? 2.9 : 2.4, s = Math.sin(0.61), c = Math.cos(0.61); return [rod([Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.18], [Math.cos(a) * (0.2 + L * s), Math.sin(a) * (0.2 + L * s), 0.18 - L * c], 0.026, SILVER)] }, Math.PI / 4))

/** Cápsula esférica de 2,3 m y módulo de equipos de dos conos, con sus botellas de gas. */
export const vostok = (): THREE.Object3D => group(ball(1.15, '#b9b3a6', 1.2), cone(1.0, 1.215, -0.35, 0.35, SILVER), cone(1.215, 0.7, -1.55, -0.35, '#7f8a7c'), cone(0.35, 0.5, -1.95, -1.55, DARK),
  ...Array.from({ length: 12 }, (_, i) => piece(new THREE.SphereGeometry(0.17, 14, 10), GOLD, [Math.cos(i * Math.PI / 6) * 1.08, Math.sin(i * Math.PI / 6) * 1.08, 0.46])),
  piece(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24), DARK, [0, 1.06, 1.62], [0.4, 0, 0]), ...four((a) => [rod([Math.cos(a) * 1.1, Math.sin(a) * 1.1, -0.4], [Math.cos(a) * 2.1, Math.sin(a) * 2.1, -2.1], 0.02, SILVER)], Math.PI / 4))

/** Cápsula de 5 m de ancho, módulo de servicio europeo y cuatro alas de tres paneles, de 7 m cada una. */
export const orion = (): THREE.Object3D => group(cone(0.95, 2.45, 0.35, 3, SILVER), cone(0.7, 0.95, 3, 3.45, WHITE), ball(2.5, SHIELD, 0.35, 0.18), cone(2.55, 2.55, -0.5, 0.2, WHITE), cone(2.05, 2.05, -3.4, -0.5, WHITE), cone(2.09, 2.09, -2.2, -1.9, GOLD),
  cone(0.3, 1.05, -5, -3.4, DARK, true),
  ...four((a) => {
    const at = (r: number, z: number): P => [Math.cos(a) * r, Math.sin(a) * r, z]
    const wing = [0, 1, 2].flatMap((i) => [piece(new THREE.BoxGeometry(2, 2, 0.04), CELL, at(3.9 + i * 2.1, -2.9), [0, 0, a]), piece(new THREE.BoxGeometry(2.06, 0.06, 0.07), SILVER, at(3.9 + i * 2.1, -2.9), [0, 0, a])])
    return [...wing, rod(at(2, -2.9), at(2.95, -2.9), 0.07, SILVER), piece(new THREE.CylinderGeometry(0.16, 0.24, 0.3, 14), DARK, at(1.45, -3.5), [Math.PI / 2, 0, 0]), piece(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 18), DARK, at(1.62, 1.9), [0, 0, a - 1.05])]
  }, Math.PI / 4))

/** Módulos de mando y servicio del Apolo: 3,9 m de ancho y 11 de largo. Con el lunar acoplado, este va delante. */
export function csm(lunar?: THREE.Object3D): THREE.Object3D {
  const g = group(cone(0.45, 1.95, 0.1, 3.1, SILVER), cone(0.4, 0.4, 3.1, 3.5, DARK), cone(1.95, 1.95, -4.6, 0, '#d9dce1'), cone(1.96, 1.96, -4.55, -4.2, WHITE), cone(0.35, 1.2, -7.3, -4.6, DARK, true),
    ...four((a) => { const c = Math.cos(a), s = Math.sin(a); return [piece(new THREE.BoxGeometry(0.12, 0.9, 1.1), WHITE, [c * 1.98, s * 1.98, -1.1], [0, 0, a]), rod([c * 2.15, s * 2.15, -1.7], [c * 2.15, s * 2.15, -0.5], 0.11, DARK)] }, Math.PI / 4),
    ...four((a) => [piece(new THREE.CylinderGeometry(0.42, 0.12, 0.22, 20), WHITE, [2.7 + 0.42 * Math.cos(a), 0.42 * Math.sin(a), -4.2], [0, 0, -1.1])]), rod([1.9, 0, -4.4], [2.7, 0, -4.2], 0.05, SILVER))
  if (lunar) {
    // Se acopla por el techo: su +Y mira hacia la cápsula.
    const box = new THREE.Box3().setFromObject(lunar), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), k = 7.04 / size.y, w = new THREE.Group()
    lunar.position.set(-mid.x, -box.max.y, -mid.z)
    w.add(lunar)
    w.scale.setScalar(k)
    w.rotation.x = -Math.PI / 2
    w.position.z = 3.45
    g.add(w)
  }
  return g
}
