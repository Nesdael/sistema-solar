/**
 * Vida de una estrella según su masa inicial. Modelo sencillo: ajustes de Tout et al. (1996) para el
 * nacimiento y de Hurley et al. (2000) para las duraciones, y valores típicos entre medias.
 * Para el Sol se usa la tabla de Schröder y Smith (2008).
 */
import { radiusOf, SUN_TEMP } from './starPhysics'

export type StageId = 'cloud' | 'proto' | 'pre' | 'main' | 'sub' | 'giant' | 'helium' | 'agb' | 'planetary' | 'white' | 'blue' | 'super' | 'wolf' | 'supernova' | 'neutron' | 'hole' | 'brown'
/** Momento de una etapa: fracción recorrida, luminosidad, radio y masa solares. */
export interface Key { f: number; L: number; R: number; M: number }
/** Años contados desde que empieza la fusión; antes, negativos. `end` es el final representado. */
export interface Stage { id: StageId; start: number; end: number; keys: readonly Key[]; /** La última etapa no termina ahí. */ last?: true }
export interface Now { L: number; R: number; T: number; M: number; age: number }

export const MASS_MIN = 0.05, MASS_MAX = 60
export const BROWN = 0.08, SMALL = 0.25, HEAVY = 8, STRIPPED = 30, HOLE = 20

/** Luminosidad y radio al empezar a brillar, con la composición del Sol. */
export function zams(m: number): { L: number; R: number } {
  const L = (0.3970417 * m ** 5.5 + 8.527626 * m ** 11) / (0.00025546 + m ** 3 + 5.432889 * m ** 5 + 5.563579 * m ** 7 + 0.7886606 * m ** 8 + 0.00586685 * m ** 9.5)
  const R = (1.715359 * m ** 2.5 + 6.597788 * m ** 6.5 + 10.08855 * m ** 11 + 1.012495 * m ** 19 + 0.07490166 * m ** 19.5) / (0.01077422 + 3.082234 * m ** 2 + 17.84778 * m ** 8.5 + m ** 18.5 + 0.00022582 * m ** 19.5)
  return { L, R }
}
/** Años que dura el hidrógeno del centro. */
export const mainYears = (m: number): number => 0.95e6 * ((1593.89 + 2706.708 * m ** 4 + 146.6143 * m ** 5.5 + m ** 7) / (0.0414196 * m ** 2 + 0.3426349 * m ** 7))
/** Masa de la enana blanca que queda (Kalirai et al. 2008). */
export const whiteMass = (m: number): number => (m < SMALL ? m * 0.95 : m < 0.6 ? m * 0.8 : Math.min(1.35, Math.max(0.5, 0.109 * m + 0.394)))
/** Radio de una enana blanca en radios solares (Nauenberg 1972): cuanta más masa, más pequeña. */
export const whiteRadius = (m: number): number => 0.0115 * Math.sqrt((1.44 / m) ** (2 / 3) - (m / 1.44) ** (2 / 3))
/** Radio de una estrella de neutrones de unos 12 km y horizonte de un agujero negro, en radios solares. */
export const NEUTRON_R = 12 / 695700
export const holeRadius = (m: number): number => (2.953 * m) / 695700
/** Masa del agujero negro: muy incierta, porque depende de los vientos. */
export const holeMass = (m: number): number => Math.max(5, m * 0.3)

const temp = (L: number, R: number): number => SUN_TEMP * L ** 0.25 / Math.sqrt(R)
const key = (f: number, L: number, R: number, M: number): Key => ({ f, L, R, M })
const at = (f: number, L: number, T: number, M: number): Key => key(f, L, radiusOf(L, T), M)
const mix = (a: number, b: number, t: number): number => a * (b / a) ** t

/** Enfriamiento de una enana blanca, a los años dados. */
const cooling = (years: number, m: number): number => 1.1e-3 * (m / 0.6) * Math.max(3e5, years) ** -1.4 * 1e9 ** 1.4
function whites(start: number, m: number, last: number): Stage {
  const r = whiteRadius(m), times = [0, 0.25, 0.5, 0.75, 1]
  return { id: 'white', start, end: start + last, last: true, keys: times.map((f) => key(f, cooling(3e5 * (last / 3e5) ** f, m), r, m)) }
}

export function life(m: number): Stage[] {
  const out: Stage[] = [], z = zams(Math.max(BROWN, m)), pre = Math.min(1e9, Math.max(3e4, 4e7 * m ** -2.5)), proto = 5e5
  const birth = -(pre + proto)
  out.push({ id: 'cloud', start: birth - 1e6, end: birth, keys: [key(0, 1e-3, 4e6, m), key(1, 0.1, 2e5, m)] })
  if (m < BROWN) {
    out.push({ id: 'proto', start: birth, end: birth + proto, keys: [at(0, 0.02, 2400, m * 0.3), at(1, 0.03, 2800, m)] })
    // Sin fusión de hidrógeno: brilla por el calor de haberse encogido, y se apaga.
    out.push({ id: 'brown', start: birth + proto, end: 1e10, last: true, keys: [at(0, 0.03, 2800, m), at(0.35, 2e-3 * (m / 0.05) ** 2, 2500, m), at(0.7, 5e-5 * (m / 0.05) ** 2.6, 1500, m), at(1, 1.2e-6 * (m / 0.05) ** 2.6, 750, m)] })
    return out
  }
  out.push({ id: 'proto', start: birth, end: birth + proto, keys: [at(0, 1.5 * z.L ** 0.7, 3000, m * 0.2), at(1, 4 * z.L ** 0.75, Math.min(30000, 3600 * m ** 0.6), m * 0.95)] })
  out.push({ id: 'pre', start: -pre, end: 0, keys: [key(0, 3 * z.L ** 0.8, z.R * 3, m), key(0.6, 0.9 * z.L, z.R * 1.35, m), key(1, z.L, z.R, m)] })
  if (m >= HEAVY) {
    const t = mainYears(m), He = t * 0.1, big = z.L * 2.4, left = m * (m < 20 ? 0.8 : m < STRIPPED ? 0.6 : 0.4), lost = m * (m > 25 ? 0.85 : 0.96)
    out.push({ id: 'main', start: 0, end: t, keys: [key(0, z.L, z.R, m), key(0.6, z.L * 1.45, z.R * 1.4, (m + lost) / 2), key(1, z.L * 2.1, z.R * 2.5, lost)] })
    out.push({ id: 'super', start: t, end: t + He * (m < STRIPPED ? 1 : 0.4), keys: [key(0, z.L * 2.1, z.R * 2.5, lost), at(0.25, big, 9000, lost), at(0.4, big, m < STRIPPED ? 3700 : 6500, lost * 0.97), at(1, big * 1.25, m < STRIPPED ? 3500 : 8000, m < STRIPPED ? left : lost * 0.6)] })
    if (m >= STRIPPED) out.push({ id: 'wolf', start: t + He * 0.4, end: t + He, keys: [at(0, big * 1.25, 30000, lost * 0.6), at(0.3, big, 70000, m * 0.48), at(1, big * 0.9, 110000, left)] })
    const boom = t + He, R0 = out.at(-1)!.keys.at(-1)!.R, rest = m < HOLE ? 1.4 : holeMass(m)
    // Meses de brillo; el gas se sigue abriendo durante miles de años.
    out.push({ id: 'supernova', start: boom, end: boom + 2, keys: [key(0, big * 1.25, R0, left), at(0.06, 2e9, 12000, left), at(0.3, 4e8, 6000, left), at(1, 1e6, 4500, left)] })
    if (m < HOLE) out.push({ id: 'neutron', start: boom + 2, end: boom + 1e7, last: true, keys: [key(0, 5, NEUTRON_R, rest), key(0.5, 0.05, NEUTRON_R, rest), key(1, 1e-4, NEUTRON_R, rest)] })
    else out.push({ id: 'hole', start: boom + 2, end: boom + 1e9, last: true, keys: [key(0, 1e-9, holeRadius(rest), rest), key(1, 1e-9, holeRadius(rest), rest)] })
    return out
  }
  const t = mainYears(m), LT = z.L * (m < SMALL ? 4 : 2.6), RT = z.R * (m < SMALL ? 1.25 : m < 1.2 ? 1.6 : 2), W = whiteMass(m)
  out.push({ id: 'main', start: 0, end: t, keys: [key(0, z.L, z.R, m), key(0.5, mix(z.L, LT, 0.38), mix(z.R, RT, 0.33), m), key(1, LT, RT, m)] })
  if (m < SMALL) {
    // Nunca llega a gigante: se calienta y se vuelve azul sin crecer apenas (Laughlin et al. 1997).
    out.push({ id: 'blue', start: t, end: t * 1.1, keys: [key(0, LT, RT, m), at(0.6, LT * 2.2, 6500, m), at(1, LT * 0.5, 9000, m)] })
    out.push(whites(t * 1.1, W, t * 0.5))
    return out
  }
  const bgb = t / 0.95, light = m < 2, LB = light ? Math.max(LT * 1.35, 2.2) : LT * 1.15, tip = light ? 2500 : Math.max(120, LT * 2.3), tTip = light ? 3000 : 4100
  const Tb = light ? 4900 : 5000, rise = light ? bgb * 0.06 : bgb * 0.01, He = light ? 1.1e8 : t * 0.2, Lh = light ? 55 : LT * 1.25, La = 4000 * m ** 1.25, Mr = light ? m * (m < 0.6 ? 0.85 : 0.75) : m * 0.99
  out.push({ id: 'sub', start: t, end: bgb, keys: [key(0, LT, RT, m), at(1, LB, Tb, m)] })
  out.push({ id: 'giant', start: bgb, end: bgb + rise, keys: [at(0, LB, Tb, m), at(0.6, mix(LB, tip, 0.35), mix(Tb, tTip, 0.35), m), at(1, tip, tTip, Mr)] })
  if (m < 0.5) {
    // Muy ligera para quemar helio: pierde la envoltura y queda una enana de helio.
    out.push(whites(bgb + rise, W, 1e10))
    return out
  }
  const h = bgb + rise, a = h + He, e = a + He * 0.12, Ma = Math.max(W * 1.03, Mr * 0.9)
  out.push({ id: 'helium', start: h, end: a, keys: [at(0, Lh * 0.95, light ? 4700 : 5200, Mr), at(0.5, Lh, light ? 4800 : 6200, Mr), at(1, Lh * 1.8, 4600, Mr)] })
  out.push({ id: 'agb', start: a, end: e, keys: [at(0, Lh * 1.8, 4600, Mr), at(0.6, mix(Lh * 1.8, La, 0.6), 3700, Ma), at(1, La, 3200, W * 1.03)] })
  out.push({ id: 'planetary', start: e, end: e + 2e4, keys: [at(0, La, 5000, W), at(0.3, La, 40000, W), at(0.7, La * 0.4, 130000, W), key(1, cooling(3e5, W), whiteRadius(W), W)] })
  out.push(whites(e + 2e4, W, 1e10))
  return out
}

/** Edad del Sol en la tabla, en años. */
export const SUN_AGE = 4.58e9
export const RSUN_PER_AU = 215.03
export function sunLife(): Stage[] {
  const base = life(1), g = 1e9, W = 0.54, end = 12.3 * g
  const st = (id: StageId, a: number, b: number, keys: Key[]): Stage => ({ id, start: a * g, end: b * g, keys })
  return [
    base[0]!, base[1]!, { ...base[2]!, keys: [key(0, 2.1, 2.7, 1), key(0.6, 0.63, 1.2, 1), key(1, 0.7, 0.89, 1)] },
    st('main', 0, 10, [key(0, 0.7, 0.89, 1), key(0.458, 1, 1, 1), key(0.713, 1.26, 1.11, 1), key(1, 1.84, 1.37, 1)]),
    st('sub', 10, 11.6, [key(0, 1.84, 1.37, 1), at(1, 2.7, 4900, 1)]),
    st('giant', 11.6, 12.17, [at(0, 2.7, 4900, 1), at(0.6, 30, 4350, 0.99), at(0.9, 500, 3500, 0.92), key(1, 2730, 256, 0.668)]),
    st('helium', 12.17, 12.28, [key(0, 53.7, 11.2, 0.668), key(1, 110, 19, 0.666)]),
    st('agb', 12.28, 12.3, [key(0, 110, 19, 0.666), key(0.8, 2090, 149, 0.546), key(1, 4170, 179, 0.544)]),
    { id: 'planetary', start: end, end: end + 2e4, keys: [at(0, 4000, 5000, W), at(0.3, 3800, 40000, W), at(0.7, 1200, 120000, W), key(1, cooling(3e5, W), whiteRadius(W), W)] },
    whites(end + 2e4, W, 1e10),
  ]
}

/** Estado dentro de una etapa. Los valores cambian en proporción, no en cantidad. */
export function stateAt(s: Stage, f: number): Now {
  const k = s.keys, x = Math.max(0, Math.min(1, f))
  let i = k.findIndex((q) => q.f >= x)
  if (i <= 0) i = Math.min(1, k.length - 1)
  const a = k[Math.max(0, i - 1)]!, b = k[i]!, t = b.f > a.f ? Math.max(0, Math.min(1, (x - a.f) / (b.f - a.f))) : 1
  const L = mix(a.L, b.L, t), R = mix(a.R, b.R, t)
  // El enfriamiento de los restos se recorre en proporción: los cambios rápidos son los primeros.
  const slow = s.id === 'white' || s.id === 'neutron' || s.id === 'hole', span = s.end - s.start, first = s.id === 'white' ? 3e5 : 1e3
  const age = slow ? s.start + (x ? first * (span / first) ** x : 0) : s.start + span * x
  return { L, R, T: temp(L, R), M: a.M + (b.M - a.M) * t, age }
}
/** Etapa y fracción que corresponden a una edad. */
export function placeAt(stages: readonly Stage[], age: number): { stage: number; f: number } {
  const i = Math.max(0, stages.findIndex((s) => age < s.end)), s = stages[i < 0 ? stages.length - 1 : i]!
  return { stage: i, f: Math.max(0, Math.min(1, (age - s.start) / (s.end - s.start))) }
}

/** Radio actual de cada planeta, en UA, cuando el Sol ha perdido masa: las órbitas se abren. */
export const orbitThen = (au: number, mass: number): number => au / mass
/**
 * El planeta ya ha acabado dentro del Sol. Se compara la órbita ensanchada con el radio de cada momento.
 * El factor de las mareas deja el límite en 1,15 UA de hoy, como en Schröder y Smith (2008).
 */
const TIDE = 1.445
export function engulfed(stages: readonly Stage[], stage: number, f: number, au: number): boolean {
  for (let i = 0; i <= stage; i++) {
    const s = stages[i]!
    if (s.start < 0) continue
    const top = i < stage ? 1 : f
    for (let k = 0; k <= 20; k++) { const n = stateAt(s, (top * k) / 20); if (au * RSUN_PER_AU < n.R * n.M * TIDE) return true }
  }
  return false
}
