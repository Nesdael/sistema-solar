/** Enlace entre las capas de la Tierra: qué hay sobre el suelo y qué rótulos geográficos tocan ahora. */
import * as THREE from 'three'
import { rig } from './camera'
import { localDirection } from './cyclones'
import { atlasNow, EARTH_KM, lonLat, type Place } from './geo'
import { world } from './world'

/** Lo escribe `scene/EarthLayers`; lo leen el planeta y la interfaz. */
export const ground = { /** Las imágenes de satélite tapan todo lo visible. */ covered: false, /** Hay imágenes en pantalla. */ imagery: false, /** Memoria de GPU de las imágenes. */ bytes: 0, /** El servidor de imágenes no responde. */ failed: false }

const v = new THREE.Vector3(), q = new THREE.Quaternion()
/** Altura de la cámara sobre la Tierra, en radios terrestres. */
export function earthAltitude(): number {
  const e = world.get('earth')
  return Math.max(0, e.camDist / e.radius - 1)
}
/** Cámara en los ejes del modelo, en radios terrestres. */
export function cameraOverEarth(out: THREE.Vector3): THREE.Vector3 {
  const e = world.get('earth')
  return world.relative(e.pos, out).negate().add(rig.camera.position).applyQuaternion(q.copy(e.quat).invert()).divideScalar(e.radius)
}

/** Paralelos con nombre propio. */
export const PARALLELS = [
  { id: 'equator', lat: 0, name: ['Ecuador', 'Equator'] }, { id: 'cancer', lat: 23.436, name: ['Trópico de Cáncer', 'Tropic of Cancer'] }, { id: 'capricorn', lat: -23.436, name: ['Trópico de Capricornio', 'Tropic of Capricorn'] },
  { id: 'arctic', lat: 66.564, name: ['Círculo polar ártico', 'Arctic Circle'] }, { id: 'antarctic', lat: -66.564, name: ['Círculo polar antártico', 'Antarctic Circle'] },
] as const

export interface GroundLabel { key: string; place: Place; /** Ciudad con punto, país o línea sin punto. */ kind: 'pin' | 'city' | 'country' | 'line' }

/** Lugares que merecen rótulo en la vista actual, por orden de preferencia. */
export function groundLabels(view: { borders: boolean; cities: boolean; grid: boolean }, chosen: Place | null, limit: number): GroundLabel[] {
  const out: GroundLabel[] = []
  if (chosen) out.push({ key: `p${chosen.id}`, place: chosen, kind: 'pin' })
  const c = cameraOverEarth(v), d = c.length(), alt = d - 1
  c.divideScalar(d)
  // Lo que cae dentro del encuadre y no roza el borde del planeta.
  const limb = Math.acos(Math.min(1, 1 / d)) * 0.9, seen = Math.min(limb, alt * 1.15 + 0.0005), min = Math.cos(seen)
  const inView = (p: Place): boolean => { const [x, y, z] = localDirection(p.lon, p.lat); return x * c.x + y * c.y + z * c.z > min }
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
