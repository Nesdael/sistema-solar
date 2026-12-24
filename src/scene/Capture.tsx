import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { shotWidth, takeShot, type Shot } from '@/engine/capture'
import { metrics } from '@/engine/metrics'
import type { QualityConfig } from '@/engine/quality'

/** Fotogramas que se dejan pasar tras cambiar el tamaño, para que toda la cadena se ajuste. */
const SETTLE = 5

/** Dibuja la escena al tamaño pedido, la copia en el mismo fotograma y vuelve al tamaño normal. */
export function Capture({ q }: { q: QualityConfig }) {
  const { gl, size, setDpr } = useThree()
  const job = useRef<{ shot: Shot; left: number; back: number } | null>(null)
  useFrame(() => {
    if (job.current) return
    const shot = takeShot()
    if (!shot) return
    const back = gl.getPixelRatio(), max = Math.min(gl.capabilities.maxTextureSize, gl.getContext().getParameter(gl.getContext().MAX_RENDERBUFFER_SIZE) as number)
    const width = shotWidth(shot.width || size.width * Math.max(back, devicePixelRatio), size.width / size.height, max, q.msaa)
    metrics.frozen = true
    setDpr(width / size.width)
    job.current = { shot, left: SETTLE, back }
  }, -101)
  useFrame(() => {
    const j = job.current
    if (!j || --j.left > 0) return
    const { width, height } = gl.domElement
    // Aún en el fotograma: el búfer de dibujo se vacía al terminar.
    gl.domElement.toBlob((b) => j.shot.done(b, width, height), 'image/png')
    setDpr(j.back)
    metrics.frozen = false
    job.current = null
  }, 3)
  return null
}
