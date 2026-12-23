import { useMemo } from 'react'
import { apsides, helioElements } from '@/astronomy/apsides'
import { AU_KM } from '@/astronomy/constants'
import { dateFromJd } from '@/astronomy/time'
import { getBody, type BodyData } from '@/data'
import type { MarkKind } from '@/engine/orbitMarks'
import { useT, type Key } from '@/i18n'
import { useApp } from '@/store/useApp'
import { approxDate, au, km, num } from './format'

/** Inclinación media de la órbita lunar respecto a la eclíptica. */
const MOON_INCLINATION = 5.145

/** Inclinación respecto a la eclíptica en grados, si el modelo la da. */
export function inclinationOf(id: string, jd: number): number | undefined {
  const i = id === 'moon' ? MOON_INCLINATION : helioElements(id, jd)?.i
  return i !== undefined && Math.abs(i) < 0.05 ? 0 : i
}

/** Nombre de los puntos extremos según el cuerpo alrededor del que se gira. */
export const apsisNames = (b: BodyData): [Key, Key] =>
  b.parent === 'earth' ? ['perigee', 'apogee'] : b.parent && b.parent !== 'sun' ? ['periapsis', 'apoapsis'] : ['perihelion', 'aphelion']

/** Textos de la órbita señalada; `Labels` los coloca en cada fotograma. */
export function OrbitMarks() {
  const id = useApp((s) => (s.showOrbits && (s.orbitView.apsides || s.orbitView.incline) ? (s.hovered ?? s.selected) : null))
  return id && id !== 'sun' ? <Texts key={id} id={id} /> : null
}

function Texts({ id }: { id: string }) {
  const { t, lang } = useT()
  const day = useApp((s) => Math.floor(s.jd))
  const b = getBody(id)
  const a = useMemo(() => apsides(id, day), [id, day])
  const i = inclinationOf(id, day)
  const [near, away] = apsisNames(b)
  const rows: [MarkKind, string][] = []
  if (a) for (const [k, name, p] of [['peri', near, a.peri], ['aph', away, a.aph]] as const) {
    if (!p) continue
    rows.push([k, [t(name), b.parent === 'sun' ? au(p.au, lang) : km(p.au * AU_KM, lang), approxDate(dateFromJd(p.jd), p.precision, lang)].filter(Boolean).join(' · ')])
  }
  if (i !== undefined) rows.push(['incline', `${t('inclination')} ${num(i, lang)}°`])
  return <>{rows.map(([k, text]) => <span key={k} data-mark={k} data-body={id} className="label minor orbit-mark"><span className="tag">{text}</span></span>)}</>
}
