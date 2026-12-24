/** Fotografías y vídeos de la escena, sin la interfaz. */
import { metrics } from './metrics'

/** Fotografía pedida: `scene/Capture.tsx` la atiende dentro del bucle de dibujo. */
export interface Shot { width: number; done: (b: Blob | null, w: number, h: number) => void }
let pending: Shot | null = null
export const takeShot = (): Shot | null => { const s = pending; pending = null; return s }
/** `width` en píxeles; 0 es el tamaño de la pantalla. */
export function capture(width: number): Promise<{ blob: Blob; width: number; height: number }> {
  return new Promise((ok, no) => {
    if (pending) { no(new Error('busy')); return }
    pending = { width, done: (blob, w, h) => (blob ? ok({ blob, width: w, height: h }) : no(new Error('empty'))) }
  })
}

/**
 * Ancho posible: ni más de lo que admite la GPU ni tanta memoria que pueda perder el contexto.
 * El suavizado multiplica la memoria, así que en ultra el máximo es menor.
 */
export function shotWidth(want: number, aspect: number, limit: number, msaa: number): number {
  const budget = 34e6 / Math.max(1, msaa)
  return Math.floor(Math.min(want, limit, limit * aspect, Math.sqrt(budget * aspect)))
}

const TYPES = ['video/mp4;codecs=avc1.640033', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
export const videoType = (): string | null => (typeof MediaRecorder === 'undefined' || typeof HTMLCanvasElement.prototype.captureStream !== 'function' ? null : (TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? null))
let recorder: MediaRecorder | null = null
export const recording = (): boolean => recorder !== null
/** Graba el lienzo hasta llamar a la función devuelta. La resolución no cambia mientras tanto. */
export function record(): { stop: () => Promise<Blob> } {
  const canvas = document.querySelector('canvas'), type = videoType()
  if (!canvas || !type || recorder) throw new Error('unsupported')
  const parts: Blob[] = [], stream = canvas.captureStream(60), r = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 18e6 })
  recorder = r
  metrics.frozen = true
  r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data) }
  const end = new Promise<Blob>((ok) => { r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); recorder = null; metrics.frozen = false; ok(new Blob(parts, { type: type.split(';')[0]! })) } })
  r.start(1000)
  return { stop: () => { if (r.state !== 'inactive') r.stop(); return end } }
}

export function download(blob: Blob, name: string): void {
  const a = document.createElement('a'), url = URL.createObjectURL(blob)
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 20000)
}
/** `orbita-saturno-2026-12-24-153012.png` */
export const fileName = (what: string, ext: string, now = new Date()): string => `orbita-${what || 'sistema-solar'}-${now.toISOString().slice(0, 19).replace('T', '-').replace(/:/g, '')}.${ext}`
