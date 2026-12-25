/** Cuentas personales: edad en años de otros mundos, saltos y encajar unos cuerpos en otros. */
import { DAY_MS } from './constants'
import { dateFromJd } from './time'

/** Años cumplidos (con decimales) en un mundo cuyo año dura `period` días. */
export const ageIn = (birth: number, now: number, period: number): number => Math.max(0, now - birth) / period
/** Próximo cumpleaños en ese mundo: qué edad se cumple y cuándo. */
export function nextBirthday(birth: number, now: number, period: number): { age: number; jd: number } {
  const age = Math.floor(ageIn(birth, now, period) + 1e-9) + 1
  return { age, jd: birth + age * period }
}
/** En la Tierra se celebra la fecha del calendario; quien nace un 29 de febrero, el 1 de marzo en los años normales. */
export function nextEarthBirthday(birth: number, now: number): { age: number; jd: number } {
  const b = dateFromJd(birth), n = dateFromJd(now), on = (y: number): number => Date.UTC(y, b.getUTCMonth(), b.getUTCDate(), b.getUTCHours(), b.getUTCMinutes())
  let y = n.getUTCFullYear()
  if (on(y) <= n.getTime()) y++
  return { age: y - b.getUTCFullYear(), jd: now + (on(y) - n.getTime()) / DAY_MS }
}

export interface Jump { /** Metros. Infinito si se escapa. */ height: number; /** Segundos en el aire. */ seconds: number; escapes: boolean }
/**
 * Salto vertical sin aire: la gravedad se debilita al subir, lo que solo se nota en mundos muy pequeños.
 * @param v velocidad al despegar, en m/s
 * @param g gravedad en la superficie, en m/s²
 * @param radius radio del mundo, en metros
 */
export function jump(v: number, g: number, radius: number): Jump {
  if (v <= 0) return { height: 0, seconds: 0, escapes: false }
  const k = (v * v) / (2 * g * radius)
  if (k >= 1) return { height: Infinity, seconds: Infinity, escapes: true }
  const height = (radius * k) / (1 - k)
  // Con saltos pequeños frente al mundo, la fórmula exacta pierde cifras y coincide con la de gravedad constante.
  if (k < 1e-5) return { height, seconds: (2 * v) / g, escapes: false }
  const top = radius + height, x = radius / top, mu = g * radius * radius
  return { height, seconds: 2 * Math.sqrt(top ** 3 / (2 * mu)) * (Math.acos(Math.sqrt(x)) + Math.sqrt(x * (1 - x))), escapes: false }
}
/** Altura a los `t` segundos del despegue, en metros, con gravedad constante. */
export const heightAt = (v: number, g: number, t: number): number => Math.max(0, v * t - (g * t * t) / 2)

/** Cuántas veces cabe el volumen de una bola en el de otra. */
export const fits = (big: number, small: number): number => (big / small) ** 3
/** Parte del volumen que llenan bolas iguales echadas sin orden. */
export const LOOSE = 0.64
/** Masa que hace falta para que algo gire a esa velocidad (km/s) a esa distancia (km), en kg. */
export const spinMass = (kms: number, km: number): number => ((kms * 1000) ** 2 * km * 1000) / 6.6743e-11
/** Temperatura de Hawking de un agujero negro, en kelvin. */
export const hawking = (suns: number): number => 6.17e-8 / suns
