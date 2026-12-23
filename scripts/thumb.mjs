/** Miniaturas de los mundos, para los guiones que preparan mapas. */
import sharp from 'sharp'

const OUT = 'public'
// Miniaturas: esfera ortográfica iluminada calculada a partir de cada mapa.
const T = 160
export async function thumb(id, src, { sun = false, tilt = 0.25, lon = 0, rings = false } = {}) {
  const W = 1024, H = 512
  const px = await sharp(src, { limitInputPixels: false }).resize(W, H, { fit: 'fill' }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
  const ch = px.info.channels
  const ringPx = rings ? await sharp(`${OUT}/textures/saturn_ring.png`).resize(512, 1, { fit: 'fill' }).ensureAlpha().raw().toBuffer() : null
  const S = T * 2, out = Buffer.alloc(S * S * 4), R = rings ? S * 0.245 : S * 0.47
  const L = [-0.55, 0.45, 0.7], ln = Math.hypot(...L)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let r = 0, g = 0, b = 0, a = 0
    const nx = (x - S / 2) / R, ny = -(y - S / 2) / R, d2 = nx * nx + ny * ny
    const edge = Math.min(1, Math.max(0, (1 - Math.sqrt(d2)) * R))
    if (d2 < 1) {
      const nz = Math.sqrt(1 - d2)
      const yy = ny * Math.cos(tilt) + nz * Math.sin(tilt), zz = -ny * Math.sin(tilt) + nz * Math.cos(tilt)
      const u = ((Math.atan2(nx, zz) + lon) / (2 * Math.PI) + 1.5) % 1, v = Math.acos(yy) / Math.PI
      const i = (Math.min(H - 1, Math.floor(v * H)) * W + Math.min(W - 1, Math.floor(u * W))) * ch
      const lam = sun ? 0.75 + 0.35 * nz : Math.max(0.05, (nx * L[0] + ny * L[1] + nz * L[2]) / ln) * 1.2
      ;[r, g, b] = [0, 1, 2].map((k) => Math.min(255, px.data[i + (ch >= 3 ? k : 0)] * lam)); a = 255 * edge
    }
    if (rings) {
      const rx = nx, ry = ny / 0.3, rr = Math.hypot(rx, ry), t = (rr - 1.239) / (2.27 - 1.239)
      if (t > 0 && t < 1 && (ny < 0 || d2 >= 1)) {
        const i = Math.floor(t * 511) * 4, ra = ringPx[i + 3] / 255
        r = r * (1 - ra) + ringPx[i] * ra; g = g * (1 - ra) + ringPx[i + 1] * ra; b = b * (1 - ra) + ringPx[i + 2] * ra
        a = Math.max(a, ra * 255)
      }
    }
    const o = (y * S + x) * 4
    out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = a
  }
  await sharp(out, { raw: { width: S, height: S, channels: 4 } }).resize(T, T).webp({ quality: 88 }).toFile(`${OUT}/thumbs/${id}.webp`)
}
