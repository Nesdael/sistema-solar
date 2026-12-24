/** Ajustes de la cámara fotográfica. Se leen en cada fotograma, sin pasar por React. */
export const OPTICS = { exposure: 1, fov: 45, dof: 1, bloom: 1 }
export type Optics = typeof OPTICS
export const optics: Optics = { ...OPTICS }
export const RANGES: Record<keyof Optics, readonly [min: number, max: number, step: number]> = { exposure: [0.3, 3, 0.05], fov: [12, 90, 1], dof: [0, 4, 0.1], bloom: [0, 3, 0.05] }
export const resetOptics = (): void => { Object.assign(optics, OPTICS) }
