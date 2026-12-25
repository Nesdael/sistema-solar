/** Lluvias de meteoros: lista de trabajo de la Organización Internacional de Meteoros (calendario de 2027). */
import type { L } from './types'

export interface Shower { id: string; name: L; /** Longitud del Sol en el máximo, en grados (J2000). */ sun: number; /** Radiante en el máximo: ascensión recta y declinación, en grados. */ ra: number; dec: number; /** km/s. */ v: number; /** Meteoros por hora en condiciones ideales; 0 si cambia mucho. */ zhr: number; from?: L }
const comet = (n: string): L => [`el cometa ${n}`, `comet ${n}`]
export const SHOWERS: readonly Shower[] = [
  { id: 'qua', name: ['Cuadrántidas', 'Quadrantids'], sun: 283.15, ra: 230, dec: 49, v: 41, zhr: 80 },
  { id: 'lyr', name: ['Líridas', 'Lyrids'], sun: 32.32, ra: 271, dec: 34, v: 49, zhr: 18, from: comet('Thatcher') },
  { id: 'eta', name: ['Eta Acuáridas', 'Eta Aquariids'], sun: 45.5, ra: 338, dec: -1, v: 66, zhr: 50, from: comet('Halley') },
  { id: 'sda', name: ['Delta Acuáridas del Sur', 'Southern Delta Aquariids'], sun: 128, ra: 340, dec: -16, v: 41, zhr: 25 },
  { id: 'per', name: ['Perseidas', 'Perseids'], sun: 140, ra: 48, dec: 58, v: 59, zhr: 110, from: comet('Swift-Tuttle') },
  { id: 'dra', name: ['Dracónidas', 'Draconids'], sun: 195.4, ra: 263, dec: 56, v: 20, zhr: 5, from: comet('Giacobini-Zinner') },
  { id: 'ori', name: ['Oriónidas', 'Orionids'], sun: 208, ra: 95, dec: 16, v: 66, zhr: 20, from: comet('Halley') },
  { id: 'sta', name: ['Táuridas del Sur', 'Southern Taurids'], sun: 223, ra: 52, dec: 15, v: 27, zhr: 7, from: comet('Encke') },
  { id: 'nta', name: ['Táuridas del Norte', 'Northern Taurids'], sun: 230, ra: 58, dec: 22, v: 29, zhr: 5, from: comet('Encke') },
  { id: 'leo', name: ['Leónidas', 'Leonids'], sun: 235.27, ra: 152, dec: 22, v: 71, zhr: 15, from: comet('Tempel-Tuttle') },
  { id: 'gem', name: ['Gemínidas', 'Geminids'], sun: 262.2, ra: 112, dec: 33, v: 35, zhr: 150, from: ['el asteroide Faetón', 'asteroid Phaethon'] },
  { id: 'urs', name: ['Úrsidas', 'Ursids'], sun: 270.7, ra: 217, dec: 76, v: 33, zhr: 10, from: comet('Tuttle') },
]
/** Hechos históricos: `near` es el día aproximado; la hora exacta sale del cálculo. */
export const HISTORIC: readonly { kind: 'solar' | 'lunar' | 'transit' | 'conjunction' | 'comet'; near: string; name: L; text: L }[] = [
  { kind: 'lunar', near: '1504-03-11', name: ['El eclipse de Colón', "Columbus's eclipse"], text: ['Colón, varado en Jamaica, anunció este eclipse para impresionar a sus habitantes. En su calendario era el 29 de febrero.', 'Columbus, stranded in Jamaica, announced this eclipse to impress its people. In his calendar it was 29 February.'] },
  { kind: 'transit', near: '1769-06-03', name: ['El tránsito de Venus de Cook', "Cook's transit of Venus"], text: ['James Cook lo observó desde Tahití. Sirvió para medir la distancia al Sol.', 'James Cook observed it from Tahiti. It was used to measure the distance to the Sun.'] },
  { kind: 'comet', near: '1910-04-20', name: ['El Halley de 1910', 'Halley in 1910'], text: ['Fue la primera vuelta del cometa en la que se pudo fotografiar.', "It was the comet's first return to be photographed."] },
  { kind: 'solar', near: '1919-05-29', name: ['El eclipse de Einstein', "Einstein's eclipse"], text: ['Las estrellas cercanas al Sol aparecieron desplazadas, como predecía la relatividad general.', 'Stars near the Sun appeared shifted, as general relativity predicted.'] },
  { kind: 'comet', near: '1986-02-09', name: ['El Halley de 1986', 'Halley in 1986'], text: ['La sonda Giotto lo fotografió de cerca un mes después.', 'The Giotto probe photographed it up close a month later.'] },
  { kind: 'solar', near: '1991-07-11', name: ['El gran eclipse de México', 'The great eclipse of Mexico'], text: ['Casi siete minutos de totalidad: uno de los más largos del siglo.', 'Almost seven minutes of totality: one of the longest of the century.'] },
  { kind: 'solar', near: '1999-08-11', name: ['El último eclipse total del siglo XX', 'The last total eclipse of the 20th century'], text: ['Cruzó Europa y Oriente Próximo, hasta la India.', 'It crossed Europe and the Middle East, as far as India.'] },
  { kind: 'transit', near: '2012-06-06', name: ['El último tránsito de Venus', 'The last transit of Venus'], text: ['No habrá otro hasta 2117.', 'There will not be another until 2117.'] },
  { kind: 'solar', near: '2017-08-21', name: ['El eclipse que cruzó Estados Unidos', 'The eclipse that crossed the United States'], text: ['La sombra fue de costa a costa en hora y media.', 'The shadow went from coast to coast in an hour and a half.'] },
  { kind: 'conjunction', near: '2020-12-21', name: ['La gran conjunción de Júpiter y Saturno', 'The great conjunction of Jupiter and Saturn'], text: ['No se habían visto tan juntos desde 1623.', 'They had not been so close since 1623.'] },
]
