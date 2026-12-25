/**
 * Agujeros negros sin rotación (métrica de Schwarzschild). Las distancias van en radios de Schwarzschild
 * (rs) y los tiempos en rs/c, salvo que se diga otra cosa. Cálculo puro.
 */
import { AU_KM, LIGHT_KM_S } from './constants'
import { PC_KM } from './cosmos'

/** Parámetro gravitatorio del Sol, en km³/s². */
export const GM_SUN = 1.32712440018e11
/** Radio del horizonte de sucesos en km. */
export const rsKm = (suns: number): number => (2 * GM_SUN * suns) / LIGHT_KM_S ** 2
export const rsPc = (suns: number): number => rsKm(suns) / PC_KM
/** Segundos que tarda la luz en recorrer un rs. */
export const rsSeconds = (suns: number): number => rsKm(suns) / LIGHT_KM_S
/** Última órbita circular estable, esfera de fotones y radio aparente de la sombra, en rs. */
export const ISCO = 3, PHOTON = 1.5, SHADOW = Math.sqrt(27) / 2
/** Ritmo de un reloj quieto a `r`, comparado con uno muy lejano. */
export const clockRate = (r: number): number => (r > 1 ? Math.sqrt(1 - 1 / r) : 0)
/** Lo que tarda una vuelta a `r`, medida desde lejos, en segundos. */
export const orbitSeconds = (r: number, suns: number): number => 2 * Math.PI * Math.sqrt(2 * r ** 3) * rsSeconds(suns)
/** Diferencia de gravedad entre la cabeza y los pies de una persona de 1,8 m, en g terrestres. */
export const tideG = (r: number, suns: number): number => ((2 * GM_SUN * suns) / (r * rsKm(suns)) ** 3) * 1.8 / 0.00981

/* ---------- Caída libre desde el reposo, muy lejos ---------- */
/** Tiempo propio entre `from` y `to`, para quien cae. */
export const properFall = (from: number, to: number): number => (2 / 3) * (from ** 1.5 - to ** 1.5)
/** Tiempo de un observador lejano: se hace infinito al acercarse al horizonte. */
export function farFall(from: number, to: number): number {
  const f = (r: number): number => { const s = Math.sqrt(r); return -((2 / 3) * s ** 3 + 2 * s) + Math.log((s + 1) / (s - 1)) }
  return f(to) - f(from)
}
/** Velocidad al pasar junto a alguien quieto a esa altura, respecto a la luz. */
export const fallSpeed = (r: number): number => Math.min(1, Math.sqrt(1 / r))
/** Frecuencia con la que llega lejos la luz de quien cae, respecto a la que emite. */
export const fallShift = (r: number): number => Math.max(0, 1 - Math.sqrt(1 / r))
/** Altura de quien cae cuando para el observador lejano ha pasado un tiempo `t` desde `from`. */
export function farRadius(from: number, t: number): number {
  let a = 1e-15, b = from - 1
  for (let i = 0; i < 80; i++) { const m = Math.sqrt(a * b); if (farFall(from, 1 + m) > t) a = m; else b = m }
  return 1 + Math.sqrt(a * b)
}

/* ---------- Fusión de dos agujeros ---------- */
export interface Merger { m1: number; m2: number; final: number; /** Corrimiento al rojo de la fuente. */ z: number }
/** Separación a la que dejan de ser dos, en rs de la masa total. */
const TOUCH = 1.15
/** Segundos que faltan para juntarse desde una separación, por la fórmula de Peters. */
export function inspiralSeconds(sep: number, { m1, m2 }: Merger): number {
  const M = m1 + m2
  // t = 5/256 · c⁵a⁴ / (G³ m₁m₂M), con a en rs de la masa total.
  return (5 / 256) * (sep ** 4 * 8 * M * M) / (m1 * m2) * rsSeconds(M)
}
export interface MergerState { /** Separación en rs de la masa total; 0 si ya es uno. */ sep: number; phase: number; /** Frecuencia de la onda que llega, en Hz. */ hz: number; /** Deformación, de −1 a 1. */ strain: number; merged: boolean }
/** Estado `t` segundos después de juntarse (negativo, antes), en el tiempo de la fuente. */
export function mergerAt(t: number, g: Merger): MergerState {
  const M = g.m1 + g.m2, T0 = inspiralSeconds(TOUCH, g), unit = rsSeconds(M), left = T0 - t
  const sepAt = (l: number): number => TOUCH * (l / T0) ** 0.25, omega = (sep: number): number => Math.sqrt(0.5 / sep ** 3) / unit
  // La fase es la integral de ω: con a ∝ l^¼, ω ∝ l^−⅜.
  const phaseAt = (l: number): number => -(8 / 5) * omega(sepAt(l)) * l
  if (t <= 0) {
    const sep = sepAt(left), w = omega(sep), p = phaseAt(left)
    return { sep, phase: p, hz: w / Math.PI / (1 + g.z), strain: (TOUCH / sep) * Math.cos(2 * p), merged: false }
  }
  // Después, el agujero vibra y se calma. Frecuencia y duración típicas de un agujero que gira a 0,7.
  const f = 32000 * 0.53 / g.final / 1.0, tau = (g.final / 62) * 0.004
  return { sep: 0, phase: phaseAt(T0), hz: f / (1 + g.z), strain: Math.exp(-t / tau) * Math.cos(2 * phaseAt(T0) + 2 * Math.PI * f * t), merged: true }
}

/** Diámetros de referencia, en km. */
export const SIZES = { earth: 12742, sun: 1391400, mercury: 2 * 0.3871 * AU_KM, neptune: 2 * 30.07 * AU_KM } as const
