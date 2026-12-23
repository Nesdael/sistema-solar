/** Lugares de los demás mundos: aterrizajes, regiones notables y nomenclatura oficial. */
import { SITES, type Site } from '@/data/sites'
import type { L } from '@/data/types'
import { norm, type Place } from './geo'
import { surfaceOf } from './surfaces'

/** Términos latinos de la UAI. */
const TYPES: Record<string, L> = {
  Crater: ['Cráter', 'Crater'], Mare: ['Mar', 'Sea'], Oceanus: ['Océano', 'Ocean'], Sinus: ['Bahía', 'Bay'], Lacus: ['Lago', 'Lake'], Palus: ['Pantano', 'Marsh'],
  Mons: ['Montaña', 'Mountain'], Tholus: ['Domo', 'Dome'], Patera: ['Caldera', 'Caldera'], Vallis: ['Valle', 'Valley'], Rima: ['Grieta', 'Rille'], Fossa: ['Fosa', 'Trough'],
  Chasma: ['Cañón', 'Canyon'], Rupes: ['Escarpe', 'Scarp'], Dorsum: ['Cresta', 'Ridge'], Catena: ['Cadena de cráteres', 'Crater chain'], Promontorium: ['Cabo', 'Cape'],
  Planitia: ['Llanura', 'Plain'], Planum: ['Meseta', 'Plateau'], Terra: ['Tierras altas', 'Highland'], Regio: ['Región', 'Region'], Vastitas: ['Gran llanura', 'Vast plain'],
  Mensa: ['Mesa', 'Mesa'], Collis: ['Colinas', 'Hills'], Unda: ['Dunas', 'Dunes'], Scopulus: ['Escarpe', 'Scarp'], Sulcus: ['Surcos', 'Furrows'], Cavus: ['Hondonada', 'Hollow'],
  Labyrinthus: ['Laberinto de valles', 'Valley maze'], Fluctus: ['Colada de lava', 'Lava flow'], Lingula: ['Lengua de terreno', 'Lobe'], Chaos: ['Terreno caótico', 'Chaotic terrain'],
  Serpens: ['Cordón sinuoso', 'Sinuous ridge'], Labes: ['Desprendimiento', 'Landslide'], Macula: ['Mancha', 'Dark spot'], Tessera: ['Terreno teselado', 'Tiled terrain'],
  Flexus: ['Cresta curvada', 'Curved ridge'], 'Large ringed feature': ['Estructura de anillos', 'Ringed structure'], 'Eruptive center': ['Centro eruptivo', 'Eruptive center'], Plume: ['Géiser', 'Plume'], Virga: ['Franja', 'Streak'],
  Arcus: ['Arco', 'Arc'], Lacuna: ['Lago seco', 'Dry lake'], Flumen: ['Río', 'River'], Fretum: ['Estrecho', 'Strait'], Insula: ['Isla', 'Island'],
  Linea: ['Línea', 'Line'], Corona: ['Corona', 'Corona'], Farrum: ['Domo aplanado', 'Pancake dome'], Facula: ['Mancha brillante', 'Bright spot'],
}
export const FEATURE_TYPES = Object.keys(TYPES)

/** Lado del encuadre de un aterrizaje, en km: lo bastante cerca para ver el terreno con la resolución que hay. */
const CLOSE: Record<string, number> = { moon: 110, mars: 220, venus: 600, mercury: 260 }
const span = (body: string, km: number): number => Math.max(CLOSE[body] ?? surfaceOf(body).minKm * 1.2, km * 1.3)

export const sitePlace = (s: Site): Place => ({ id: `${s.body}-${s.id}`, kind: 'site', body: s.body, site: s, name: s.name, ...(s.where ? { region: s.where } : {}), lon: s.lon, lat: s.lat, span: span(s.body, s.km ?? 0), pop: 0 })
export const SITE_PLACES: readonly Place[] = SITES.map(sitePlace)
export const placesOf = (body: string): Place[] => SITE_PLACES.filter((p) => p.body === body)

export interface RawFeatures { types: string[]; bodies: Record<string, [string, number, number, number, number][]> }
/** Nomenclatura por mundo, de lo mayor a lo menor, sin repetir las regiones que ya tienen ficha. */
export type Features = Record<string, Place[]>
export function parseFeatures(raw: RawFeatures): Features {
  return Object.fromEntries(Object.entries(raw.bodies).map(([body, list]) => {
    const known = placesOf(body)
    return [body, list.flatMap(([name, type, lon, lat, km], i): Place[] => (known.some((k) => k.site!.kind === 'region' && (k.name[1] === name || (Math.abs(k.lon - lon) < 0.03 && Math.abs(k.lat - lat) < 0.03))) ? [] : [
      { id: `${body}-f${i}`, kind: 'feature', body, name: [name, name], feature: TYPES[raw.types[type]!] ?? ['Formación', 'Feature'], ...(km ? { km } : {}), lon, lat, span: span(body, km), pop: 0 },
    ]))]
  }))
}

let loading: Promise<Features> | null = null
let ready: Features | null = null
/** Se descarga una vez (unos 80 KB comprimidos), al abrir el buscador o acercarse a uno de estos mundos. */
export function loadFeatures(): Promise<Features> {
  loading ??= fetch(`${import.meta.env.BASE_URL}data/features.json`)
    .then((r) => { if (!r.ok) throw new Error(`${r.status} features.json`); return r.json() as Promise<RawFeatures> })
    .then((raw) => (ready = parseFeatures(raw)))
    .catch((e: unknown) => { loading = null; throw e })
  return loading
}
export const featuresNow = (): Features | null => ready

/** Lugares de otros mundos cuyo nombre contiene una palabra que empieza por lo escrito. */
export function searchWorlds(query: string, features: Features | null, limit = 8): Place[] {
  const q = norm(query.trim())
  if (q.length < 2) return []
  const found: { p: Place; score: number }[] = []
  const test = (p: Place, bonus: number): void => {
    let best = 9
    for (const n of p.name) {
      const k = norm(n).replace(/['’]/g, '')
      const w = q.replace(/['’]/g, '')
      best = Math.min(best, k === w ? 0 : k.startsWith(w) ? 1 : ` ${k.replace(/[·,()«»-]+/g, ' ')}`.includes(` ${w}`) ? 2 : 9)
    }
    if (best < 9) found.push({ p, score: best * 2 - bonus })
  }
  for (const p of SITE_PLACES) test(p, 2)
  if (features) for (const list of Object.values(features)) for (const p of list) test(p, Math.log10(1 + (p.km ?? 1)) * 0.5)
  return found.sort((a, b) => a.score - b.score).slice(0, limit).map((f) => f.p)
}
