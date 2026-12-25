import type { L } from './types'

/** `real`: algo que ya existe. `science`: posible según la física, sin nave que lo consiga. `light`: solo la luz. `fiction`: ningún objeto puede. */
export type SpeedKind = 'real' | 'science' | 'light' | 'fiction'
export interface Speed { id: string; name: L; kms: number; kind: SpeedKind }
const C = 299792.458

/** Voyager 1 y Parker, según la NASA; la ISS sale de su altura. Las tres primeras son valores habituales. */
export const SPEEDS = [
  { id: 'walk', name: ['Caminando', 'Walking'], kms: 5 / 3600, kind: 'real' },
  { id: 'car', name: ['Automóvil', 'Car'], kms: 100 / 3600, kind: 'real' },
  { id: 'plane', name: ['Avión comercial', 'Airliner'], kms: 900 / 3600, kind: 'real' },
  { id: 'iss', name: ['Estación Espacial Internacional', 'International Space Station'], kms: 7.66, kind: 'real' },
  { id: 'voyager', name: ['Voyager 1', 'Voyager 1'], kms: 17, kind: 'real' },
  { id: 'parker', name: ['Parker Solar Probe', 'Parker Solar Probe'], kms: 192, kind: 'real' },
  { id: 'c1', name: ['1 % de la luz', '1% of light speed'], kms: C * 0.01, kind: 'science' },
  { id: 'c10', name: ['10 % de la luz', '10% of light speed'], kms: C * 0.1, kind: 'science' },
  { id: 'c50', name: ['50 % de la luz', '50% of light speed'], kms: C * 0.5, kind: 'science' },
  { id: 'c90', name: ['90 % de la luz', '90% of light speed'], kms: C * 0.9, kind: 'science' },
  { id: 'light', name: ['Velocidad de la luz', 'Speed of light'], kms: C, kind: 'light' },
  { id: 'warp', name: ['1000 veces la luz', '1,000 times light speed'], kms: C * 1e3, kind: 'fiction' },
  { id: 'hyper', name: ['Mil millones de veces la luz', 'A billion times light speed'], kms: C * 1e9, kind: 'fiction' },
] as const satisfies readonly Speed[]
export type SpeedId = (typeof SPEEDS)[number]['id']
export const speedOf = (id: SpeedId): Speed => SPEEDS.find((s) => s.id === id)!

export const SPEED_KIND: Record<SpeedKind, { name: L; note: L; color: string }> = {
  real: { name: ['Comparación de tiempo', 'Time comparison'], color: '#22d3ee', note: ['La velocidad es real, pero el viaje es un cálculo: distancia entre velocidad, en línea recta y sin parar.', 'The speed is real, but the journey is a calculation: distance over speed, in a straight line and without stopping.'] },
  science: { name: ['Cálculo físico', 'Physical calculation'], color: '#3b82f6', note: ['La física lo permite, pero ninguna nave se acerca a esta velocidad. No se cuentan el arranque ni el frenado.', 'Physics allows it, but no spacecraft comes close to this speed. Speeding up and slowing down are not counted.'] },
  light: { name: ['Referencia', 'Reference'], color: '#ffd98a', note: ['Solo la luz y lo que no tiene masa viajan así. Una nave nunca podría alcanzarla.', 'Only light and massless things travel like this. A spacecraft could never reach it.'] },
  fiction: { name: ['Ficción', 'Fiction'], color: '#a78bfa', note: ['Nada puede viajar más rápido que la luz por el espacio. Es un juego para imaginar las distancias.', 'Nothing can travel through space faster than light. This is a game to picture the distances.'] },
}
