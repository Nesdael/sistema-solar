/** Geometría del corte de rayos X, común a superficie, atmósfera y caras internas. */
import * as THREE from 'three'
import { rig } from '@/engine/camera'
import type { BodyState } from '@/engine/world'
import { world } from '@/engine/world'
import type { AppState } from '@/store/useApp'

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1)
/** Ejes del corte: X apunta al centro de la cuña, Y es su bisagra. */
export const cutFrame = { body: '', x: X.clone(), y: Y.clone(), z: Z.clone(), open: 0 }

export interface CutUniforms { [k: string]: THREE.IUniform; uCut: { value: number }; uCutX: { value: THREE.Vector3 }; uCutY: { value: THREE.Vector3 }; uCutZ: { value: THREE.Vector3 }; uCenter: { value: THREE.Vector3 } }
export const cutUniforms = (): CutUniforms => ({ uCut: { value: 0 }, uCutX: { value: cutFrame.x }, uCutY: { value: cutFrame.y }, uCutZ: { value: cutFrame.z }, uCenter: { value: new THREE.Vector3() } })

/** Orienta la cuña hacia la cámara al activarse y anima su apertura. */
export function stepCut(xray: AppState['xray'], dt: number): void {
  // Si la cámara aún está llegando, se espera: si no, la cuña quedaría abierta hacia otro lado.
  if (xray && (cutFrame.body !== xray.body || (rig.flying && cutFrame.open < 0.02))) {
    cutFrame.body = xray.body
    cutFrame.open = 0
    const c = world.relative(world.get(xray.body).pos, new THREE.Vector3())
    const d = rig.camera.position.clone().sub(c)
    d.y = 0
    cutFrame.x.copy(d.normalize()).applyAxisAngle(Y, -0.35)
    cutFrame.z.crossVectors(cutFrame.x, Y).normalize()
  }
  const want = !xray ? 0 : rig.flying && cutFrame.open < 0.02 ? 0 : xray.angle
  cutFrame.open += (want - cutFrame.open) * Math.min(1, dt * 3.5)
  if (!xray && cutFrame.open < 0.01) {
    cutFrame.open = 0
    cutFrame.body = ''
  }
}
export function updateCut(u: CutUniforms, s: BodyState, _x: AppState['xray']): void {
  u.uCut.value = cutFrame.body === s.data.id ? cutFrame.open : 0
  if (u.uCut.value > 0) world.relative(s.pos, u.uCenter.value)
}
