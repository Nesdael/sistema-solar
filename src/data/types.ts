/** Texto bilingüe: [español, inglés]. */
export type L = readonly [string, string]
export type BodyKind = 'star' | 'planet' | 'dwarf' | 'tno' | 'moon' | 'asteroid' | 'comet' | 'interstellar' | 'probe' | 'station'

export interface Mission { year: string; name: string | L; note: L }
export interface Photo { /** Es un dibujo, no una foto. */ drawing?: true; id: string; caption: L; credit: string }
export interface Component { name: L; pct: number }
export interface Layer {
  name: L
  /** Radio exterior como fracción del radio del cuerpo. */
  r: number
  color: string
  /** Emisión visual relativa (0–1). */
  glow: number
  temp: L
  comp: L
  note: L
}

export interface BodyData {
  id: string
  kind: BodyKind
  parent?: string
  name: L
  subtitle: L
  color: string
  /** Radio medio. */
  radiusKm: number
  /** Semiejes de los cuerpos alargados: los dos del ecuador y el polar. */
  axesKm?: readonly [number, number, number]
  /** Nunca cartografiado: se dibuja con una superficie recreada (scene/IceWorlds.tsx). */
  noMap?: true
  massKg?: number
  /** Valores medidos; si faltan se derivan de masa y radio. */
  gravity?: number
  density?: number
  escape?: number
  tempC?: readonly [number, number]
  tempNote?: L
  composition?: readonly Component[]
  compositionNote?: L
  /** Distancia media al cuerpo central: UA para órbitas solares, km para satélites. */
  distAu?: number
  distKm?: number
  /** Rotación sidérea en horas (negativa = retrógrada). */
  rotationH?: number
  tidallyLocked?: boolean
  yearDays?: number
  speedKms?: number
  tilt?: number
  moons?: number
  ecc?: number
  desc: L
  origin?: L
  features?: readonly L[]
  discovery?: L
  findings?: readonly L[]
  missions?: readonly Mission[]
  facts: readonly L[]
  photos?: readonly Photo[]
  layers?: readonly Layer[]
  /** Aviso específico sobre la representación. */
  caveat?: L
}
