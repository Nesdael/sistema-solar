/** Nombres y explicaciones del calendario astronómico. */
import { findBody } from '@/data'
import type { SkyEvent, SkyKind } from '@/astronomy/almanac'
import { SHOWERS } from './showers'
import type { L } from './types'

export const KIND_LABEL: Record<SkyKind, L> = { solar: ['Eclipses de Sol', 'Solar eclipses'], lunar: ['Eclipses de Luna', 'Lunar eclipses'], transit: ['Tránsitos', 'Transits'], conjunction: ['Conjunciones', 'Conjunctions'], opposition: ['Oposiciones', 'Oppositions'], elongation: ['Mercurio y Venus', 'Mercury and Venus'], meteors: ['Lluvias de meteoros', 'Meteor showers'], comet: ['Cometas', 'Comets'], asteroid: ['Asteroides', 'Asteroids'], season: ['Estaciones', 'Seasons'], phase: ['Fases de la Luna', 'Moon phases'], gathering: ['Planetas reunidos', 'Planets together'] }
const nm = (id: string): L => findBody(id)?.name ?? [id, id]
const es = (v: number, d = 0): string => v.toFixed(d).replace('.', ',')
const TYPE: Record<string, L> = { total: ['total', 'Total'], annular: ['anular', 'Annular'], partial: ['parcial', 'Partial'], penumbral: ['penumbral', 'Penumbral'] }
const SEASON: Record<string, L> = { mar: ['Equinoccio de marzo', 'March equinox'], jun: ['Solsticio de junio', 'June solstice'], sep: ['Equinoccio de septiembre', 'September equinox'], dec: ['Solsticio de diciembre', 'December solstice'] }
const PHASE: Record<string, L> = { new: ['Luna nueva', 'New Moon'], firstQuarter: ['Cuarto creciente', 'First quarter'], full: ['Luna llena', 'Full Moon'], lastQuarter: ['Cuarto menguante', 'Last quarter'] }

export function skyName(e: SkyEvent): L {
  const a = nm(e.who[0] ?? ''), b = nm(e.who[1] ?? ''), s = SHOWERS.find((x) => x.id === e.who[0])
  switch (e.kind) {
    case 'solar': return [`Eclipse ${TYPE[e.type!]![0]} de Sol`, `${TYPE[e.type!]![1]} solar eclipse`]
    case 'lunar': return [`Eclipse ${TYPE[e.type!]![0]} de Luna`, `${TYPE[e.type!]![1]} lunar eclipse`]
    case 'transit': return [`${a[0]} pasa por delante del Sol`, `${a[1]} crosses the Sun`]
    case 'conjunction': return [`${a[0]} y ${b[0]}, muy juntos`, `${a[1]} and ${b[1]} close together`]
    case 'opposition': return [`${a[0]} en oposición`, `${a[1]} at opposition`]
    case 'elongation': return [`${a[0]}, lo más lejos del Sol`, `${a[1]} farthest from the Sun`]
    case 'meteors': return s?.name ?? a
    case 'comet': return [`${a[0]}, en su punto más cercano al Sol`, `${a[1]} closest to the Sun`]
    case 'asteroid': return [`Pasa ${e.who[1] ?? a[0]}`, `${e.who[1] ?? a[1]} passes by`]
    case 'season': return SEASON[e.type!]!
    case 'phase': return PHASE[e.type!]!
    case 'gathering': return ['Los planetas, más reunidos que en todo el año', 'The planets at their closest gathering of the year']
  }
}
export function skyText(e: SkyEvent): L {
  const a = nm(e.who[0] ?? ''), deg = (v: number): L => (v < 1 ? [`${es(v * 60)} minutos de arco`, `${(v * 60).toFixed(0)} arcminutes`] : [`${es(v, 1)}°`, `${v.toFixed(1)}°`]), s = SHOWERS.find((x) => x.id === e.who[0])
  switch (e.kind) {
    case 'solar': return e.type === 'total' ? ['La Luna tapa todo el Sol en una franja estrecha. Alrededor se ve parcial.', 'The Moon covers the whole Sun along a narrow path. Around it, it is partial.'] : e.type === 'annular' ? ['La Luna está más lejos y no tapa todo el Sol: queda un anillo de luz.', 'The Moon is farther away and does not cover the whole Sun: a ring of light remains.'] : ['La sombra central no toca la Tierra: solo se ve parcial.', 'The central shadow misses Earth: it is only partial.']
    case 'lunar': return e.type === 'penumbral' ? ['La Luna solo cruza la penumbra de la Tierra: casi no se nota.', 'The Moon only crosses Earth’s penumbra: it is barely noticeable.'] : e.type === 'partial' ? [`La sombra de la Tierra tapa el ${es((e.cover ?? 0) * 100)} % de la Luna.`, `Earth’s shadow covers ${((e.cover ?? 0) * 100).toFixed(0)}% of the Moon.`] : [`La Luna entera queda en la sombra de la Tierra durante ${es(e.minutes![0])} minutos y se ve rojiza.`, `The whole Moon lies in Earth’s shadow for ${e.minutes![0].toFixed(0)} minutes and looks reddish.`]
    case 'transit': return [`Se ve como un punto negro sobre el Sol durante ${es(e.minutes![0] / 60, 1)} horas. Hace falta un telescopio con filtro solar.`, `It appears as a black dot on the Sun for ${(e.minutes![0] / 60).toFixed(1)} hours. You need a telescope with a solar filter.`]
    case 'conjunction': { const d = deg(e.angle!), low = (e.cover ?? 90) < 12; return [`Se ven a ${d[0]} uno de otro.${low ? ' Están muy cerca del Sol: cuesta verlos.' : ''}`, `They appear ${d[1]} apart.${low ? ' They are very close to the Sun: hard to see.' : ''}`] }
    case 'opposition': return [`Está al lado contrario del Sol: se ve toda la noche y es su mejor momento del año. Magnitud ${es(e.mag!, 1)}.`, `It is opposite the Sun: visible all night and at its best. Magnitude ${e.mag!.toFixed(1)}.`]
    case 'elongation': return e.type === 'evening' ? [`Se ve al anochecer, a ${es(e.angle!)}° del Sol. Magnitud ${es(e.mag!, 1)}.`, `Visible after sunset, ${e.angle!.toFixed(0)}° from the Sun. Magnitude ${e.mag!.toFixed(1)}.`] : [`Se ve antes del amanecer, a ${es(e.angle!)}° del Sol. Magnitud ${es(e.mag!, 1)}.`, `Visible before sunrise, ${e.angle!.toFixed(0)}° from the Sun. Magnitude ${e.mag!.toFixed(1)}.`]
    case 'meteors': return [`Unos ${s?.zhr ?? '—'} meteoros por hora en condiciones perfectas, a ${s?.v} km/s.${s?.from ? ` Son restos de ${s.from[0]}.` : ''} La Luna estará iluminada al ${es((e.moon ?? 0) * 100)} %.`.replace('de el ', 'del '), `About ${s?.zhr ?? '—'} meteors per hour in perfect conditions, at ${s?.v} km/s.${s?.from ? ` They are debris from ${s.from[1]}.` : ''} The Moon will be ${((e.moon ?? 0) * 100).toFixed(0)}% lit.`]
    case 'comet': return [`Magnitud estimada: ${es(e.mag!, 1)}.${e.mag! < 6 ? ' Podría verse a simple vista.' : ''}`, `Estimated magnitude: ${e.mag!.toFixed(1)}.${e.mag! < 6 ? ' It might be visible to the naked eye.' : ''}`]
    case 'asteroid': return [`Pasa a ${Math.round(e.angle!).toString().replace(/\B(?=(\d{3})+$)/g, ' ')} 000 km de la Tierra (${es(e.angle! / 384.4, 1)} veces la distancia a la Luna).`, `It passes ${Math.round(e.angle!).toString().replace(/\B(?=(\d{3})+$)/g, ',')},000 km from Earth (${(e.angle! / 384.4).toFixed(1)} times the distance to the Moon).`]
    case 'season': return e.type === 'mar' || e.type === 'sep' ? ['El día y la noche duran casi lo mismo en todo el planeta.', 'Day and night last almost the same all over the planet.'] : e.type === 'jun' ? ['Día más largo del año en el norte y más corto en el sur.', 'Longest day of the year in the north and shortest in the south.'] : ['Día más largo del año en el sur y más corto en el norte.', 'Longest day of the year in the south and shortest in the north.']
    case 'phase': return e.type === 'new' ? ['No se ve: está entre la Tierra y el Sol. Buena noche para mirar estrellas.', 'It cannot be seen: it is between Earth and the Sun. A good night for stargazing.'] : e.type === 'full' ? ['Se ve entera y toda la noche.', 'It is fully lit and up all night.'] : ['Se ve la mitad iluminada.', 'Half of it is lit.']
    case 'gathering': return [`Mercurio, Venus, Marte, Júpiter y Saturno caben en un arco de ${es(e.angle!)}° del cielo.`, `Mercury, Venus, Mars, Jupiter and Saturn fit within ${e.angle!.toFixed(0)}° of sky.`]
  }
  return a
}
