/**
 * Volcanes de Ío, géiseres de Encélado y penachos de Tritón.
 * Posiciones: nomenclatura de la UAI. Alturas: sobrevuelos de Voyager, Galileo, Cassini y New Horizons.
 */
export type PlumeKind = 'umbrella' | 'jet' | 'wind'
export interface Plume {
  lon: number
  lat: number
  /** Altura y anchura en km. */
  h: number
  w: number
  kind: PlumeKind
  color: [number, number, number]
  /** Densidad, de 0 a 1. */
  k: number
}

const BLUE: Plume['color'] = [0.62, 0.78, 1], RED: Plume['color'] = [1, 0.6, 0.4]
const io = (lon: number, lat: number, h: number, w: number, k = 1, color = BLUE): Plume => ({ lon, lat, h, w, kind: 'umbrella', color, k })

const D = Math.PI / 180
/** Grietas del polo sur de Encélado: centro en grados desde el polo, y cinco chorros en cada una. */
const STRIPES = [[74.1, -80.6], [129.5, -86.9], [-154.5, -81.6], [-137.6, -75.6]] as const
const jets = STRIPES.flatMap(([lon, lat], s) => {
  const x = (90 + lat) * Math.cos(lon * D), y = (90 + lat) * Math.sin(lon * D)
  return [-10, -5, 0, 5, 10].map((t, i): Plume => {
    const px = x + 0.81 * t, py = y - 0.58 * t, r = (i * 7 + s * 11) % 5
    return { lon: Math.atan2(py, px) / D, lat: Math.hypot(px, py) - 90, h: 95 + r * 26, w: 34 + r * 5, kind: 'jet', color: [0.82, 0.92, 1], k: 0.55 + r * 0.1 }
  })
})

export const PLUMES: Record<string, Plume[]> = {
  io: [
    io(104.7, -18.7, 300, 1000, 0.9, RED), io(-123.5, 62.8, 330, 900, 0.8), io(-153.9, -1.5, 80, 250), io(51.2, 17.5, 150, 420, 0.7), io(150.1, -29.6, 90, 240), io(-57.3, -50.3, 80, 240),
    io(-115.2, 25, 90, 260), io(-133.1, 39.2, 240, 620, 0.55), io(-172.3, 18.7, 85, 220), io(-171.7, 29.3, 90, 230), io(-33.4, -17.5, 70, 200),
  ],
  enceladus: [...jets, { lon: 0, lat: -90, h: 480, w: 420, kind: 'jet', color: [0.7, 0.84, 1], k: 0.22 }],
  // Suben unos 8 km y el viento los arrastra más de 100. Aquí se dibujan unas diez veces más altos.
  triton: [{ lon: -0.5, lat: -50.5, h: 95, w: 330, kind: 'wind', color: [0.17, 0.15, 0.15], k: 1 }, { lon: 35, lat: -57, h: 95, w: 300, kind: 'wind', color: [0.17, 0.15, 0.15], k: 0.9 }],
}

/** Focos de lava de Ío que se ven de noche: longitud, latitud y brillo. */
export const HOT_SPOTS: readonly [number, number, number][] = [
  [51.2, 13, 1.6], [104.7, -18.7, 1], [-123.5, 62.8, 1], [116.7, -12.3, 0.9], [-153.9, -1.5, 0.7], [35.2, -8.6, 0.6], [-141.2, -18.7, 0.8], [-74.5, 40.1, 0.7], [-160.1, -19.9, 0.7], [-115.2, 25, 0.8],
  [-133.1, 39.2, 0.8], [148.7, -26.8, 0.7], [151.5, 29.9, 0.7], [-172.3, 18.7, 0.6], [-171.7, 29.3, 0.6], [-33.4, -17.5, 0.8], [22.8, 45.4, 0.9], [-57.8, -50.9, 0.6], [-124.2, 16.6, 0.5], [-122.3, 19.7, 0.5],
]

/** Punto que se deja en el borde del disco para ver la actividad, y distancia en radios. `above`: visto desde arriba. */
export const PLUME_VIEW: Record<string, { lon: number; lat: number; dist: number; above?: boolean }> = {
  io: { lon: 104.7, lat: -18.7, dist: 3.6 },
  enceladus: { lon: 0, lat: -90, dist: 5.4 },
  triton: { lon: 15, lat: -55, dist: 1.95, above: true },
}
