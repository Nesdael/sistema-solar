/** Todo lo que se puede comparar, con las mismas medidas para cada cosa. Los datos salen de los catálogos de la aplicación. */
import { rsKm } from '@/astronomy/blackHole'
import { AU_KM, LIGHT_KM_S } from '@/astronomy/constants'
import { PC_KM } from '@/astronomy/cosmos'
import { SUN_KG } from '@/astronomy/gravity'
import { hawking, spinMass } from '@/astronomy/personal'
import { blackbody, SUN_KM } from '@/astronomy/starPhysics'
import { BODIES, meanSpeed, physical } from '.'
import { BLACK_HOLES } from './blackHoles'
import { deepPlace } from './cosmos'
import { GALAXIES } from './galaxies'
import { PROFILES } from './stars'
import type { BodyData, L } from './types'

export type ThingGroup = 'ref' | 'planet' | 'moon' | 'small' | 'star' | 'exo' | 'hole' | 'galaxy'
export const THING_GROUPS: readonly { id: ThingGroup; name: L }[] = [
  { id: 'planet', name: ['Planetas', 'Planets'] }, { id: 'moon', name: ['Lunas', 'Moons'] }, { id: 'small', name: ['Asteroides y enanos', 'Asteroids and dwarfs'] }, { id: 'star', name: ['Estrellas', 'Stars'] },
  { id: 'exo', name: ['Exoplanetas', 'Exoplanets'] }, { id: 'hole', name: ['Agujeros negros', 'Black holes'] }, { id: 'galaxy', name: ['Galaxias', 'Galaxies'] }, { id: 'ref', name: ['Para situarse', 'For reference'] },
]
/** Cómo se dibuja. */
export type Shape = 'map' | 'star' | 'world' | 'gas' | 'rock' | 'hole' | 'spiral' | 'barred' | 'smooth' | 'messy' | 'person' | 'orbits'
export interface Thing {
  id: string; group: ThingGroup; name: L; color: string; second?: string; shape: Shape
  /** Mitad de lo que mide, en km. */
  radius: number
  axes?: readonly [number, number]
  mass?: number; gravity?: number; density?: number
  /** Kelvin: valor medio, y extremos si cambia mucho. */
  temp?: number; range?: readonly [number, number]
  /** Luminosidad en soles. */
  lum?: number
  /** Velocidad orbital o, en las galaxias, de giro; km/s. */
  speed?: number
  escape?: number
  /** Distancia al Sol, en km. */
  dist?: number
  /** De dónde sale una cifra que no se ha medido directamente. */
  note?: L
}
const G = 6.6743e-11, KELVIN = 273.15
const hex = (c: readonly number[]): string => `#${c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, '0')).join('')}`
/** Gravedad, densidad y velocidad de escape de una bola, a partir de su masa y su radio. */
export function derived(mass: number | undefined, km: number): Pick<Thing, 'gravity' | 'density' | 'escape'> {
  if (!mass) return {}
  const r = km * 1000
  return { gravity: (G * mass) / (r * r), density: mass / ((4 / 3) * Math.PI * r ** 3), escape: Math.sqrt((2 * G * mass) / r) / 1000 }
}
/** Quita lo que no se sabe. */
export const some = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null)) as T

function body(b: BodyData): Thing {
  const small = b.kind === 'asteroid' || b.kind === 'comet' || b.kind === 'interstellar', p = physical(b), t = b.tempC
  const up = b.parent && b.parent !== 'sun' ? BODIES.find((x) => x.id === b.parent) : b
  return some({
    id: b.id, group: b.kind === 'planet' ? 'planet' : b.kind === 'moon' ? 'moon' : b.kind === 'star' ? 'star' : 'small', name: b.name, color: b.color, shape: b.kind === 'star' ? 'star' : small ? 'rock' : b.noMap ? 'world' : 'map', radius: b.radiusKm,
    ...(b.axesKm ? { axes: [b.axesKm[0] / b.radiusKm, b.axesKm[2] / b.radiusKm] as const } : {}), mass: b.massKg, ...p,
    temp: t ? (t[0] + t[1]) / 2 + KELVIN : undefined, range: t && t[0] !== t[1] ? [t[0] + KELVIN, t[1] + KELVIN] as const : undefined, lum: b.kind === 'star' ? 1 : undefined, speed: b.kind === 'star' ? undefined : meanSpeed(b), dist: up?.distAu ? up.distAu * AU_KM : undefined,
  } as Thing)
}
const stars = Object.keys(PROFILES).filter((k) => PROFILES[k]?.radius && deepPlace(k)).map((k): Thing => {
  const s = PROFILES[k]!, p = deepPlace(k)!, km = s.radius![0] * SUN_KM, mass = s.mass ? s.mass[0] * SUN_KG : undefined, c = blackbody(s.temp[0])
  return some({ id: k, group: 'star', name: p.name, color: hex(c), shape: 'star', radius: km, mass, ...derived(mass, km), temp: s.temp[0], lum: s.lum?.[0], dist: Math.hypot(...p.pos) * PC_KM } as Thing)
})
const holes = BLACK_HOLES.map((h): Thing => {
  const km = rsKm(h.mass)
  return { id: `hole-${h.id}`, group: 'hole', name: h.name, color: '#ffb066', shape: 'hole', radius: km, mass: h.mass * SUN_KG, ...derived(h.mass * SUN_KG, km), escape: LIGHT_KM_S, temp: hawking(h.mass), dist: h.pc * PC_KM, note: ['El tamaño es el de su horizonte. Su temperatura es la que predijo Hawking: nunca se ha medido.', 'The size is that of its horizon. Its temperature is the one Hawking predicted: it has never been measured.'] }
})
const LY = PC_KM / 3.26156
const galaxies = GALAXIES.map((g): Thing => {
  const km = (g.span / 2) * LY, at = deepPlace(g.place), dist = g.id === 'milkyway' ? undefined : g.at ? g.at[2] * PC_KM : at ? Math.hypot(...at.pos) * PC_KM : undefined
  return some({ id: `galaxy-${g.id}`, group: 'galaxy', name: g.name, color: '#ffdca8', second: '#8fb4ff', shape: g.cls === 'barred' ? 'barred' : g.cls === 'elliptical' || g.cls === 'lenticular' ? 'smooth' : g.cls === 'irregular' || g.cls === 'interacting' || g.cls === 'starburst' ? 'messy' : 'spiral', radius: km, mass: g.speed ? spinMass(g.speed, km) : undefined, speed: g.speed, dist,
    note: g.speed ? ['Su masa se ha calculado aquí con la velocidad a la que gira. Solo cuenta hasta el borde visible: con toda la materia oscura es mayor.', 'Its mass was worked out here from how fast it spins. It only counts up to the visible edge: with all its dark matter it is larger.'] : undefined } as Thing)
})
const refs: Thing[] = [
  { id: 'person', group: 'ref', name: ['Una persona', 'A person'], color: '#a5f0fc', shape: 'person', radius: 0.00085, mass: 70, density: 985, temp: 310, note: ['Una persona de 1,70 m y 70 kg.', 'A person 1.70 m tall weighing 70 kg.'] },
  { id: 'solar-system', group: 'ref', name: ['Órbita de Neptuno', 'Neptune’s orbit'], color: '#6fa4e8', shape: 'orbits', radius: 30.07 * AU_KM, mass: 1.0014 * SUN_KG, speed: 5.43 },
]
/** Todo menos los exoplanetas, que llegan con su catálogo. */
export const THINGS: readonly Thing[] = [...BODIES.filter((b) => b.kind !== 'probe' && b.kind !== 'station').map(body), ...stars, ...holes, ...galaxies, ...refs]
/** Lo que se pregunta y la respuesta que se enseña. */
export interface Quest { id: string; name: L; ids: readonly string[]; show?: 'fill' | 'cross' | 'tour'; focus?: string }
export const QUESTS: readonly Quest[] = [
  { id: 'earths', name: ['¿Cuántas Tierras caben en el Sol?', 'How many Earths fit in the Sun?'], ids: ['earth', 'sun'], show: 'fill', focus: 'sun' },
  { id: 'jupiter', name: ['Júpiter y la Tierra', 'Jupiter and the Earth'], ids: ['earth', 'jupiter'], show: 'fill', focus: 'jupiter' },
  { id: 'giant', name: ['El Sol y una supergigante', 'The Sun and a supergiant'], ids: ['sun', 'star-rigel', 'star-betelgeuse', 'star-vy-canis-majoris'] },
  { id: 'hole', name: ['Nosotros y un agujero negro', 'Us and a black hole'], ids: ['person', 'earth', 'sun', 'solar-system', 'hole-m87'], show: 'tour' },
  { id: 'cross', name: ['Cruzar una galaxia', 'Crossing a galaxy'], ids: ['galaxy-milkyway', 'galaxy-andromeda'], show: 'cross', focus: 'galaxy-milkyway' },
  { id: 'all', name: ['De una persona a una galaxia', 'From a person to a galaxy'], ids: ['person', 'bennu', 'moon', 'earth', 'jupiter', 'sun', 'star-betelgeuse', 'hole-m87', 'galaxy-milkyway'], show: 'tour' },
]
