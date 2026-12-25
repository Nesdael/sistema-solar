/**
 * Cámara más allá del sistema solar. Guarda la distancia real en pársecs y el lugar que se mira;
 * `camera.ts` la usa y `scene/Cosmos.tsx` y `scene/Sky.tsx` dibujan a partir de `cam`.
 */
import * as THREE from 'three'
import type { Vec3 } from '@/astronomy/constants'
import { convert, eclipticToGalactic, galacticDir, PC_AU, SUN_GC, type Level } from '@/astronomy/cosmos'
import { REAL_AU, visualDistance, type ScaleMode } from './scale'

/** Lugar fuera del sistema solar: posición en pársecs respecto al Sol, en ejes galácticos, y tamaño. */
export interface DeepTarget { id: string; /** Puede moverse: un planeta sigue su órbita. */ readonly pos: Vec3; /** Radio en pársecs. */ radius: number; /** Distancia desde la que se ve entero, si no son cinco radios. */ fit?: number; /** Lo más cerca que se puede llegar, en radios. */ close?: number }

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const at = (l: number, b: number, pc: number): Vec3 => { const d = galacticDir(l, b); return [d[0] * pc, d[1] * pc, d[2] * pc] }
const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]

/** Al alejarse, el centro de la vista pasa del Sol a la galaxia, al Grupo Local, a Virgo y a Laniakea, y vuelve a nosotros. */
const CENTERS: readonly [from: number, to: number, pos: Vec3][] = [
  [3.85, 4.5, [-SUN_GC[0], 0, -SUN_GC[2]]],
  [5.2, 6, at(121.17, -21.57, 390e3)],
  [6.8, 7.4, at(283.8, 74.5, 8e6)],
  [7.8, 8.2, at(307, 9, 40e6)],
  [8.5, 9.2, [0, 0, 0]],
]
export function homeFocus(pc: number): Vec3 {
  const x = Math.log10(pc)
  let p: Vec3 = [0, 0, 0]
  for (const [a, b, to] of CENTERS) if (x > a) p = mix(p, to, smooth(a, b, x))
  return p
}
/** Lo que se mira: el lugar elegido, hasta que uno se aleja tanto que deja de tener sentido centrarlo. */
export function focusAt(target: DeepTarget | null, pc: number): Vec3 {
  if (!target) return homeFocus(pc)
  const far = Math.hypot(...target.pos), k = smooth(0.1, 0.75, Math.log10(pc / far))
  return k === 0 ? target.pos : mix(target.pos, homeFocus(pc), k)
}

/** Ejes galácticos ↔ escena (eclíptica con +Y al norte). */
const ecl = (v: Vec3): THREE.Vector3 => new THREE.Vector3(...eclipticToGalactic(v))
export const SCENE_TO_GAL = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeBasis(ecl([1, 0, 0]), ecl([0, 0, 1]), ecl([0, -1, 0])))
export const GAL_TO_SCENE = SCENE_TO_GAL.clone().transpose()
/** Giro que lleva el eje vertical de la escena a un polo, con el eje X hacia `x`. */
function frame(pole: Vec3, x: Vec3): THREE.Quaternion {
  const y = new THREE.Vector3(...pole).applyMatrix3(GAL_TO_SCENE).normalize(), a = new THREE.Vector3(...x).applyMatrix3(GAL_TO_SCENE)
  a.addScaledVector(y, -a.dot(y)).normalize()
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, y, new THREE.Vector3().crossVectors(a, y)))
}
const FLAT = new THREE.Quaternion(), GALACTIC = frame([0, 0, 1], [1, 0, 0]), SUPER = frame(galacticDir(47.37, 6.32), galacticDir(137.37, 0))
/** «Arriba» es el norte de la eclíptica, el de la galaxia o el supergaláctico, según la distancia. */
export function deepFrame(pc: number, out: THREE.Quaternion): THREE.Quaternion {
  const x = Math.log10(pc)
  return x < 5.9 ? out.slerpQuaternions(FLAT, GALACTIC, smooth(1.6, 3.6, x)) : out.slerpQuaternions(GALACTIC, SUPER, smooth(5.9, 7.2, x))
}

/** Hasta aquí se ve todavía el sistema solar; más lejos es un punto y no se dibuja. */
export const SOLAR_PC = 9
/** Distancia a la que la cámara deja de estar atada al Sol. */
export const LEAVE_PC = 1.4
export const FAR_PC = 45e9
/** Distancia real (pc) ↔ unidades de escena. */
export const sceneDist = (pc: number, mode: ScaleMode): number => { const au = Math.min(pc, 60) * PC_AU; return mode === 'real' ? au * REAL_AU : visualDistance(au) }
export const pcOf = (units: number, mode: ScaleMode): number => (mode === 'real' ? units / REAL_AU : (units / 60) ** (1 / 0.55)) / PC_AU

export const deep = {
  /** Distancia a lo que se mira, en pársecs. */
  pc: 1e-3,
  target: null as DeepTarget | null,
  /** Cámara respecto al Sol en pársecs, ejes galácticos. */
  cam: [0, 0, 0] as Vec3,
  /** Lo mismo respecto al centro de la galaxia, en kpc, y en Mpc. */
  camGal: [-8.178, 0, 0.0208] as Vec3,
  camUni: [0, 0, 0] as Vec3,
  /** El sistema solar se dibuja. */
  solar: true,
  /** Lo que se mira, en pársecs, y a cuántos está del Sol. */
  focus: [0, 0, 0] as Vec3,
  off: 0,
  level: 'outer' as Level,
  /** Se está dibujando de cerca otra estrella: el cielo no debe repetirla como un punto. */
  near: false,
  /** Cuánto llena la vista una nebulosa, de 0 a 1: el fondo se atenúa para que resalte. */
  veil: 0,
  /** Galaxia dibujada en volumen y cuánto, de 0 a 1: su punto y su disco sencillo se apagan. */
  galaxy: '',
  galaxyFade: 0,
  /** Cuánto cubre la vista un agujero negro, de 0 a 1: con 1 no hace falta dibujar nada más. */
  hole: 0,
  galaxyAt: [0, 0, 0] as Vec3,
  /** El dibujo de la galaxia ya está listo. */
  ready: false,
}
const dir = new THREE.Vector3()
/** Coloca la cámara a `pc` pársecs de lo que se mira, en la dirección `d` de la escena. */
export function setDeep(focus: Vec3, pc: number, d: THREE.Vector3): void {
  dir.copy(d).applyMatrix3(SCENE_TO_GAL)
  deep.pc = pc
  deep.focus = focus
  deep.off = Math.hypot(...focus)
  deep.cam = [focus[0] + dir.x * pc, focus[1] + dir.y * pc, focus[2] + dir.z * pc]
  deep.camGal = convert(deep.cam, 'stars', 'galaxy')
  deep.camUni = [deep.cam[0] / 1e6, deep.cam[1] / 1e6, deep.cam[2] / 1e6]
}
