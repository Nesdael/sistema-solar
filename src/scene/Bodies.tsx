import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import type { QualityConfig } from '@/engine/quality'
import { TIERS } from '@/engine/textures'
import { BODIES } from '@/data'
import { BodyView } from './BodyView'

const IDS = BODIES.filter((b) => b.id !== 'sun' && b.id in TIERS).map((b) => b.id)

/** Todos los cuerpos esféricos con mapa real. */
export function Bodies({ q }: { q: QualityConfig }) {
  const views = useMemo(() => IDS.map((id) => new BodyView(id, q)), [q])
  useEffect(() => () => views.forEach((v) => v.dispose()), [views])
  useFrame((_, dt) => { for (const v of views) v.update(dt) })
  return <>{views.map((v) => <primitive key={v.id} object={v.root} />)}</>
}
