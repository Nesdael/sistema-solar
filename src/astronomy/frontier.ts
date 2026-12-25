/** Cálculos de «Más allá de lo conocido». Funciones puras. */
import { OMEGA_M } from './expansion'

export const C_MS = 299792458
/** Un año-g: aceleración de 1 g en años luz por año al cuadrado. */
const G_LY = 1.0323

/* ---------- Materia oscura ---------- */
const GRAV = 4.30091e-6
/** Velocidad de giro (km/s) a `r` kilopársecs, con una parte del halo de materia oscura (0 a 1). Valores típicos de la Vía Láctea. */
export function rotation(r: number, halo: number): number {
  const x = Math.max(r, 0.05), mass = 6e10 * (1 - (1 + x / 3) * Math.exp(-x / 3)) + 1.2e10 * (1 - Math.exp(-x / 0.4)), rc = 4
  return Math.sqrt((GRAV * mass) / x + halo * 200 ** 2 * (1 - (rc / x) * Math.atan(x / rc)))
}

/* ---------- Antimateria ---------- */
/** Energía (J) al juntarse esos gramos de antimateria con otros tantos de materia. */
export const annihilate = (grams: number): number => 2 * (grams / 1000) * C_MS ** 2
export const KT_TNT = 4.184e12

/* ---------- Destinos del universo ---------- */
export interface Fate { /** Tiempo en miles de millones de años desde hoy, y tamaño respecto a hoy. */ t: number[]; a: number[]; end: 'none' | 'crunch' | 'rip' }
/** Miles de millones de años de 1/H₀. */
export const HUBBLE_GY = 14.51
/**
 * Integra el tamaño del universo hacia atrás y hacia delante desde hoy (a = 1, a' = 1).
 * `dark` es la densidad de energía oscura y `w` su presión: −1 es la constante cosmológica.
 */
export function fate(dark: number, w: number, matter: number, future: number): Fate {
  const pull = (a: number): number => -0.5 * matter * a ** -2 - 0.5 * (1 + 3 * w) * dark * a ** (-2 - 3 * w)
  const run = (sign: 1 | -1, limit: number): { t: number[]; a: number[]; end: Fate['end'] } => {
    const t = [0], out = [1]
    let a = 1, v = 1, x = 0, end: Fate['end'] = 'none'
    for (let i = 0; i < 200000 && x < limit; i++) {
      // Paso más corto cuando el tamaño cambia deprisa.
      const h = Math.min(0.004, (0.004 * a) / Math.max(1e-6, Math.abs(v)), 0.05 / Math.sqrt(Math.abs(pull(a) / a) + 1e-9)) * sign
      const k1 = pull(a), vm = v + (k1 * h) / 2, am = Math.max(1e-6, a + (v * h) / 2)
      a += vm * h; v += pull(am) * h; x += Math.abs(h)
      if (a < 0.004) { end = 'crunch'; t.push(x); out.push(0); break }
      if (a > 1e4 && w < -1) { end = 'rip'; t.push(x); out.push(a); break }
      if (a > 1e6) break
      if (x - t.at(-1)! > limit / 900) { t.push(x); out.push(a) }
    }
    return { t, a: out, end }
  }
  const back = run(-1, 3), ahead = run(1, future / HUBBLE_GY)
  return { t: [...back.t.map((x) => -x * HUBBLE_GY).reverse(), ...ahead.t.slice(1).map((x) => x * HUBBLE_GY)], a: [...back.a.slice().reverse(), ...ahead.a.slice(1)], end: ahead.end }
}
/** Años (miles de millones) hasta el desgarro, según la fórmula de Caldwell y otros (2003). */
export const ripIn = (w: number): number => (2 / 3 / Math.abs(1 + w) / Math.sqrt(1 - OMEGA_M)) * HUBBLE_GY
/** Rebote: el universo se encoge, no llega a cero y vuelve a crecer (polvo en cosmología cuántica de bucles). */
export const bounce = (t: number, min: number): number => Math.cbrt(min ** 3 + (1 - min ** 3) * (t / 13.8) ** 2)
export function sizeAt(f: Fate, t: number): number {
  const i = f.t.findIndex((x) => x >= t)
  if (i < 0) return f.a.at(-1)!
  if (i === 0) return f.a[0]!
  const k = (t - f.t[i - 1]!) / (f.t[i]! - f.t[i - 1]!)
  return f.a[i - 1]! + (f.a[i]! - f.a[i - 1]!) * k
}

/* ---------- ¿Estamos solos? ---------- */
export interface DrakeIn { /** Estrellas nuevas al año. */ stars: number; planets: number; worlds: number; life: number; mind: number; signal: number; /** Años que duran. */ years: number }
export const drake = (d: DrakeIn): number => d.stars * d.planets * d.worlds * d.life * d.mind * d.signal * d.years
/** Distancia media a la más cercana (años luz), si están repartidas por el disco de la galaxia. */
export const nearest = (n: number): number => (n < 1 ? Infinity : 50000 / Math.sqrt(n))
/** Años para llegar a toda la galaxia saltando de estrella en estrella. `speed` en fracciones de la luz. */
export const spread = (speed: number, stop: number, hop = 10, far = 77000): number => (far / hop) * (hop / speed + stop)
/** Nivel de Kardashev, con la fórmula de Sagan; potencia en vatios. */
export const kardashev = (watts: number): number => (Math.log10(watts) - 6) / 10
export const SUN_WATTS = 3.828e26
/** Temperatura (K) de los paneles de una esfera de Dyson a `au` del Sol, que emiten el calor hacia fuera. */
export const dysonTemp = (au: number): number => (278.6 * 2 ** 0.5) / Math.sqrt(au)

/* ---------- Viajes ---------- */
export const gamma = (beta: number): number => 1 / Math.sqrt(1 - beta * beta)
/** Viaje a velocidad constante: años en la Tierra y a bordo. */
export const cruise = (ly: number, beta: number): { earth: number; ship: number } => ({ earth: ly / beta, ship: ly / beta / gamma(beta) })
/** Acelerando a 1 g la mitad del camino y frenando la otra mitad. */
export function torch(ly: number): { earth: number; ship: number; top: number } {
  const d = ly / 2, x = G_LY * d, t = Math.sqrt(d * d + (2 * d) / G_LY), tau = Math.acosh(x + 1) / G_LY
  return { earth: 2 * t, ship: 2 * tau, top: (G_LY * t) / Math.sqrt(1 + (G_LY * t) ** 2) }
}
/** Energía de movimiento por kilo de nave (J). */
export const kinetic = (beta: number): number => (gamma(beta) - 1) * C_MS ** 2

/** Forma de la burbuja de Alcubierre: 1 dentro y 0 lejos. */
export const bubble = (r: number, radius: number, sharp: number): number => (Math.tanh(sharp * (r + radius)) - Math.tanh(sharp * (r - radius))) / (2 * Math.tanh(sharp * radius))
/** Cuánto se estira (positivo) o se encoge (negativo) el espacio alrededor de la burbuja. */
export function warp(x: number, y: number, speed: number, radius: number, sharp: number): number {
  const r = Math.max(1e-4, Math.hypot(x, y)), h = 1e-3, df = (bubble(r + h, radius, sharp) - bubble(r - h, radius, sharp)) / (2 * h)
  return (speed * x * df) / r
}
