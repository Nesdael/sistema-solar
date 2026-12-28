/** Exploración a pie: dónde está la persona, hacia dónde mira, cómo se mueve con la gravedad del lugar y qué hora es. */
import { create } from 'zustand'
import { DEG } from '@/astronomy/constants'
import { dayLength, groundSky, JUMP_SPEED, nextMoment, SEEN, sunAltitude, type GroundSky, type Moment } from '@/astronomy/ground'
import { orbitalPeriod } from '@/astronomy/ephemeris'
import { nowJd } from '@/astronomy/time'
import { GIANTS, giantAir, GROUNDS, heightAt, type Spot } from '@/data/grounds'
import { cell, landing, terrainOf, type Terrain } from './terrain'

export const GROUND_RATES = [1, 60, 600, 3600, 21600] as const
export const EYES = 1.7
/** Aceleración de los propulsores del vuelo y altura mayor, en m. */
export const FLY_TOP = 2500

export interface GroundState {
  /** Mundo al que ya se ha llegado: hasta entonces no hay medidas que enseñar. */
  body: string
  site: string
  jd: number
  rate: number
  playing: boolean
  sky: GroundSky | null
  names: boolean
  lamp: boolean
  fly: boolean
  /** Titán sin neblina. */
  clear: boolean
  /** Altura sobre el suelo y sobre la referencia, en m; en los gigantes, en km sobre el nivel de 1 bar. */
  above: number
  lon: number
  lat: number
  walked: number
  jump: { height: number; time: number } | null
  /** Preparación del terreno, de 0 a 1. */
  ready: number
}
export const useGround = create<GroundState>()(() => ({ body: '', site: '', jd: 0, rate: 1, playing: true, sky: null, names: true, lamp: false, fly: false, clear: false, above: 0, lon: 0, lat: 0, walked: 0, jump: null, ready: 0 }))

export interface Mover { forward: number; right: number; up: number; fast: boolean; slow: boolean }
/** Lo que cambia en cada cuadro, fuera de React. */
export const gr = {
  body: '',
  spot: null as Spot | null,
  terrain: null as Terrain | null,
  jd: 0,
  sky: null as GroundSky | null,
  /** Posición en m; y es la de los ojos. */
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
  grounded: true, air: 0, peak: 0, floor: 0, walked: 0,
  yaw: 0, pitch: 0, goalYaw: 0, goalPitch: 0,
  /** Gigantes: altura en km sobre el nivel de 1 bar. */
  h: 0,
  keys: { forward: 0, right: 0, up: 0, fast: false, slow: false } as Mover,
  stick: { forward: 0, right: 0, up: 0 },
  /** Gatillos de un mando, de 0 a 1. */
  pad: { fast: 0, slow: 0 },
  version: 0,
}

const surfaceKm = (id: string): number => GROUNDS[id]?.km ?? GIANTS[id]!.km
/** Piedra de una casilla, o nada. `grid` 0: piedras pequeñas; 1: bloques. */
export const GRIDS = [2.3, 17] as const
export interface Rock { x: number; z: number; r: number; k: number }
export function rockAt(s: Spot, seed: number, grid: 0 | 1, i: number, j: number): Rock | null {
  const a = cell(i, j, seed + 71 + grid), { n, max } = s.rock
  if (a > n * (grid ? 0.55 : 0.9)) return null
  const top = grid ? max : Math.min(max, 0.42), low = grid ? Math.min(0.42, max * 0.5) : 0.035, q = cell(j, i, seed + 5 + grid)
  // Muchas pequeñas y pocas grandes.
  const r = low * (top / low) ** (q * q * q * 1.05), size = GRIDS[grid]
  return { x: (i + 0.15 + 0.7 * cell(i, j, seed + 11)) * size, z: (j + 0.15 + 0.7 * cell(i, j, seed + 13)) * size, r, k: cell(i, j, seed + 17) }
}

const aimAt = (id: string | undefined): void => {
  const b = id === 'sun' ? gr.sky?.sun : gr.sky?.bodies.find((x) => x.id === id), p = gr.spot?.plumes?.[0]
  if (id === 'plume' && p) { gr.goalYaw = p.az * DEG; gr.goalPitch = 0.2 } else if (b) { gr.goalYaw = b.az * DEG; gr.goalPitch = Math.max(-0.1, Math.min(1.4, b.alt * DEG)) }
}
export const lookAt = (id: string): void => {
  aimAt(id)
  // Por el camino más corto.
  while (gr.goalYaw - gr.yaw > Math.PI) gr.goalYaw -= 2 * Math.PI
  while (gr.goalYaw - gr.yaw < -Math.PI) gr.goalYaw += 2 * Math.PI
}

const refresh = (): void => { const s = useGround.getState(); gr.sky = groundSky(gr.body, s.lon, s.lat, gr.jd, surfaceKm(gr.body)) }
export const sitesOf = (id: string): readonly Spot[] => GROUNDS[id]?.sites ?? []

/** Llega a un mundo. Sin lugar, al primero de la lista. Se busca una hora con luz. */
export function land(id: string, site?: string, keepTime = false): void {
  const clear = gr.body === id && useGround.getState().clear
  const spot = sitesOf(id).find((s) => s.id === site) ?? sitesOf(id)[0] ?? null, giant = GIANTS[id]
  gr.body = id; gr.spot = spot; gr.version++
  gr.terrain = spot ? terrainOf(`${id}-${spot.id}`, spot.recipe) : null
  const at = spot && gr.terrain ? landing(gr.terrain, spot.liquid?.level) : { x: 0, z: 0 }
  Object.assign(gr, { x: at.x, z: at.z, vx: 0, vy: 0, vz: 0, grounded: true, air: 0, peak: 0, walked: 0, h: giant ? heightAt(giant, giant.decks[0]!.p * 0.5) : 0, pitch: giant ? -0.12 : 0 })
  gr.floor = gr.terrain?.height(at.x, at.z) ?? 0
  gr.y = gr.floor + EYES
  Object.assign(gr.keys, { forward: 0, right: 0, up: 0, fast: false, slow: false })
  const lon = spot?.lon ?? giant!.lon, lat = spot?.lat ?? giant!.lat
  if (!keepTime || !gr.jd) gr.jd = nowJd()
  useGround.setState({ body: id, site: spot?.id ?? '', lon, lat, walked: 0, jump: null, fly: false, clear, ready: giant ? 1 : 0, rate: 1, playing: true, above: 0 })
  refresh()
  const face = spot?.face
  if (!keepTime && face && face !== 'plume') {
    // Una hora con el Sol arriba y el astro que da nombre a la vista bien iluminado.
    const from = gr.jd, day = dayLength(id, from)
    let best = -1, when = from
    for (let i = 0; i < 60; i++) { gr.jd = from + (day * i) / 60; refresh(); const { alt } = gr.sky!.sun, b = gr.sky!.bodies.find((x) => x.id === face)!, v = (alt > 7 && alt < 55 ? 2 : alt > 1 ? 1 : 0) + (b.alt > 0 ? b.lit : 0) - i * 0.002; if (v > best) { best = v; when = gr.jd } }
    gr.jd = when; refresh()
  }
  // De noche no se vería casi nada: se adelanta hasta la mañana.
  if (!keepTime && gr.sky!.sun.alt < (face ? 3 : 8)) {
    const t = nextMoment(id, lon, lat, gr.jd, 'sunrise'), n = nextMoment(id, lon, lat, t ?? gr.jd, 'noon')
    gr.jd = t && n ? t + (n - t) * 0.35 : (n ?? gr.jd); refresh()
    if (gr.sky!.sun.alt < 1) {
      // Noche polar: se busca la época del año con más luz.
      const from = gr.jd, year = orbitalPeriod(SEEN[id]?.parent ?? id)
      let top = -99, when = from
      for (let i = 0; i < 700; i++) { const at = from + (year * i) / 700, a = sunAltitude(id, lon, lat, at); if (a > top + 0.02) { top = a; when = at } }
      gr.jd = when; refresh()
    }
  }
  aimAt(spot?.face ?? 'sun')
  const hazy = id === 'titan' && !clear
  // Con el Sol a un lado se aprecia mejor el relieve.
  if (!spot?.face) gr.goalYaw += 1.9
  if (spot?.liquid && (!spot.face || hazy)) {
    // Hacia el agua: el rumbo con el terreno más bajo.
    let low = Infinity
    for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12, h = [60, 150, 300, 600].reduce((t, d) => t + Math.max(spot.liquid!.level - 4, gr.terrain!.height(at.x + Math.sin(a) * d, at.z - Math.cos(a) * d)), 0); if (h < low) { low = h; gr.goalYaw = a } }
    gr.goalPitch = 0
  }
  if (!spot?.face || gr.goalPitch < 0.05) gr.goalPitch = 0.03
  gr.goalPitch = Math.min(gr.goalPitch, 0.24)
  if (giant) gr.goalPitch = -0.1
  gr.yaw = gr.goalYaw; gr.pitch = gr.goalPitch
  useGround.setState({ jd: gr.jd, sky: gr.sky })
}
export function setGroundTime(jd: number): void { gr.jd = jd; refresh(); useGround.setState({ jd, sky: gr.sky }) }
/** Adelanta el reloj al próximo amanecer, mediodía, ocaso o medianoche. Falso si allí no ocurre. */
export function goMoment(m: Moment): boolean {
  const { lon, lat } = useGround.getState(), t = nextMoment(gr.body, lon, lat, gr.jd, m)
  if (t === null) return false
  setGroundTime(t)
  useGround.setState({ rate: 1 })
  if (m === 'sunrise' || m === 'sunset') { lookAt('sun'); gr.goalPitch = 0.06 }
  return true
}
export function turnHead(dx: number, dy: number): void { gr.goalYaw += dx; gr.goalPitch = Math.max(-1.5, Math.min(1.5, gr.goalPitch + dy)) }
export function setFly(on: boolean): void { useGround.setState({ fly: on }); if (on && gr.grounded) { gr.vy = 6; gr.grounded = false } }
export function hop(): void { if (gr.grounded && !useGround.getState().fly && gr.terrain) { gr.vy = JUMP_SPEED; gr.grounded = false; gr.air = 0; gr.peak = gr.y } }

let shown = 0
export function tickGround(dt: number, reduced: boolean): void {
  const st = useGround.getState()
  if (st.playing) gr.jd += (Math.min(dt, 0.2) * st.rate) / 86400
  dt = Math.min(dt, 0.06)
  const k = reduced ? 1 : 1 - Math.exp(-dt * 11)
  gr.yaw += (gr.goalYaw - gr.yaw) * k; gr.pitch += (gr.goalPitch - gr.pitch) * k
  const m = gr.keys, f = Math.max(-1, Math.min(1, m.forward + gr.stick.forward)), r = Math.max(-1, Math.min(1, m.right + gr.stick.right)), up = Math.max(-1, Math.min(1, m.up + gr.stick.up))
  const pace = (m.fast ? 4 : 1 + gr.pad.fast * 3) * (m.slow ? 0.35 : 1 - gr.pad.slow * 0.65), n = Math.max(1, Math.hypot(f, r)), sin = Math.sin(gr.yaw), cos = Math.cos(gr.yaw)
  const giant = GIANTS[gr.body], world = GROUNDS[gr.body], t = gr.terrain
  if (giant) {
    // En metros por segundo sería imposible notar el avance: se cruza la nube a unos 300 m/s.
    const v = 0.3 * pace * (m.fast ? 2.5 : 1 + gr.pad.fast * 1.5), ease = 1 - Math.exp(-dt * 2)
    gr.vx += (((sin * f + cos * r) / n) * v - gr.vx) * ease; gr.vz += (((-cos * f + sin * r) / n) * v - gr.vz) * ease
    gr.vy += ((up + (f * Math.sin(gr.pitch)) * 0.8) * v * 1.4 - gr.vy) * ease
    gr.x += gr.vx * dt; gr.z += gr.vz * dt
    gr.h = Math.max(heightAt(giant, giant.limit.p), Math.min(heightAt(giant, 0.09), gr.h + gr.vy * dt))
  } else if (world && t) {
    const h0 = t.height(gr.x, gr.z), over = gr.y - EYES - h0, v = st.fly ? Math.min(160, 9 + over * 0.35) * (m.fast ? 3 : 1 + gr.pad.fast * 2) * (m.slow ? 0.35 : 1 - gr.pad.slow * 0.65) : 2.4 * pace
    const ease = 1 - Math.exp(-dt * (st.fly ? 3 : gr.grounded ? 10 : 0.9))
    gr.vx += (((sin * f + cos * r) / n) * v - gr.vx) * ease; gr.vz += (((-cos * f + sin * r) / n) * v - gr.vz) * ease
    let nx = gr.x + gr.vx * dt, nz = gr.z + gr.vz * dt
    if (!st.fly) {
      // Las laderas empinadas frenan y las piedras grandes se rodean.
      const step = Math.hypot(nx - gr.x, nz - gr.z), rise = step > 1e-5 ? (t.height(nx, nz) - h0) / step : 0
      if (rise > 0.75 && gr.grounded) { const c = Math.max(0, 1 - (rise - 0.75) * 1.6); nx = gr.x + (nx - gr.x) * c; nz = gr.z + (nz - gr.z) * c }
      if (over < 2.5 && gr.spot) for (const g of [0, 1] as const) {
        const s = GRIDS[g], ci = Math.round(nx / s - 0.5), cj = Math.round(nz / s - 0.5)
        for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
          const q = rockAt(gr.spot, t.seed, g, i, j)
          if (!q || q.r < 0.3 || over > q.r) continue
          const dx = nx - q.x, dz = nz - q.z, d = Math.hypot(dx, dz) || 1, want = q.r + 0.35
          if (d < want) { nx = q.x + (dx / d) * want; nz = q.z + (dz / d) * want }
        }
      }
      const liquid = gr.spot?.liquid
      if (liquid && t.height(nx, nz) < liquid.level - (liquid.kind === 'lava' ? 0.02 : 0.7)) { nx = gr.x; nz = gr.z; gr.vx = gr.vz = 0 }
    }
    if (gr.grounded || st.fly) gr.walked += Math.hypot(nx - gr.x, nz - gr.z)
    gr.x = nx; gr.z = nz
    const liquid = gr.spot?.liquid, ground = Math.max(t.height(nx, nz), st.fly && liquid ? liquid.level : -Infinity), foot = ground + EYES
    if (st.fly) {
      gr.vy += (up * Math.min(90, 6 + over * 0.4) * (m.fast ? 2 : 1) - gr.vy) * ease
      gr.y = Math.max(foot, Math.min(ground + FLY_TOP, gr.y + gr.vy * dt)); gr.grounded = false
    } else if (gr.grounded) {
      // Al bajar una cuesta suave se sigue pisando.
      if (gr.y - foot > 0.6 + Math.hypot(gr.vx, gr.vz) * dt) { gr.grounded = false; gr.air = 0; gr.vy = 0; gr.peak = gr.y } else gr.y += (foot - gr.y) * (1 - Math.exp(-dt * 18))
    } else {
      gr.vy -= world.g * dt; gr.y += gr.vy * dt; gr.air += dt; gr.peak = Math.max(gr.peak, gr.y)
      if (gr.y <= foot) { if (gr.air > 0.25) useGround.setState({ jump: { height: gr.peak - gr.floor - EYES, time: gr.air } }); gr.y = foot; gr.vy = 0; gr.grounded = true }
    }
    if (gr.grounded) gr.floor = ground
  }
  const { lon, lat } = placeNow()
  if (!gr.sky || Math.abs(gr.sky.jd - gr.jd) > 0.3 / 86400) gr.sky = groundSky(gr.body, lon, lat, gr.jd, surfaceKm(gr.body))
  const now = performance.now()
  if (now - shown > 200) { shown = now; useGround.setState({ jd: gr.jd, sky: gr.sky, lon, lat, walked: gr.walked, above: giant ? gr.h : gr.y - EYES - (t?.height(gr.x, gr.z) ?? 0) }) }
}
/** Longitud y latitud de donde se está: el lugar de llegada más lo andado. */
export function placeNow(): { lon: number; lat: number } {
  const g = GIANTS[gr.body], s = gr.spot, k = g ? 1 : 0.001, km = surfaceKm(gr.body), lat0 = s?.lat ?? g!.lat, lon0 = s?.lon ?? g!.lon
  const lat = Math.max(-89.99, Math.min(89.99, lat0 - (gr.z * k) / km / DEG)), lon = lon0 + (gr.x * k) / (km * Math.max(0.002, Math.cos(lat * DEG))) / DEG
  return { lon: ((((lon + 180) % 360) + 360) % 360) - 180, lat }
}
/** Datos del aire donde se está. */
export function airNow(): { pressure: number; temp: number } {
  const g = GIANTS[gr.body]
  if (g) { const a = giantAir(g, gr.h); return { pressure: a.p * 1e5, temp: a.t } }
  const w = GROUNDS[gr.body]!, s = gr.spot!, h = (s.elev ?? 0) + gr.floor
  return { pressure: w.pressure(h), temp: w.temp(gr.sky?.sun.alt ?? 0, s.lat, h, s) }
}
/** Magnitud aparente de un astro visto como un punto. */
export function magnitude(id: string, size: number, lit: number, au: number): number { return -26.74 - 2.5 * Math.log10(Math.max(1e-22, (SEEN[id]!.albedo * size * size * Math.max(0.002, lit ** 1.5)) / (au * au))) }
