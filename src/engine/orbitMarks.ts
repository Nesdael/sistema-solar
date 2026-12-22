/** Puntos de la órbita del cuerpo señalado o seleccionado que la interfaz rotula. */
import type { Vec3 } from '@/astronomy/constants'

export type MarkKind = 'peri' | 'aph' | 'incline'
export const orbitMarks: { id: string | null; show: Record<MarkKind, boolean>; pos: Record<MarkKind, Vec3> } = {
  id: null,
  show: { peri: false, aph: false, incline: false },
  pos: { peri: [0, 0, 0], aph: [0, 0, 0], incline: [0, 0, 0] },
}
