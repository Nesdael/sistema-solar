/**
 * Satélites artificiales con datos de CelesTrak y el modelo SGP4. CelesTrak pide descargar cada grupo
 * una vez por actualización y parar ante cualquier error: por eso se guardan en el navegador.
 */
import { gstime, json2satrec, sgp4, type OMMJsonObject, type SatRec } from 'satellite.js'
import { EARTH_KM } from './geo'

export const SAT_GROUPS = ['visual', 'gnss', 'weather', 'geo'] as const
export type SatGroup = (typeof SAT_GROUPS)[number]
const URL_OF = (g: SatGroup): string => `https://celestrak.org/NORAD/elements/gp.php?GROUP=${g}&FORMAT=csv`
const STORE = 'orbita-satellites'
/** Los elementos se renuevan unas dos o tres veces al día. */
const FRESH_MS = 12 * 3600e3
/** Días a cada lado de la fecha de los datos en que la posición aún es útil. */
export const VALID_DAYS = 15
/** Por encima de esta velocidad (segundos por segundo) solo serían parpadeos. */
export const MAX_RATE = 3600

export interface Sat { id: string; name: string; group: SatGroup; rec: SatRec }

export function parseCsv(text: string): Record<string, string>[] {
  const [head, ...rows] = text.trim().split(/\r?\n/)
  const keys = head!.split(',')
  if (!keys.includes('MEAN_MOTION')) throw new Error('CSV inesperado')
  return rows.map((r) => { const v = r.split(','); return Object.fromEntries(keys.map((k, i) => [k, v[i] ?? ''])) }).filter((o) => o.NORAD_CAT_ID && o.EPOCH)
}

/** La Estación Espacial Internacional y lo que lleva acoplado ya se ven como un cuerpo propio. */
const DOCKED = /^(ISS|POISK|NAUKA|SOYUZ-MS|PROGRESS-MS|CREW DRAGON|CYGNUS|CSS \((WENTIAN|MENGTIAN)\)|TIANZHOU|SHENZHOU)/
export function buildSats(group: SatGroup, text: string): Sat[] {
  return parseCsv(text).flatMap((o): Sat[] => {
    const name = o.OBJECT_NAME ?? ''
    if (DOCKED.test(name)) return []
    const rec = json2satrec(o as unknown as OMMJsonObject)
    return rec.error ? [] : [{ id: o.NORAD_CAT_ID!, name: name === 'CSS (TIANHE)' ? 'Tiangong' : name === 'HST' ? 'Hubble' : name, group, rec }]
  })
}

async function fetchGroup(g: SatGroup): Promise<string> {
  const url = URL_OF(g)
  const store = 'caches' in globalThis ? await caches.open(STORE).catch(() => null) : null
  const old = await store?.match(url)
  if (old && Date.now() - Number(old.headers.get('x-saved')) < FRESH_MS) return old.text()
  try {
    const r = await fetch(url)
    if (!r.ok) throw new Error(`${r.status} CelesTrak`)
    const text = await r.text()
    parseCsv(text)
    await store?.put(url, new Response(text, { headers: { 'x-saved': String(Date.now()) } })).catch(() => undefined)
    return text
  } catch (e) {
    // Sin conexión valen los de la última vez, si no son demasiado antiguos.
    if (old && Date.now() - Number(old.headers.get('x-saved')) < VALID_DAYS * 86400e3) return old.text()
    throw e
  }
}
const groups = new Map<SatGroup, Promise<Sat[]>>()
/** Un grupo que falla no se vuelve a pedir hasta recargar la página. */
export function loadSats(g: SatGroup): Promise<Sat[]> {
  let p = groups.get(g)
  if (!p) groups.set(g, (p = fetchGroup(g).then((t) => buildSats(g, t))))
  return p
}

/** Posición y velocidad en radios terrestres y radios por segundo, en los ejes del modelo antes de girarlo con la Tierra. */
export function propagateSat(s: Sat, jd: number, out: Float32Array, o: number, vel: Float32Array): boolean {
  const minutes = (jd - s.rec.jdsatepoch) * 1440
  const r = Math.abs(minutes) < VALID_DAYS * 1440 ? sgp4(s.rec, minutes) : null
  if (!r || !Number.isFinite(r.position.x)) return false
  const { position: p, velocity: v } = r
  // Ecuatorial (x, y, z) → modelo (x, z, −y).
  out[o] = p.x / EARTH_KM; out[o + 1] = p.z / EARTH_KM; out[o + 2] = -p.y / EARTH_KM
  vel[o] = v.x / EARTH_KM; vel[o + 1] = v.z / EARTH_KM; vel[o + 2] = -v.y / EARTH_KM
  return true
}
/** Giro de la Tierra respecto a las estrellas, en radianes. */
export const siderealAngle = (jd: number): number => gstime(jd)
