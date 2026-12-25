/*
 * Trabajador de servicio de ORBITA. `plugin.ts` lo copia a la raíz al compilar y rellena estas tres constantes.
 * - SHELL: programa y tipografías. Se guarda entero al instalar, en una caché propia de cada versión.
 * - FILES: texturas, datos y modelos, con la huella de su contenido. Se guardan según se usan y, si uno cambia, se descarta.
 */
const VERSION = '__VERSION__', SHELL = __SHELL__, FILES = __FILES__
const APP = `orbita-app-${VERSION}`, DATA = 'orbita-data', ROOT = new URL('./', self.location.href)
const rel = (url) => (url.origin === ROOT.origin && url.pathname.startsWith(ROOT.pathname) ? decodeURIComponent(url.pathname.slice(ROOT.pathname.length)) : null)
const keyOf = (path) => new URL(`${path}?h=${FILES[path][0]}`, ROOT).href

self.addEventListener('install', (e) => {
  // Todo o nada: con un solo archivo que falle, sigue la versión anterior.
  e.waitUntil(caches.open(APP).then((c) => c.addAll(SHELL.map((p) => new Request(new URL(p, ROOT), { cache: 'no-cache' })))))
})
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('orbita-app-') && k !== APP) await caches.delete(k)
    const c = await caches.open(DATA), good = new Set(Object.keys(FILES).map(keyOf))
    for (const r of await c.keys()) if (!good.has(r.url)) await c.delete(r)
    await self.clients.claim()
  })())
})

async function file(path, signal) {
  const c = await caches.open(DATA), key = keyOf(path), old = await c.match(key)
  if (old) return old
  const r = await fetch(new URL(path, ROOT), { cache: 'no-cache', signal })
  // Sin espacio, se sigue sin guardar.
  if (r.status === 200) c.put(key, r.clone()).catch(() => undefined)
  return r
}
self.addEventListener('fetch', (e) => {
  const q = e.request
  if (q.method !== 'GET' || q.headers.has('range')) return
  const path = rel(new URL(q.url))
  if (path === null) return
  // Las direcciones de la aplicación (/explorar/marte) no llevan punto.
  if (q.mode === 'navigate') { if (!path.includes('.') || path === 'index.html') e.respondWith(caches.open(APP).then((c) => c.match(new URL('index.html', ROOT))).then((r) => r ?? fetch(q))) }
  else if (Object.hasOwn(FILES, path)) e.respondWith(file(path, q.signal))
  else if (SHELL.includes(path)) e.respondWith(caches.open(APP).then((c) => c.match(new URL(path, ROOT))).then((r) => r ?? fetch(q)))
})
self.addEventListener('message', (e) => {
  const m = e.data ?? {}
  if (m.type === 'update') self.skipWaiting()
  // Lo que se descargó antes de que este trabajador existiera.
  else if (m.type === 'warm') e.waitUntil((async () => { for (const u of m.urls) { const p = rel(new URL(u)); if (p !== null && Object.hasOwn(FILES, p)) await file(p).catch(() => undefined) } })())
  else if (m.type === 'files') e.ports[0]?.postMessage(Object.entries(FILES).map(([path, [, size]]) => ({ path, size, key: keyOf(path) })))
})
