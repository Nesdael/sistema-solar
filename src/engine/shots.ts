/** Álbum de fotografías, guardado en este dispositivo con IndexedDB. */
export interface Photo { id: number; name: string; at: number; width: number; height: number; blob: Blob; thumb: Blob }
const MAX = 40
let db: Promise<IDBDatabase> | null = null
function open(): Promise<IDBDatabase> {
  return (db ??= new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open('orbita', 1)
    r.onupgradeneeded = () => { r.result.createObjectStore('photos', { keyPath: 'id' }) }
    r.onsuccess = () => ok(r.result)
    r.onerror = () => no(r.error ?? new Error('indexedDB'))
  }).catch((e: unknown) => { db = null; throw e }))
}
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await open()
  return new Promise((ok, no) => {
    const tx = d.transaction('photos', mode), r = f(tx.objectStore('photos'))
    tx.oncomplete = () => ok(r.result)
    tx.onerror = tx.onabort = () => no(tx.error ?? new Error('indexedDB'))
  })
}
export const photos = async (): Promise<Photo[]> => ((await run('readonly', (s) => s.getAll())) as Photo[]).sort((a, b) => b.id - a.id)
export const deletePhoto = (id: number): Promise<undefined> => run('readwrite', (s) => s.delete(id))

async function thumbOf(blob: Blob): Promise<Blob> {
  const img = await createImageBitmap(blob), w = 320, h = Math.round((w * img.height) / img.width), c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, w, h)
  img.close()
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('thumb'))), 'image/webp', 0.8))
}
/** Guarda una fotografía; si hay demasiadas, se borran las más antiguas. */
export async function savePhoto(p: Pick<Photo, 'name' | 'width' | 'height' | 'blob'>): Promise<void> {
  const at = Date.now()
  const thumb = await thumbOf(p.blob)
  await run('readwrite', (s) => s.put({ ...p, id: at, at, thumb }))
  for (const old of (await photos()).slice(MAX)) await deletePhoto(old.id)
}
