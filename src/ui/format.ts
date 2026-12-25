import type { Lang } from '@/store/useApp'

const loc = (l: Lang): string => (l === 'es' ? 'es-ES' : 'en-US')
export function num(v: number, l: Lang, digits = 3): string {
  const a = Math.abs(v)
  const max = a >= 1000 ? 0 : a >= 100 ? Math.min(1, digits) : a >= 1 ? 2 : digits
  // En español los millares se separan con un espacio fino, como en los textos.
  const s = new Intl.NumberFormat(loc(l), { maximumFractionDigits: max, maximumSignificantDigits: a < 1 && a > 0 ? 3 : undefined, useGrouping: l === 'es' ? 'min2' : true }).format(v)
  return l === 'es' ? s.replace(/\./g, '\u202f') : s
}
export function km(v: number, l: Lang): string {
  const a = Math.abs(v)
  if (a < 1) return `${num(v * 1000, l)} m`
  if (a >= 1e9) return `${num(v / 1e6, l)} ${l === 'es' ? 'millones de km' : 'million km'}`
  if (a >= 1e6) return `${num(v / 1e6, l)} ${l === 'es' ? (a < 2e6 ? 'millón de km' : 'millones de km') : 'million km'}`
  return `${num(v, l)} km`
}
/** Cualquier distancia: en años luz cuando los kilómetros dejan de decir algo. */
export function span(v: number, l: Lang): string {
  const y = v / 9.4607e12, es = l === 'es', t = (x: number): string => num(+x.toPrecision(3), l)
  if (y < 0.1) return km(v, l)
  if (y < 1e6) return `${t(y)} ${es ? 'años luz' : 'light-years'}`
  return es || y < 1e9 ? `${t(y / 1e6)} ${es ? 'millones de años luz' : 'million light-years'}` : `${t(y / 1e9)} billion light-years`
}
export const au = (v: number, l: Lang): string => `${num(v, l)} ${l === 'es' ? 'UA' : 'AU'}`

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
export function sci(v: number, l: Lang): string {
  const e = Math.floor(Math.log10(v))
  return `${num(v / 10 ** e, l)} × 10${String(e).replace(/\d/g, (c) => SUP[+c]!)}`
}
export function duration(days: number, l: Lang): string {
  const es = l === 'es'
  const h = days * 24
  if (h < 1) return `${num(h * 60, l)} min`
  if (h < 48) return `${num(h, l)} ${es ? 'horas' : 'hours'}`
  if (days < 730) return `${num(days, l)} ${num(days, l) === '1' ? (es ? 'día' : 'day') : es ? 'días' : 'days'}`
  return `${num(days / 365.25, l)} ${es ? 'años' : 'years'}`
}
export function clockTime(sec: number): string {
  const s = Math.floor(sec)
  const p = (n: number): string => String(n).padStart(2, '0')
  return `${Math.floor(s / 3600) ? `${Math.floor(s / 3600)}:` : ''}${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`
}
/** Fecha civil con años a. C. legibles (los años astronómicos ≤ 0 son a. C.). */
export function simDate(d: Date, l: Lang): string {
  const y = d.getUTCFullYear()
  const md = new Intl.DateTimeFormat(loc(l), { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(d)
  return `${md} ${y > 0 ? y : `${1 - y} ${l === 'es' ? 'a. C.' : 'BC'}`}`
}
/** Fecha con el detalle que permite el modelo; vacía si no es fiable. */
export function approxDate(d: Date, precision: 'day' | 'month' | 'year' | 'none', l: Lang): string {
  if (precision === 'day') return simDate(d, l)
  if (precision === 'none') return ''
  const y = d.getUTCFullYear()
  const year = y > 0 ? String(y) : `${1 - y} ${l === 'es' ? 'a. C.' : 'BC'}`
  return `≈ ${precision === 'month' ? `${new Intl.DateTimeFormat(loc(l), { month: 'short', timeZone: 'UTC' }).format(d)} ` : ''}${year}`
}
export const simTime = (d: Date): string => `${d.toISOString().slice(-13, -5)} UTC`
/** Coordenadas geográficas con los decimales que se aprecian desde esa altura. */
export function coords(lat: number, lon: number, l: Lang, digits = 2): string {
  const f = (v: number): string => new Intl.NumberFormat(loc(l), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Math.abs(v))
  return `${f(lat)}° ${lat < 0 ? 'S' : 'N'}, ${f(lon)}° ${lon < 0 ? (l === 'es' ? 'O' : 'W') : 'E'}`
}
/** Años en palabras, sin exceso de cifras. */
export function years(v: number, lang: Lang): string {
  const n = Math.abs(v), es = lang === 'es', t = (x: number): string => num(x, lang)
  if (n >= 1e12) return `${t(n / 1e12)} ${es ? 'billones de años' : 'trillion years'}`
  if (n >= 1e9) return es ? `${t(n / 1e6)} millones de años` : `${t(n / 1e9)} billion years`
  if (n >= 1e6) return `${t(n / 1e6)} ${es ? (t(n / 1e6) === '1' ? 'millón de años' : 'millones de años') : 'million years'}`
  if (n >= 1) return `${t(n < 100 ? +n.toPrecision(2) : Math.round(n))} ${es ? 'años' : 'years'}`
  return `${t(n * 365.25)} ${es ? 'días' : 'days'}`
}
const power = (v: number): string => `10${String(Math.round(Math.log10(v))).replace(/-/, '⁻').replace(/\d/g, (c) => SUP[+c]!)}`
/** Cualquier duración, de una fracción de segundo a mucho más que la edad del universo. */
export function anyTime(y: number, l: Lang): string {
  const es = l === 'es', s = Math.abs(y) * 31557600
  if (s < 1e-3) return `${power(s)} s`
  if (s < 60) return `${num(s, l)} s`
  if (s < 86400) return duration(s / 86400, l)
  if (y >= 1e15) return `${power(y)} ${es ? 'años' : 'years'}`
  return years(y, l)
}
