import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { localDirection } from '../cyclones'
import { altitudeFor, arcBetween, decodeBorders, EARTH_KM, lonLat, parseAtlas, parseCoords, searchPlaces, solarTime, wrapLon, type RawAtlas } from '../geo'
import { buildSats, propagateSat, siderealAngle } from '../satellites'
import { groundView, SURFACES } from '../surfaces'
import { selectTiles, tileAt, tileBounds } from '../tiles'

const file = (f: string): Buffer => readFileSync(new URL(`../../../public/data/${f}`, import.meta.url))
const atlas = parseAtlas(JSON.parse(file('places.json').toString()) as RawAtlas)
const first = (q: string): string => { const p = searchPlaces(atlas, q)[0]; return p ? `${p.name[0]} (${p.cc})` : '' }

describe('buscador de lugares', () => {
  it('encuentra ciudades y países sin acentos, en español e inglés', () => {
    expect(first('barranquilla')).toBe('Barranquilla (CO)')
    expect(first('Barranquilla, Colombia')).toBe('Barranquilla (CO)')
    expect(first('bogota')).toBe('Bogotá (CO)')
    expect(first('london')).toBe('Londres (GB)')
    expect(first('munich')).toBe('Múnich (DE)')
    expect(first('spain')).toBe('España (ES)')
    expect(first('colom')).toBe('Colombia (CO)')
    expect(first('nueva york')).toBe('Nueva York (US)')
  })
  it('distingue por país las ciudades que se llaman igual', () => {
    expect(first('cordoba españa')).toBe('Córdoba (ES)')
    expect(first('córdoba, argentina')).toBe('Córdoba (AR)')
    expect(first('sevilla, colombia')).toBe('Sevilla (CO)')
  })
  it('no da resultados con una letra ni con texto sin sentido', () => {
    expect(searchPlaces(atlas, 'b')).toHaveLength(0)
    expect(searchPlaces(atlas, 'zzxqy')).toHaveLength(0)
  })
  it('entiende coordenadas escritas', () => {
    expect(parseCoords('10.97, -74.78')).toEqual({ lat: 10.97, lon: -74.78 })
    expect(parseCoords('10,97 N 74,78 O')).toEqual({ lat: 10.97, lon: -74.78 })
    expect(parseCoords('33,4° S, 70,6° W')).toEqual({ lat: -33.4, lon: -70.6 })
    expect(parseCoords('99, 10')).toBeNull()
    expect(parseCoords('marte')).toBeNull()
  })
  it('todos los lugares tienen nombre y coordenadas válidas', () => {
    for (const p of [...atlas.countries, ...atlas.cities]) {
      expect(p.name[0] && p.name[1]).toBeTruthy()
      expect(Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180).toBe(true)
    }
    expect(atlas.cities.filter((c) => !c.country)).toHaveLength(0)
  })
})

describe('coordenadas y encuadre', () => {
  it('va y vuelve entre grados y direcciones', () => {
    for (const [lon, lat] of [[-74.78, 10.97], [139.7, 35.7], [179.9, -60]] as const) {
      const r = lonLat(...localDirection(lon, lat))
      expect(r.lon).toBeCloseTo(lon, 6)
      expect(r.lat).toBeCloseTo(lat, 6)
    }
    expect(wrapLon(190)).toBe(-170)
    expect(wrapLon(-190)).toBe(170)
  })
  it('mide distancias reales', () => {
    // Bogotá–Madrid: unos 8030 km.
    expect(arcBetween(-74.08, 4.61, -3.7, 40.42) * EARTH_KM).toBeCloseTo(8030, -2)
  })
  it('la altura crece con lo que hay que encuadrar', () => {
    expect(altitudeFor(10, 1.7) * EARTH_KM).toBeCloseTo(14, 0)
    expect(altitudeFor(1000, 1.7)).toBeGreaterThan(altitudeFor(100, 1.7))
    expect(altitudeFor(100, 0.5)).toBeGreaterThan(altitudeFor(100, 1.7))
  })
  it('la hora solar es mediodía bajo el Sol', () => {
    const [x, y, z] = localDirection(-74, 11)
    const r = solarTime(-74, 11, { x, y, z })
    expect(r.hours).toBeCloseTo(12, 5)
    expect(r.elevation).toBeCloseTo(90, 3)
    expect(solarTime(16, 11, { x, y, z }).hours).toBeCloseTo(18, 5)
  })
  it('de lejos no cambia nada y de cerca solo quedan las imágenes', () => {
    expect(groundView(1)).toEqual({ tiles: 0, flat: 0, clouds: 1, air: 1, relief: 1 })
    expect(groundView(0.01)).toEqual({ tiles: 1, flat: 1, clouds: 0, air: 0, relief: 0 })
  })
})

describe('fronteras', () => {
  const b = file('borders.bin'), [simple, fine] = decodeBorders(new Uint8Array(b).buffer)
  it('se leen los dos niveles con coordenadas válidas', () => {
    expect(simple.length).toBe(fine.length)
    const points = (l: typeof simple): number => l.reduce((n, x) => n + x.pts.length / 2, 0)
    expect(points(fine)).toBeGreaterThan(points(simple) * 2)
    for (const l of fine) for (let i = 0; i < l.pts.length; i += 2) expect(Math.abs(l.pts[i]!) <= 180.001 && Math.abs(l.pts[i + 1]!) <= 90).toBe(true)
  })
  it('la frontera de Colombia y Venezuela pasa junto a Cúcuta', () => {
    let near = Infinity
    for (const l of fine) for (let i = 0; i < l.pts.length; i += 2) near = Math.min(near, arcBetween(-72.5, 7.89, l.pts[i]!, l.pts[i + 1]!) * EARTH_KM)
    expect(near).toBeLessThan(15)
  })
})

describe('teselas', () => {
  const view = (lon: number, lat: number, alt: number) => ({ cam: localDirection(lon, lat).map((x) => x * (1 + alt)) as [number, number, number], focal: 1100, sees: () => true, coarse: 1.4, limit: 400, maxZ: 13 })
  it('la tesela de un punto lo contiene', () => {
    const t = tileAt(-74.78, 10.97, 13), b = tileBounds(t)
    expect(-74.78).toBeGreaterThanOrEqual(b.west)
    expect(-74.78).toBeLessThan(b.west + b.size)
    expect(10.97).toBeLessThanOrEqual(b.north)
    expect(10.97).toBeGreaterThan(b.north - b.size)
    expect(SURFACES.earth!.url!(t)).toMatch(/WGS84\/13\/\d+\/\d+\.jpg$/)
  })
  it('más cerca, más detalle, sin pasar del máximo', () => {
    const z = (alt: number): number => selectTiles(view(-74.78, 10.97, alt))[0]!.z
    expect(z(0.3)).toBeLessThan(z(0.05))
    expect(z(0.05)).toBeLessThan(z(0.005))
    expect(z(0.0008)).toBe(13)
  })
  it('las elegidas no se solapan y la primera es la que está debajo', () => {
    const list = selectTiles(view(-74.78, 10.97, 0.02)), t = list[0]!
    expect(tileAt(-74.78, 10.97, t.z)).toMatchObject({ x: t.x, y: t.y })
    expect(list.some((a) => list.some((b) => b.z > a.z && b.x >> (b.z - a.z) === a.x && b.y >> (b.z - a.z) === a.y))).toBe(false)
  })
})

describe('satélites artificiales', () => {
  const head = 'OBJECT_NAME,OBJECT_ID,EPOCH,MEAN_MOTION,ECCENTRICITY,INCLINATION,RA_OF_ASC_NODE,ARG_OF_PERICENTER,MEAN_ANOMALY,EPHEMERIS_TYPE,CLASSIFICATION_TYPE,NORAD_CAT_ID,ELEMENT_SET_NO,REV_AT_EPOCH,BSTAR,MEAN_MOTION_DOT,MEAN_MOTION_DDOT'
  const sats = buildSats('visual', `${head}\nSL-3 R/B,1964-053B,2026-12-22T23:45:55.520352,14.61507708,.00675668,65.0751,205.8986,198.9491,160.9094,0,U,877,999,30892,.16224406E-4,-.41E-6,0\nISS (ZARYA),1998-067A,2026-12-22T23:45:55.520352,15.5,.0006,51.6,205,198,160,0,U,25544,999,30892,.1E-4,0,0`)
  const pos = new Float32Array(3), vel = new Float32Array(3)
  it('descarta la ISS, que ya es un cuerpo propio', () => expect(sats.map((s) => s.id)).toEqual(['877']))
  it('la órbita tiene altura, velocidad e inclinación coherentes', () => {
    const jd = sats[0]!.rec.jdsatepoch
    let top = 0
    for (let k = 0; k < 100; k++) {
      expect(propagateSat(sats[0]!, jd + k / 1400, pos, 0, vel)).toBe(true)
      const r = Math.hypot(...pos)
      expect(r).toBeGreaterThan(1.09)
      expect(r).toBeLessThan(1.13)
      expect(Math.hypot(...vel) * EARTH_KM).toBeCloseTo(7.5, 0)
      top = Math.max(top, lonLat(pos[0]!, pos[1]!, pos[2]!).lat)
    }
    expect(top).toBeCloseTo(65, 0)
  })
  it('lejos de la fecha de los datos no se inventa la posición', () => expect(propagateSat(sats[0]!, sats[0]!.rec.jdsatepoch + 40, pos, 0, vel)).toBe(false))
  it('el giro de la Tierra coincide con el del planeta dibujado', () => {
    // Ángulo de rotación de la Tierra del modelo IAU: W = 190,147 + 360,9856235·d, medido desde el nodo (90° de ascensión recta).
    // La fórmula del IAU es lineal y difiere de la hora sidérea real en medio grado: los satélites usan esta última.
    const d = 9853.25, w = (((190.147 + 360.9856235 * d + 90) % 360) + 360) % 360, g = (siderealAngle(2451545 + d) * 180) / Math.PI
    expect(Math.abs(wrapLon(w - g))).toBeLessThan(1)
  })
})
