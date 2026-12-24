/**
 * Modos de escala. La lógica astronómica trabaja en UA/km; aquí se traduce a
 * unidades de escena. Marco de escena: +Y = norte de la eclíptica.
 */
import { AU_KM, type Vec3 } from '@/astronomy/constants'
import { moonGeocentric } from '@/astronomy/moon'
import { planetAt, type ProbeState } from '@/astronomy/probes'
import { getBody, reachOf, type BodyData } from '@/data'

export type ScaleMode = 'visual' | 'real' | 'compare'

const EARTH_R = 6371
/** Unidades de escena por UA en modo realista. */
export const REAL_AU = 10_000
export const KM_TO_REAL = REAL_AU / AU_KM
const VISUAL_K = 60
const VISUAL_P = 0.55
const MIN_REAL = 0.0007

export const visualDistance = (au: number): number => VISUAL_K * Math.pow(au, VISUAL_P)
/** Exponente y factor usados también por los shaders de los cinturones. */
export const BELT_SCALE = { visual: [VISUAL_K, VISUAL_P], real: [REAL_AU, 1] } as const

/** Luna de un asteroide: son tan pequeños que se amplían juntos, sin alterar sus proporciones. */
const asteroidMoon = (b: BodyData): BodyData | null => (b.kind === 'asteroid' && b.parent !== undefined && b.parent !== 'sun' ? getBody(b.parent) : null)

/** Las que se quedan junto a la Tierra, la Luna o Marte se dibujan menores: allí las otras taparían medio mundo. */
const SMALL_CRAFT = new Set(['webb', 'vostok1', 'apollo11', 'apollo13', 'artemis1', 'artemis2', 'curiosity', 'perseverance', 'ingenuity'])
export const isSmallCraft = (id: string): boolean => SMALL_CRAFT.has(id)

export function bodyRadius(b: BodyData, mode: ScaleMode): number {
  if (mode === 'compare') return b.radiusKm / EARTH_R
  const main = asteroidMoon(b)
  if (main) return (bodyRadius(main, mode) * b.radiusKm) / main.radiusKm
  if (mode === 'real') return Math.max(MIN_REAL, b.radiusKm * KM_TO_REAL)
  if (b.kind === 'star') return 11
  if (b.kind === 'station' || (b.kind === 'probe' && isSmallCraft(b.id))) return b.id === 'ingenuity' ? 0.02 : 0.035
  if (b.kind === 'probe') return 0.16
  if (b.kind === 'comet' || b.kind === 'interstellar') return 0.12
  return Math.max(0.07, Math.pow(b.radiusKm / EARTH_R, 0.6))
}

/** Eclíptica (x, y, z) → escena (x, z, −y). */
export const toScene = (v: Vec3): Vec3 => [v[0], v[2], -v[1]]

export function heliocentricToScene(au: Vec3, mode: ScaleMode): Vec3 {
  const r = Math.hypot(au[0], au[1], au[2])
  if (r === 0) return [0, 0, 0]
  const k = mode === 'visual' ? visualDistance(r) / r : REAL_AU
  return toScene([au[0] * k, au[1] * k, au[2] * k])
}

/** Vector relativo de un satélite (UA) a unidades de escena. */
export function satelliteToScene(rel: Vec3, b: BodyData, mode: ScaleMode): Vec3 {
  const main = asteroidMoon(b)
  if (main) {
    const k = (bodyRadius(main, mode) * AU_KM) / main.radiusKm
    return toScene([rel[0] * k, rel[1] * k, rel[2] * k])
  }
  if (mode !== 'visual') return toScene([rel[0] * REAL_AU, rel[1] * REAL_AU, rel[2] * REAL_AU])
  const parent = getBody(b.parent!)
  const d = Math.hypot(rel[0], rel[1], rel[2])
  const x = (d * AU_KM) / parent.radiusKm
  const g = b.kind === 'station' ? lifted(x) : 1.7 * Math.pow(x, 0.35)
  const k = (bodyRadius(parent, mode) * g) / d
  return toScene([rel[0] * k, rel[1] * k, rel[2] * k])
}

/**
 * Posición, respecto a la Tierra, de algo que pasa cerca de ella. En la escala visual la Tierra está
 * ampliada: con las distancias al Sol, quedaría dentro. Hasta la Luna se usa la escala de los satélites
 * y más allá se pasa poco a poco a la del resto del sistema solar.
 */
export function nearEarthToScene(rel: Vec3, earth: Vec3, mode: ScaleMode): Vec3 {
  const a = heliocentricToScene([earth[0] + rel[0], earth[1] + rel[1], earth[2] + rel[2]], mode), b = heliocentricToScene(earth, mode)
  const far: Vec3 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
  if (mode !== 'visual') return far
  const d = Math.hypot(...rel), x = (d * AU_KM) / EARTH_R, L = Math.hypot(...far)
  if (d === 0 || L === 0) return far
  const base = 1.7 * Math.pow(Math.min(x, 60), 0.35)
  const fade = Math.max(0, Math.min(1, (d - 0.12) / 0.28)), w = 1 - fade * fade * (3 - 2 * fade)
  const len = x <= 60 ? base : L + (Math.hypot(base, L) - L) * w
  const dir = toScene([rel[0] / d, rel[1] / d, rel[2] / d])
  // La escala visual comprime más en la dirección del Sol: de cerca manda la dirección real.
  const mix = [0, 1, 2].map((k) => dir[k]! * w + (far[k]! / L) * (1 - w)), m = Math.hypot(...mix)
  return mix.map((v) => (v / m) * len) as unknown as Vec3
}

/** Lo más cerca del centro que pasa una sonda en la escala visual: el Sol ampliado mide 11. */
const SUN_CLEAR = 16
/** Radios de planeta a partir de los que un sobrevuelo usa las distancias al Sol. En órbita no hay límite. */
const FLYBY_REACH = 30

/** Posición de una sonda. Junto a un planeta ampliado se separa de él como sus lunas, y lejos vuelve a su sitio. */
export function probeToScene(st: ProbeState, jd: number, mode: ScaleMode): Vec3 {
  const p = heliocentricToScene(st.au, mode)
  if (mode !== 'visual') return p
  const r = Math.hypot(...p), k = (r ** 4 + SUN_CLEAR ** 4) ** 0.25 / r
  const free: Vec3 = [p[0] * k, p[1] * k, p[2] * k]
  if (!st.near) return free
  const { planet, rel, w, stay } = st.near, c = heliocentricToScene(planetAt(planet, jd), mode), b = getBody(planet)
  const far = [free[0] - c[0], free[1] - c[1], free[2] - c[2]], L = Math.hypot(...far), d = Math.hypot(...rel)
  const x = (d * AU_KM) / b.radiusKm, low = stay && planet === 'earth', base = bodyRadius(b, mode) * (low ? lifted(x) : squeeze(stay ? x : 1 / Math.hypot(1 / x, 1 / FLYBY_REACH)))
  const len = Math.hypot(base * w, stay ? L * (1 - w) : L), dir = toScene([rel[0] / d, rel[1] / d, rel[2] / d])
  // La escala visual comprime más en la dirección del Sol: de cerca manda la dirección real.
  const mix = [0, 1, 2].map((i) => dir[i]! * w + (far[i]! / L) * (1 - w)), m = Math.hypot(...mix)
  const at = [0, 1, 2].map((i) => c[i]! + (mix[i]! / m) * len) as unknown as Vec3, { moon } = st.near
  return moon && moon.w > 0 ? byMoon(at, c, moon, jd) : at
}
/** Junto a la Luna, que también está ampliada, manda la distancia a ella. */
const MOON_REACH = 12
function byMoon(at: Vec3, earth: Vec3, { rel, w }: { rel: Vec3; w: number }, jd: number): Vec3 {
  const b = getBody('moon'), o = satelliteToScene(moonGeocentric(jd), b, 'visual'), c: Vec3 = [earth[0] + o[0], earth[1] + o[1], earth[2] + o[2]]
  const far = [at[0] - c[0], at[1] - c[1], at[2] - c[2]], L = Math.hypot(...far) || 1e-9, near = moonToScene(rel, 'visual'), d = Math.hypot(...near), x = (Math.hypot(...rel) * AU_KM) / b.radiusKm
  const len = Math.hypot(bodyRadius(b, 'visual') * lifted(1 / Math.hypot(1 / x, 1 / MOON_REACH)) * w, L), mix = [0, 1, 2].map((i) => (near[i]! / d) * w + (far[i]! / L) * (1 - w)), m = Math.hypot(...mix)
  return [0, 1, 2].map((i) => c[i]! + (mix[i]! / m) * len) as unknown as Vec3
}
/** Vector respecto a la Luna, para dibujar las vueltas que se le dan. */
export function moonToScene(rel: Vec3, mode: ScaleMode): Vec3 {
  const b = getBody('moon'), d = Math.hypot(...rel), k = mode === 'visual' ? (bodyRadius(b, mode) * lifted((d * AU_KM) / b.radiusKm)) / d : REAL_AU
  return toScene([rel[0] * k, rel[1] * k, rel[2] * k])
}

/** Vector respecto a un planeta en torno al que gira una sonda. */
export function orbitToScene(rel: Vec3, planet: string, mode: ScaleMode): Vec3 {
  const b = getBody(planet), d = Math.hypot(...rel)
  const k = mode === 'visual' ? (bodyRadius(b, mode) * squeeze((d * AU_KM) / b.radiusKm)) / d : REAL_AU
  return toScene([rel[0] * k, rel[1] * k, rel[2] * k])
}

export interface CompareSlot { id: string; x: number }
/** Fila del modo comparativo: radios proporcionales y separación común. */
export function compareLayout(ids: readonly string[]): { slots: CompareSlot[]; width: number; maxR: number } {
  const radii = ids.map((id) => bodyRadius(getBody(id), 'compare') * (id === 'saturn' ? 2.35 : reachOf(getBody(id))))
  const maxR = Math.max(...radii)
  const gap = Math.max(Math.min(0.35, maxR * 0.9), maxR * 0.16)
  let x = 0
  const slots = ids.map((id, i) => {
    x += radii[i]!
    const s = { id, x }
    x += radii[i]! + gap
    return s
  })
  const width = Math.max(0, x - gap)
  return { slots: slots.map((s) => ({ ...s, x: s.x - width / 2 })), width, maxR }
}

/**
 * De radios reales a radios mostrados alrededor de un planeta, con la misma compresión que sus lunas.
 * Cerca del planeta casi no cambia. El sombreador de las magnetosferas usa la misma fórmula.
 */
export const squeeze = (x: number): number => (x ** -6 + (1.7 * x ** 0.35) ** -6) ** (-1 / 6)
/** Las órbitas bajas se separan un poco más: la nave, ampliada, rozaría el suelo. */
export const lifted = (x: number): number => squeeze(Math.max(1, x)) + 0.12 * Math.min(1, Math.max(0, x - 1) / 0.02) * Math.exp(-3 * Math.max(0, x - 1))
