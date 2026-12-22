export const AU_KM = 149_597_870.7
export const J2000 = 2451545.0
export const DEG = Math.PI / 180
export const DAY_MS = 86_400_000
export const LIGHT_KM_S = 299_792.458
/** Oblicuidad de la eclíptica en J2000. */
export const OBLIQUITY = 23.43928 * DEG

/** Rango completo del modelo de Standish (tabla 2): 3000 a. C. – 3000 d. C. */
export const JD_MIN = 625673.5
export const JD_MAX = 2816787.5
/** Rango de alta precisión (tabla 1): 1800 – 2050. */
export const JD_PRECISE_MIN = 2378496.5
export const JD_PRECISE_MAX = 2469807.5

export type Vec3 = [number, number, number]
