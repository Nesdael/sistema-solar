/** Expansión del universo: tamaño y temperatura en cada momento, con los parámetros de Planck (2018). */
export const H0 = 67.4, OMEGA_M = 0.315, OMEGA_R = 9.1e-5, OMEGA_L = 1 - OMEGA_M - OMEGA_R, CMB_K = 2.7255
export const YEAR_S = 31557600
/** Edad del universo, en años. */
export const NOW = 13.8e9
const RATE = (H0 / 3.0856775814913673e19) * YEAR_S, EQUAL = OMEGA_R / OMEGA_M

/** Años que tarda en llegar a un tamaño dado cuando mandan la radiación y la materia. */
const early = (a: number): number => {
  const x = a / EQUAL
  // Con valores muy pequeños la fórmula exacta resta números casi iguales: se usa su desarrollo.
  return ((2 * EQUAL ** 1.5) / (3 * RATE * Math.sqrt(OMEGA_M))) * (x < 1e-3 ? 0.75 * x * x * (1 - x / 3) : Math.sqrt(1 + x) * (x - 2) + 2)
}
/** Tamaño del universo respecto a hoy, a los años dados desde el Big Bang. */
export function scaleAt(years: number): number {
  if (years > 2e8) {
    // Se ajusta para que hoy valga exactamente 1.
    const s = (t: number): number => Math.sinh(1.5 * Math.sqrt(OMEGA_L) * RATE * t) ** (2 / 3)
    return s(years) / s(NOW)
  }
  let lo = -40, hi = 0
  for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; if (early(10 ** m) < years) lo = m; else hi = m }
  return 10 ** ((lo + hi) / 2)
}
export const tempAt = (years: number): number => CMB_K / scaleAt(years)
/** Antes de este momento no hay un modelo comprobado que dé la temperatura. */
export const KNOWN_FROM = 1e-12 / YEAR_S
