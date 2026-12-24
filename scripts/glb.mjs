/** Aligera un modelo GLB: deja una sola copia de cada textura, en WebP y con el lado limitado. */
import sharp from 'sharp'

export async function slimGlb(buf, side = 1024) {
  const n = buf.readUInt32LE(12), j = JSON.parse(buf.subarray(20, 20 + n).toString()), bin = buf.subarray(28 + n)
  if (!j.images?.length) return buf
  const view = (i) => { const v = j.bufferViews[i]; return bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength) }
  // Los originales traen la misma imagen en PNG y en WebP: basta una, y mejor partir del PNG.
  const used = [...new Set(j.textures.map((t) => t.source))], data = j.bufferViews.map((_, i) => view(i))
  const drop = new Set(j.images.map((i) => i.bufferView)), images = []
  for (const s of used) {
    const webp = await sharp(view(j.images[s].bufferView)).resize(side, side, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer()
    data.push(webp)
    j.bufferViews.push({ buffer: 0 })
    images.push({ mimeType: 'image/webp', name: j.images[s].name, bufferView: data.length - 1 })
  }
  for (const t of j.textures) { t.extensions = { EXT_texture_webp: { source: used.indexOf(t.source) } }; delete t.source }
  j.images = images
  const at = new Map(), views = [], parts = []
  let offset = 0
  data.forEach((d, i) => {
    if (drop.has(i)) return
    at.set(i, views.length)
    views.push({ ...j.bufferViews[i], byteOffset: offset, byteLength: d.length })
    const pad = (4 - (d.length % 4)) % 4
    parts.push(d, Buffer.alloc(pad))
    offset += d.length + pad
  })
  const move = (o) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) k === 'bufferView' ? (o[k] = at.get(v)) : move(v) }
  move({ ...j, bufferViews: null })
  j.bufferViews = views
  j.buffers = [{ byteLength: offset }]
  for (const k of ['extensionsUsed', 'extensionsRequired']) j[k] = [...new Set([...(j[k] ?? []), 'EXT_texture_webp'])]
  let text = Buffer.from(JSON.stringify(j))
  text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)])
  const head = Buffer.alloc(20), mid = Buffer.alloc(8)
  head.write('glTF', 0)
  head.writeUInt32LE(2, 4)
  head.writeUInt32LE(28 + text.length + offset, 8)
  head.writeUInt32LE(text.length, 12)
  head.write('JSON', 16)
  mid.writeUInt32LE(offset, 0)
  mid.write('BIN\0', 4)
  return Buffer.concat([head, text, mid, ...parts])
}

/** Cambia el color de un material. */
export function paintGlb(buf, name, rgb) {
  const n = buf.readUInt32LE(12), j = JSON.parse(buf.subarray(20, 20 + n).toString())
  const m = j.materials.find((x) => x.name === name)
  if (!m) throw new Error(`falta el material ${name}`)
  m.pbrMetallicRoughness.baseColorFactor = [...rgb, 1]
  let text = Buffer.from(JSON.stringify(j))
  text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)])
  const head = Buffer.from(buf.subarray(0, 20)), rest = buf.subarray(20 + n)
  head.writeUInt32LE(20 + text.length + rest.length, 8)
  head.writeUInt32LE(text.length, 12)
  return Buffer.concat([head, text, rest])
}
