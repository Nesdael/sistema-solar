/** Lugar de la Tierra desde el que se mira el cielo. Se guarda solo en este dispositivo. */
import { create } from 'zustand'
import type { L } from '@/data/types'

export interface SkySpot { name: L; lat: number; lon: number; /** Habitantes, para estimar la contaminación lumínica. */ pop?: number; /** Deducido de la zona horaria. */ guess?: boolean }
const KEY = 'orbita:lugar'
function read(): SkySpot | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as SkySpot | null
    return v && Array.isArray(v.name) && Math.abs(v.lat) <= 90 && Math.abs(v.lon) <= 180 ? v : null
  } catch { return null }
}
export const useSpot = create<{ spot: SkySpot | null }>()(() => ({ spot: read() }))
export function setSpot(spot: SkySpot): void {
  useSpot.setState({ spot })
  try { localStorage.setItem(KEY, JSON.stringify(spot)) } catch { /* sin almacenamiento */ }
}
/** Pide la ubicación al navegador, que pregunta antes. No sale del dispositivo. */
export const locate = (): Promise<void> => new Promise((ok, no) => {
  if (!('geolocation' in navigator)) { no(new Error('sin geolocalización')); return }
  // Con unos 10 km basta para mirar el cielo: se redondea antes de guardarla.
  navigator.geolocation.getCurrentPosition((p) => { setSpot({ name: ['Tu ubicación', 'Your location'], lat: Math.round(p.coords.latitude * 10) / 10, lon: Math.round(p.coords.longitude * 10) / 10 }); ok() }, no, { maximumAge: 600000, timeout: 15000 })
})
