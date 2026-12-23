/** Enlace entre las capas del suelo: qué hay sobre cada mundo y qué rótulos geográficos tocan ahora. */
import * as THREE from 'three'
import { rig } from './camera'
import { localDirection } from './cyclones'
import { atlasNow, EARTH_KM, lonLat, type Place } from './geo'
import { surfaceOf } from './surfaces'
import { world } from './world'
import { featuresNow, placesOf } from './worlds'

export interface Ground { /** Las imágenes de satélite tapan todo lo visible. */ covered: boolean; /** Hay imágenes en pantalla. */ imagery: boolean; /** De 0 a 1: luz y fotos a cualquier altura, para ver de noche el lugar elegido. */ lamp: number; /** Memoria de GPU de las imágenes. */ bytes: number; /** El servidor de imágenes no responde. */ failed: boolean }
const grounds: Record<string, Ground> = {}
/** Lo escriben `scene/EarthLayers` y `scene/WorldLayers`; lo leen el planeta y la interfaz. */
export const groundOf = (id: string): Ground => (grounds[id] ??= { covered: false, imagery: false, lamp: 0, bytes: 0, failed: false })
export const groundBytes = (): number => Object.values(grounds).reduce((s, g) => s + g.bytes, 0)

const v = new THREE.Vector3(), q = new THREE.Quaternion()
/** Altura de la cámara sobre un mundo, en sus radios. */
export function altitudeOver(id: string): number {
  const e = world.get(id)
  return Math.max(0, e.camDist / e.radius - 1)
}
/** Cámara en los ejes del modelo, en radios del mundo. */
export function cameraOver(id: string, out: THREE.Vector3): THREE.Vector3 {
  const e = world.get(id)
  return world.relative(e.pos, out).negate().add(rig.camera.position).applyQuaternion(q.copy(e.quat).invert()).divideScalar(e.radius)
}

/** Paralelos con nombre propio. */
export const PARALLELS = [
  { id: 'equator', lat: 0, name: ['Ecuador', 'Equator'] }, { id: 'cancer', lat: 23.436, name: ['Trópico de Cáncer', 'Tropic of Cancer'] }, { id: 'capricorn', lat: -23.436, name: ['Trópico de Capricornio', 'Tropic of Capricorn'] },
  { id: 'arctic', lat: 66.564, name: ['Círculo polar ártico', 'Arctic Circle'] }, { id: 'antarctic', lat: -66.564, name: ['Círculo polar antártico', 'Antarctic Circle'] },
] as const

export interface GroundLabel { key: string; place: Place; /** Con punto: `city` y `site`. Sin él: país, región y línea. */ kind: 'pin' | 'city' | 'country' | 'line' | 'site' | 'region' }

/** Lo que cae dentro del encuadre y no roza el borde del mundo. */
function sight(id: string): { c: THREE.Vector3; alt: number; seen: number; inView: (p: Place) => boolean } {
  const c = cameraOver(id, v), d = c.length(), alt = d - 1
  c.divideScalar(d)
  const seen = Math.min(Math.acos(Math.min(1, 1 / d)) * 0.9, alt * 1.15 + 0.0005), min = Math.cos(seen)
  return { c, alt, seen, inView: (p) => { const [x, y, z] = localDirection(p.lon, p.lat); return x * c.x + y * c.y + z * c.z > min } }
}

/** Rótulos de los demás mundos: aterrizajes, regiones y, de cerca, la nomenclatura oficial. */
export function worldLabels(body: string, view: { sites: boolean; names: boolean }, chosen: Place | null, limit: number): GroundLabel[] {
  const out: GroundLabel[] = []
  if (chosen) out.push({ key: chosen.id, place: chosen, kind: 'pin' })
  const { alt, inView } = sight(body), h = alt * surfaceOf(body).km, all = placesOf(body)
  if (view.sites) for (const p of all) if (p.id !== chosen?.id && p.site!.kind !== 'region' && inView(p)) out.push({ key: p.id, place: p, kind: 'site' })
  // Un accidente se nombra cuando ocupa una parte apreciable de la vista, pero no toda.
  const fits = (km: number, least: number): boolean => km > h * least && km < h * 9
  // En los mundos sin aterrizajes, el primer interruptor muestra los lugares con reseña.
  const landed = all.some((p) => p.site!.kind !== 'region')
  if (landed ? view.names : view.sites) for (const p of all) if (p.id !== chosen?.id && p.site!.kind === 'region' && fits(p.site!.km!, 0.012) && inView(p)) out.push({ key: p.id, place: p, kind: 'region' })
  if (view.names && alt < 0.8) for (const p of featuresNow()?.[body] ?? []) {
    if (out.length >= limit) break
    // Unas pocas lunas no traen el tamaño de sus accidentes.
    if (p.id !== chosen?.id && fits(p.km ?? 90, 0.05) && inView(p)) out.push({ key: p.id, place: p, kind: 'region' })
  }
  return out.slice(0, limit)
}

/** Lugares de la Tierra que merecen rótulo en la vista actual, por orden de preferencia. */
export function groundLabels(view: { borders: boolean; cities: boolean; grid: boolean }, chosen: Place | null, limit: number): GroundLabel[] {
  const out: GroundLabel[] = []
  if (chosen) out.push({ key: `p${chosen.id}`, place: chosen, kind: 'pin' })
  const { c, alt, seen, inView } = sight('earth')
  if (view.grid && alt > 0.05) {
    const at = lonLat(c.x, c.y, c.z)
    for (const p of PARALLELS) { const place: Place = { id: p.id, kind: 'point', name: p.name, lon: at.lon - Math.min(40, seen * 32), lat: p.lat, span: 0, pop: 0 }; if (inView(place)) out.push({ key: p.id, place, kind: 'line' }) }
  }
  const atlas = atlasNow()
  if (!atlas) return out
  if (view.borders && alt > 0.012) {
    // Los países pequeños esperan a que haya sitio: su nombre no puede ser mayor que ellos.
    const km = alt * EARTH_KM
    const list = atlas.countries.filter((p) => p.id !== chosen?.id && p.span > km * 0.09 && p.span < km * 12 && inView(p)).sort((x, y) => (x.rank ?? 9) - (y.rank ?? 9) || y.span - x.span)
    for (const p of list.slice(0, limit)) out.push({ key: p.id, place: p, kind: 'country' })
  }
  if (view.cities && alt < 0.75) {
    let n = 0
    const floor = alt > 0.4 ? 3e6 : alt > 0.2 ? 1e6 : 0
    for (const p of atlas.cities) {
      if (n >= limit || p.pop < floor) break
      if (p.id === chosen?.id || !inView(p)) continue
      out.push({ key: p.id, place: p, kind: 'city' })
      n++
    }
  }
  return out
}
