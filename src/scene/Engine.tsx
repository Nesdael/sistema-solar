import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AU_KM } from '@/astronomy/constants'
import { rig } from '@/engine/camera'
import { clock } from '@/engine/clock'
import { DynamicResolution, lowerQuality, type QualityConfig } from '@/engine/quality'
import { KM_TO_REAL } from '@/engine/scale'
import { releaseUnused } from '@/engine/textures'
import { world } from '@/engine/world'
import { t } from '@/i18n'
import { useApp } from '@/store/useApp'
import { stepCut } from './cut'

/** Distancia física aproximada de la cámara a la superficie del objetivo. */
function cameraKm(): number | null {
  if (world.mode === 'compare') return null
  const id = rig.target === 'center' ? 'sun' : rig.target
  const s = world.get(id)
  if (world.mode === 'real') return Math.max(0, s.camDist - s.radius) / KM_TO_REAL
  // Modo visual: cerca, en radios del cuerpo; en la vista general, invirtiendo la compresión.
  if (rig.target === 'center') return (s.camDist / 60) ** (1 / 0.55) * AU_KM
  return Math.max(0, s.camDist / s.radius - 1) * s.data.radiusKm
}

/** Orden por fotograma: reloj → universo → cámara → (objetos) → composición. */
export function Engine({ q }: { q: QualityConfig }) {
  const { size, set } = useThree()
  const setDpr = useThree((s) => s.setDpr)
  const dyn = useMemo(() => new DynamicResolution(), [q])
  const ui = useRef(0)
  const sweep = useRef(0)
  const canvas = useThree((s) => s.gl.domElement)
  const [lost, setLost] = useState(false)

  // Las texturas ya no están en RAM: si la GPU pierde el contexto hay que volver a cargar.
  useEffect(() => {
    const f = (): void => setLost(true)
    canvas.addEventListener('webglcontextlost', f)
    return () => canvas.removeEventListener('webglcontextlost', f)
  }, [canvas])
  if (lost) throw new Error('WebGL context lost')

  useEffect(() => { set({ camera: rig.camera }) }, [set])
  useEffect(() => { rig.resize(size.width, size.height) }, [size])
  useEffect(() => { setDpr(Math.min(devicePixelRatio, q.dpr)) }, [q, setDpr])

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.1)
    const s = useApp.getState()
    clock.tick(dt)
    world.compareIds = s.compareIds
    world.update(dt)
    rig.update(dt)
    // Los vectores relativos dependen del origen recién actualizado.
    stepCut(s.xray, dt)

    const scale = dyn.sample(raw)
    if (scale !== null) setDpr(Math.min(devicePixelRatio, q.dpr) * scale)
    if (dyn.struggling && s.quality === 'auto' && s.resolved !== 'low') {
      useApp.setState({ resolved: lowerQuality(s.resolved) })
      s.notify(t('autoLower'))
    }
    if ((sweep.current += dt) > 2) { sweep.current = 0; releaseUnused(clock.elapsed) }

    ui.current += dt
    if (ui.current < 0.12) return
    ui.current = 0
    const patch: Partial<typeof s> = { jd: clock.jd, live: clock.live, limited: world.limited, camDistKm: cameraKm() }
    if (s.travel) patch.travel = { ...s.travel, progress: rig.travelProgress }
    if (s.light) {
      const seconds = Math.min(s.light.total, (clock.elapsed - s.light.startedAt) * s.light.speed)
      if (seconds !== s.light.seconds) patch.light = { ...s.light, seconds }
    }
    if (s.selected && !world.get(s.selected).exists) { patch.selected = null; rig.flyTo('center') }
    useApp.setState(patch)
  }, -100)
  return null
}
