import type { RegionId } from './regions'
import type { L } from './types'

/** Movimiento de la cámara mientras se mira: rodear, subir, acercarse o alejarse. */
export type Glide = 'orbit' | 'rise' | 'push' | 'pull'
export interface Stop { body?: string; region?: RegionId; /** Vista guardada: ruta y parámetros. */ link?: string; seconds: number; glide?: Glide; /** Distancia respecto a la habitual. */ zoom?: number; /** Ángulo entre el Sol y la cámara, en radianes. */ phase?: number; text?: L }
export interface CineTour { id: string; name: L; note: L; stops: readonly Stop[] }

const s = (body: string, seconds: number, glide: Glide, text?: L, more: Partial<Stop> = {}): Stop => ({ body, seconds, glide, ...(text ? { text } : {}), ...more })

export const CINE_TOURS: readonly CineTour[] = [
  { id: 'planets', name: ['Los ocho planetas', 'The eight planets'], note: ['Del más cercano al Sol al más lejano', 'From the closest to the Sun to the farthest'], stops: [
    s('mercury', 9, 'orbit', ['El más pequeño y el más rápido', 'The smallest and the fastest']), s('venus', 9, 'push', ['Un horno bajo las nubes', 'A furnace under the clouds']), s('earth', 12, 'orbit', ['El único con océanos a la vista', 'The only one with visible oceans'], { phase: 1.3 }), s('mars', 9, 'rise', ['Un desierto con hielo en los polos', 'A desert with ice at its poles']),
    s('jupiter', 12, 'orbit', ['Cabrían en él unas 1300 Tierras', 'About 1300 Earths would fit inside']), s('saturn', 13, 'rise', ['Anillos de hielo de unos metros de grosor', 'Rings of ice just meters thick'], { zoom: 0.85 }), s('uranus', 9, 'pull', ['Gira tumbado sobre su órbita', 'It spins lying on its side']), s('neptune', 10, 'push', ['Los vientos más rápidos del sistema solar', 'The fastest winds in the solar system']),
  ] },
  { id: 'moons', name: ['Las lunas más interesantes', 'The most interesting moons'], note: ['Volcanes, océanos ocultos y lagos de metano', 'Volcanoes, hidden oceans and methane lakes'], stops: [
    s('moon', 9, 'orbit', ['La única que hemos pisado', 'The only one we have walked on']), s('io', 10, 'push', ['El mundo con más volcanes activos', 'The world with the most active volcanoes']), s('europa', 10, 'orbit', ['Un océano bajo el hielo', 'An ocean beneath the ice']), s('ganymede', 8, 'rise', ['La luna más grande', 'The largest moon']),
    s('enceladus', 11, 'push', ['Géiseres de agua que salen al espacio', 'Water geysers reaching into space']), s('titan', 10, 'orbit', ['Ríos y mares de metano', 'Rivers and seas of methane']), s('iapetus', 8, 'orbit', ['Una cara oscura y otra clara', 'One dark side and one bright side']), s('miranda', 8, 'rise', ['Acantilados de hasta 20 km', 'Cliffs up to 20 km high']), s('triton', 10, 'pull', ['Gira al revés que Neptuno', 'It orbits backwards around Neptune']),
  ] },
  { id: 'extremes', name: ['Los mundos más extremos', 'The most extreme worlds'], note: ['Los récords del sistema solar', 'The records of the solar system'], stops: [
    s('sun', 11, 'orbit', ['El 99,8 % de toda la masa', '99.8 % of all the mass']), s('venus', 9, 'orbit', ['El más caliente: unos 465 °C', 'The hottest: about 465 °C']), s('mars', 9, 'push', ['El volcán más alto: el monte Olimpo', 'The tallest volcano: Olympus Mons']), s('io', 9, 'orbit', ['El más volcánico', 'The most volcanic']),
    s('jupiter', 10, 'push', ['El más grande', 'The largest']), s('haumea', 9, 'orbit', ['Gira en menos de cuatro horas y está achatado', 'It spins in under four hours and is flattened']), s('neptune', 9, 'orbit', ['El más ventoso', 'The windiest']), s('sedna', 9, 'pull', ['Tarda más de diez mil años en dar una vuelta al Sol', 'It takes over ten thousand years to orbit the Sun']),
  ] },
]

/** Escenas del protector de pantalla, en orden aleatorio. */
export const SAVER: readonly Stop[] = [
  s('earth', 22, 'orbit', undefined, { phase: 1.6 }), s('saturn', 24, 'rise', undefined, { zoom: 0.8 }), s('jupiter', 22, 'orbit'), s('moon', 18, 'orbit', undefined, { phase: 1.4 }), s('mars', 20, 'push'), s('sun', 18, 'orbit'),
  s('neptune', 18, 'pull'), s('europa', 18, 'orbit'), s('titan', 18, 'rise'), s('uranus', 18, 'orbit'), s('io', 18, 'orbit'), s('pluto', 18, 'push'), s('enceladus', 18, 'orbit', undefined, { phase: 2 }), s('iss', 18, 'orbit'),
]
