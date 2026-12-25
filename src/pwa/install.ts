/** Aplicación instalable: registro, actualizaciones, instalación y archivos guardados. El resto de la aplicación no depende de esto. */
import { create } from 'zustand'

interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
interface SavedFile { path: string; size: number; key: string }
interface PwaState {
  /** El trabajador de servicio está en marcha: funciona sin conexión con lo guardado. */
  ready: boolean
  canInstall: boolean; installed: boolean; offline: boolean
  /** Hay una versión nueva descargada, a la espera. */
  update: boolean
  /** Bytes guardados y totales de texturas y datos. `null`: sin contar todavía. */
  saved: number | null; total: number
  /** Avance de la descarga completa, de 0 a 1. */
  saving: number | null; failed: boolean
}
const standalone = (): boolean => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
export const usePwa = create<PwaState>(() => ({ ready: false, canInstall: false, installed: false, offline: false, update: false, saved: null, total: 0, saving: null, failed: false }))
export const supported = (): boolean => import.meta.env.PROD && 'serviceWorker' in navigator && 'caches' in globalThis
/** iPhone y iPad no dejan abrir la instalación desde la página. */
export const isApple = (): boolean => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

let ask: InstallEvent | null = null, waiting: ServiceWorker | null = null, reload = false, abort: AbortController | null = null
const DATA = 'orbita-data', HOUR = 3_600_000

/** Se llama al arrancar: el navegador puede ofrecer la instalación antes de que la interfaz exista. */
export function listenInstall(): void {
  usePwa.setState({ installed: standalone(), offline: !navigator.onLine })
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e as InstallEvent; usePwa.setState({ canInstall: true }) })
  addEventListener('appinstalled', () => { ask = null; usePwa.setState({ canInstall: false, installed: true }) })
  addEventListener('online', () => usePwa.setState({ offline: false })); addEventListener('offline', () => usePwa.setState({ offline: true }))
}
export async function install(): Promise<void> {
  const e = ask
  if (!e) return
  ask = null; usePwa.setState({ canInstall: false })
  await e.prompt()
  await e.userChoice
}

/** Registra el trabajador cuando la aplicación ya ha cargado, para no competir con las texturas. */
export async function startWorker(): Promise<void> {
  if (!supported()) return
  const sw = navigator.serviceWorker, first = !sw.controller
  try {
    const reg = await sw.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL, updateViaCache: 'none' })
    const seen = (w: ServiceWorker | null): void => {
      if (!w) return
      const check = (): void => { if (w.state === 'installed' && sw.controller) { waiting = w; usePwa.setState({ update: true }) } }
      check(); w.addEventListener('statechange', check)
    }
    seen(reg.waiting); seen(reg.installing)
    reg.addEventListener('updatefound', () => seen(reg.installing))
    sw.addEventListener('controllerchange', () => { if (reload) location.reload() })
    const active = (await sw.ready).active
    usePwa.setState({ ready: true })
    // En la primera visita, los mapas ya descargados aún no están guardados.
    if (first) active?.postMessage({ type: 'warm', urls: performance.getEntriesByType('resource').map((r) => r.name) })
    let last = Date.now()
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > HOUR) { last = Date.now(); void reg.update().catch(() => undefined) } })
  } catch (e) { console.info('Sin modo sin conexión:', e) }
}
/** Pasa a la versión nueva y recarga. */
export function applyUpdate(): void { reload = true; waiting?.postMessage({ type: 'update' }) }

async function files(): Promise<SavedFile[]> {
  const w = (await navigator.serviceWorker.ready).active
  return new Promise((done, fail) => {
    const c = new MessageChannel(), id = setTimeout(() => fail(new Error('sin respuesta')), 5000)
    c.port1.onmessage = (e: MessageEvent<SavedFile[]>) => { clearTimeout(id); done(e.data) }
    w?.postMessage({ type: 'files' }, [c.port2])
  })
}
export async function countSaved(): Promise<void> {
  const list = await files(), keys = new Set((await (await caches.open(DATA)).keys()).map((r) => r.url))
  usePwa.setState({ total: list.reduce((a, f) => a + f.size, 0), saved: list.reduce((a, f) => a + (keys.has(f.key) ? f.size : 0), 0) })
}
/** Descarga todo lo que falta. Lo ya guardado se conserva si se cancela. */
export async function saveAll(): Promise<void> {
  if (abort) return
  const stop = (abort = new AbortController())
  usePwa.setState({ saving: 0, failed: false })
  try {
    void navigator.storage?.persist?.().catch(() => false)
    const c = await caches.open(DATA), have = new Set((await c.keys()).map((r) => r.url)), list = await files(), left = list.filter((f) => !have.has(f.key)), total = list.reduce((a, f) => a + f.size, 0)
    let done = total - left.reduce((a, f) => a + f.size, 0)
    const work = async (): Promise<void> => {
      for (let f = left.shift(); f && !stop.signal.aborted; f = left.shift()) {
        const r = await fetch(import.meta.env.BASE_URL + f.path, { signal: stop.signal })
        if (!r.ok) throw new Error(`${r.status} ${f.path}`)
        // Se guarda aquí también: así un fallo de espacio se nota.
        await c.put(f.key, r)
        done += f.size
        usePwa.setState({ saving: total ? done / total : 1 })
      }
    }
    await Promise.all([work(), work(), work(), work()])
  } catch { if (!stop.signal.aborted) { stop.abort(); usePwa.setState({ failed: true }) } }
  abort = null
  usePwa.setState({ saving: null })
  await countSaved().catch(() => undefined)
}
export const stopSaving = (): void => abort?.abort()
export async function clearSaved(): Promise<void> { await caches.delete(DATA); await countSaved() }
