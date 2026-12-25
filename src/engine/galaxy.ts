/** Orientación de las galaxias, vuelo por dentro y reloj de su giro. */
import * as THREE from 'three'
import { equatorialDir } from '@/astronomy/cosmos'
import { deepPlace } from '@/data/cosmos'
import type { GalaxyInfo } from '@/data/galaxies'
import { anglesOf } from './camera'
import { deepFrame, GAL_TO_SCENE } from './deep'

/** Distancia desde la que se ve entera, en radios de su cubo. */
export const GALAXY_FIT = 2.9
/** Distancia de la cámara al punto que sigue durante el vuelo, en radios. */
export const DIVE = 0.045
/** Millones de años por segundo cuando se la ve girar. */
export const SPIN_RATE = 10
/** Tiempo de giro, en millones de años. */
export const spin = { myr: 0 }

/** Ejes del disco (columnas: eje mayor, eje menor y polo) en coordenadas galácticas, tal como se ve desde aquí: Z apunta hacia nuestro lado. */
export function galaxyAxes(g: GalaxyInfo): THREE.Matrix3 {
  const n = new THREE.Vector3(...deepPlace(g.place)!.pos).normalize(), east = new THREE.Vector3(...equatorialDir(0, 90)).cross(n).normalize(), north = new THREE.Vector3().crossVectors(n, east)
  const a = THREE.MathUtils.degToRad(g.pa), i = THREE.MathUtils.degToRad(g.tilt)
  const x = north.clone().multiplyScalar(Math.cos(a)).addScaledVector(east, Math.sin(a)), y = north.clone().multiplyScalar(-Math.sin(a)).addScaledVector(east, Math.cos(a)).multiplyScalar(Math.cos(i)).addScaledVector(n, -g.near * Math.sin(i))
  return new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)))
}
/** Vuelta completa de la mitad del disco, en millones de años. */
export const lapOf = (g: GalaxyInfo, radius = g.radius / 2): number => (g.speed ? (2 * Math.PI * radius) / (g.speed * 1.0227) : Infinity)

const FROM = new THREE.Vector3(1.05, 0.3, 0.42), TO = new THREE.Vector3(-0.42, -0.16, 0.035)
/** Punto del camino que entra en la galaxia, de 0 a 1, en pársecs desde el Sol: baja hacia el disco y pasa junto al centro. */
export function divePoint(g: GalaxyInfo, s: number): [number, number, number] {
  const p = deepPlace(g.place)!.pos, v = FROM.clone().lerp(TO, s).applyMatrix3(galaxyAxes(g)).multiplyScalar(g.radius)
  return [p[0] + v.x, p[1] + v.y, p[2] + v.z]
}
const angles = (gal: THREE.Vector3, pc: number): { yaw: number; pitch: number } => anglesOf(gal.applyMatrix3(GAL_TO_SCENE).applyQuaternion(deepFrame(pc, new THREE.Quaternion()).invert()).normalize())
/** Ángulos de la cámara para mirar hacia delante durante el vuelo. */
export const diveView = (g: GalaxyInfo): { yaw: number; pitch: number } => angles(FROM.clone().sub(TO).applyMatrix3(galaxyAxes(g)), g.radius * DIVE)
/** Ángulos para verla desde el lado de la Tierra. */
export const galaxyView = (g: GalaxyInfo): { yaw: number; pitch: number } => angles(new THREE.Vector3(...deepPlace(g.place)!.pos).negate(), g.radius * GALAXY_FIT)
