import { motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { ChevronDown, ChevronUp, Home, RotateCcw, X } from 'lucide-react'
import { lookback, LEVELS, PC_AU, PC_KM, redshiftAt, roundLength, type Level, type Unit } from '@/astronomy/cosmos'
import { DEEP_LABELS, deepPlace, LEVEL_INFO, ly, type DeepKind, type DeepPlace, type Provenance } from '@/data/cosmos'
import type { L } from '@/data/types'
import { goOverview, leaveDeep, visitDeep, visitLevel } from '@/engine/actions'
import { rig } from '@/engine/camera'
import { sfx } from '@/audio/audio'
import { useT } from '@/i18n'
import { useApp, type Lang } from '@/store/useApp'
import { IconButton } from './common'
import { num } from './format'

/** Fuera del sistema solar: del vecindario estelar en adelante. */
export const isBeyond = (l: Level): boolean => LEVELS.indexOf(l) >= LEVELS.indexOf('stars')

const T = {
  title: ['Escalas del universo', 'Scales of the universe'], intro: ['Dieciséis niveles, del suelo al universo observable. También puedes llegar girando la rueda.', 'Sixteen levels, from the ground to the observable universe. You can also get there with the wheel.'],
  here: ['Estás aquí', 'You are here'], bigger: ['Más lejos', 'Farther'], smaller: ['Más cerca', 'Closer'], ruler: ['Escala de la imagen', 'Image scale'], open: ['Ver las escalas del universo', 'See the scales of the universe'],
  dist: ['Distancia al Sol', 'Distance to the Sun'], light: ['Su luz ha viajado', 'Its light has travelled'], type: ['Tipo espectral', 'Spectral type'], mag: ['Brillo desde la Tierra', 'Brightness from Earth'], sun: ['Frente al Sol', 'Compared with the Sun'], galType: ['Tipo de galaxia', 'Galaxy type'], group: ['Pertenece a', 'Belongs to'], size: ['Tamaño', 'Size'],
  loose: ['Distancia poco segura: la medida tiene mucho margen de error.', 'Uncertain distance: the measurement has a large margin of error.'],
  comoving: ['Es la distancia actual: el espacio se ha estirado mientras la luz viajaba.', 'This is the distance today: space has stretched while the light was travelling.'],
} as const satisfies Record<string, L>
export const KIND: Record<DeepKind, L> = { star: ['Estrella', 'Star'], arm: ['Brazo de la Vía Láctea', 'Arm of the Milky Way'], centre: ['Centro de la Vía Láctea', 'Centre of the Milky Way'], galaxy: ['Galaxia del Grupo Local', 'Local Group galaxy'], cluster: ['Grupo o cúmulo de galaxias', 'Galaxy group or cluster'] }
const MADE: Record<Provenance, readonly [L, string]> = { observed: [['A partir de observaciones', 'From observations'], '#22d3ee'], mixed: [['Datos reales y recreación', 'Real data and recreation'], '#fbbf24'], artistic: [['Recreación', 'Recreation'], '#a78bfa'] }
const UNITS: Record<Unit, L> = { m: ['m', 'm'], km: ['km', 'km'], AU: ['UA', 'AU'], ly: ['años luz', 'light-years'], pc: ['pc', 'pc'], kpc: ['kpc', 'kpc'], Mpc: ['Mpc', 'Mpc'], Gpc: ['Gpc', 'Gpc'] }
/** Cantidades muy grandes, con palabras. */
function big(v: number, lang: Lang): string {
  if (v < 1e6) return num(v < 1000 ? v : +v.toPrecision(3), lang)
  const es = lang === 'es', x = v / 1e6
  if (es) return x >= 1000 ? `${num(+(x / 1000).toPrecision(3), lang)} mil millones` : `${num(+x.toPrecision(3), lang)} ${x < 1.0005 ? 'millón' : 'millones'}`
  return x >= 1000 ? `${num(+(x / 1000).toPrecision(3), lang)} billion` : `${num(+x.toPrecision(3), lang)} million`
}
/** Distancia en la unidad que mejor se lee; más allá de la nube de Oort, en años luz. */
export function farDistance(pc: number, lang: Lang): string {
  const i = lang === 'es' ? 0 : 1
  if (pc * PC_KM < 1.5e7) return `${num(pc * PC_KM, lang)} km`
  if (pc * PC_AU < 20000) return `${num(pc * PC_AU, lang)} ${UNITS.AU[i]}`
  const v = ly(pc), many = lang === 'es' && v >= 1e6
  return `${big(v, lang)}${many ? ' de' : ''} ${UNITS.ly[i]}`
}

/** Regla de la imagen y nivel en el que se está. */
export function ScaleRuler() {
  const { l, lang } = useT()
  const level = useApp((s) => s.level), pc = useApp((s) => s.camPc), open = useApp((s) => s.drawer === 'scales')
  // En la vista general de la escala visual las distancias están comprimidas: una regla engañaría.
  const honest = useApp((s) => s.scale === 'real' || s.geo !== null || s.selected !== null || isBeyond(s.level))
  const focal = rig.height / 2 / Math.tan((rig.camera.fov * Math.PI) / 360), r = pc > 0 && focal > 0 ? roundLength((pc / focal) * 96) : null
  // En las escalas mayores la unidad astronómica es el pársec: se añade la equivalencia.
  const light = r && r.pc >= 1000 ? ` (${big(ly(r.pc) < 1e4 ? Math.round(ly(r.pc) / 100) * 100 : +ly(r.pc).toPrecision(2), lang)}${lang === 'es' && ly(r.pc) >= 1e6 ? ' de' : ''} ${l(UNITS.ly)})` : ''
  return (
    <button type="button" data-cover title={l(T.open)} aria-expanded={open} onClick={() => { sfx('open'); useApp.setState((s) => ({ drawer: open ? null : 'scales', menuOpen: true, panelOpen: innerWidth < 900 ? false : s.panelOpen })) }} className="pointer-events-auto mx-auto mt-1.5 flex w-fit max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-0.5 rounded-lg px-2 py-0.5 text-xs text-snow/90 transition-colors [text-shadow:0_0_6px_#000,0_1px_3px_#000] hover:bg-white/8">
      <span className="font-medium">{l(LEVEL_INFO[level].name)}</span>
      {honest && r && (
        <span className="flex items-center gap-2" role="img" aria-label={`${l(T.ruler)}: ${num(r.value, lang)} ${l(UNITS[r.unit])}`}>
          <span aria-hidden className="h-1.5 border-x border-b border-cyan" style={{ width: (r.pc / pc) * focal }} />
          <span className="tnum whitespace-nowrap">{num(r.value, lang)} {r.unit === 'ly' && r.value === 1 ? l(['año luz', 'light-year']) : l(UNITS[r.unit])}<span className="text-mist max-[599px]:hidden">{light}</span></span>
        </span>
      )}
    </button>
  )
}

/** Cajón con los dieciséis niveles. */
export function ScalePanel() {
  const { l } = useT()
  const level = useApp((s) => s.level), list = useRef<HTMLOListElement>(null)
  useEffect(() => { list.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' }) }, [level])
  return (
    <>
      <h2 className="px-4 pt-4 pb-1 font-display text-base font-medium">{l(T.title)}</h2>
      <p className="px-4 pb-2 text-xs leading-relaxed text-mist">{l(T.intro)}</p>
      <ol ref={list} className="overflow-y-auto px-2 pb-3">
        {LEVELS.map((id, i) => {
          const x = LEVEL_INFO[id], on = id === level
          return (
            <li key={id}>
              <button type="button" aria-current={on ? 'location' : undefined} onClick={() => visitLevel(id)} className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/8 ${on ? 'bg-electric/20' : ''}`}>
                <span className={`tnum w-5 shrink-0 text-right text-xs ${on ? 'text-cyan' : 'text-mist'}`}>{i + 1}</span>
                <span className="min-w-0 flex-1"><span className="block">{l(x.name)}</span><span className="block text-xs text-mist">{on ? `${l(T.here)} · ` : ''}{l(x.size)}</span></span>
              </button>
            </li>
          )
        })}
      </ol>
    </>
  )
}

const GROUPS: Record<string, L> = { MW: ['La Vía Láctea', 'The Milky Way'], M31: ['Andrómeda', 'Andromeda'], Rest: ['Grupo Local', 'Local Group'], LG: ['Grupo Local', 'Local Group'] }
function rowsOf(p: DeepPlace, lang: Lang): [L, string][] {
  const pc = Math.hypot(...p.pos), out: [L, string][] = [[T.dist, `${p.loose ? '≈ ' : ''}${farDistance(pc, lang)}`]]
  // Muy lejos, el tiempo de viaje y la distancia actual dejan de coincidir.
  if (pc > 3e7) out.push([T.light, `${big(lookback(redshiftAt(pc / 1e6)) * 1e9, lang)}${lang === 'es' ? ' de años' : ' years'}`])
  if (p.spectral) out.push([T.type, p.spectral])
  if (p.kind === 'star' && p.mag !== undefined) out.push([T.mag, `${lang === 'es' ? 'magnitud' : 'magnitude'} ${num(p.mag, lang).replace('-', '−')}`])
  if (p.kind === 'star' && p.abs !== undefined && !p.loose) { const k = 10 ** ((4.83 - p.abs) / 2.5); out.push([T.sun, k >= 1 ? `${num(+k.toPrecision(2), lang)} ${lang === 'es' ? 'veces su luz visible' : 'times its visible light'}` : `${num(+(k * 100).toPrecision(2), lang)} % ${lang === 'es' ? 'de su luz visible' : 'of its visible light'}`]) }
  if (p.type) out.push([T.galType, p.type])
  if (p.group && GROUPS[p.group]) out.push([T.group, GROUPS[p.group]![lang === 'es' ? 0 : 1]])
  return out
}

/** Ficha del lugar visitado o, si no hay ninguno, del nivel en el que se está. */
export function DeepCard() {
  const { t, l, lang } = useT()
  const id = useApp((s) => s.deep), level = useApp((s) => s.level)
  const p = id ? deepPlace(id) : undefined, info = LEVEL_INFO[level]
  const [made, color] = MADE[p ? (p.kind === 'arm' || p.kind === 'centre' ? 'mixed' : 'observed') : info.made]
  const rows = p ? rowsOf(p, lang) : ([[T.size, l(info.size)]] as [L, string][]), text = p ? p.text : info.text
  const close = (): void => { if (p) leaveDeep(); else sfx('back'); useApp.setState({ deepCard: false }) }
  return (
    <motion.aside key={id ?? level} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass pointer-events-auto w-full overflow-y-auto rounded-2xl p-4 max-[899px]:max-w-md max-[899px]:max-h-[calc(100dvh-23.8rem)] max-[899px]:p-3 min-[900px]:max-h-[calc(100dvh-25.6rem)] short:hidden" aria-label={l(p?.name ?? info.name)}>
      <div className="flex items-start gap-2">
        <h2 className="min-w-0 flex-1 font-display text-xl leading-tight font-medium max-[899px]:text-base">{l(p?.name ?? info.name)}</h2>
        <button type="button" className="icon-btn -mt-1 -mr-1.5" aria-label={t('close')} onClick={close}><X size={16} /></button>
      </div>
      {p && <p className="mt-0.5 text-xs text-mist">{l(KIND[p.kind])}</p>}
      {text && <p className="mt-2 text-[0.8438rem] leading-relaxed text-snow/85 max-[899px]:text-xs short:hidden">{l(text)}</p>}
      <dl className="mt-2 text-[0.8125rem] short:hidden">
        {rows.map(([a, b]) => <div key={a[0]} className="flex justify-between gap-4 py-0.5"><dt className="max-w-[52%] shrink-0 text-mist">{l(a)}</dt><dd className="tnum text-right">{b}</dd></div>)}
      </dl>
      {p?.loose && <p className="mt-1 text-xs leading-relaxed text-[#fcd9a0] short:hidden">{l(T.loose)}</p>}
      {p && Math.hypot(...p.pos) > 3e7 && <p className="mt-1 text-xs leading-relaxed text-mist max-[899px]:hidden">{l(T.comoving)}</p>}
      <p className="mt-2 flex items-center gap-2 border-t border-white/10 pt-2 text-xs text-mist short:hidden"><span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />{l(made)}</p>
    </motion.aside>
  )
}

/** Sustituye al minimapa fuera del sistema solar: los niveles vecinos y la distancia. */
export function ScaleSteps() {
  const { t, l, lang } = useT()
  const level = useApp((s) => s.level), pc = useApp((s) => s.camPc), deep = useApp((s) => s.deep)
  const i = LEVELS.indexOf(level), up = LEVELS[i + 1], down = LEVELS[i - 1]
  const step = (to: Level | undefined, name: L, Icon: typeof ChevronUp) => (
    <button type="button" disabled={!to} onClick={() => to && visitLevel(to)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8 disabled:opacity-35">
      <Icon size={16} className="shrink-0 text-cyan" /><span className="min-w-0"><span className="block text-xs text-mist">{l(name)}</span><span className="block truncate text-[0.8125rem]">{to ? l(LEVEL_INFO[to].name) : '—'}</span></span>
    </button>
  )
  return (
    <section className="glass pointer-events-auto w-60 rounded-2xl p-2" aria-label={l(T.title)}>
      {step(up, T.bigger, ChevronUp)}
      <div className="mx-2 my-1 border-y border-white/10 py-1.5"><span className="text-xs text-mist">{l(T.here)}</span><span className="block text-[0.8125rem] font-medium">{l(LEVEL_INFO[level].name)}</span><span className="tnum block text-xs text-mist">{t('camDist')}{deep ? '' : ` ${t('camSun')}`}: {farDistance(pc, lang)}</span></div>
      {step(down, T.smaller, ChevronDown)}
      <div className="flex justify-end"><IconButton side="top" icon={Home} label={t('overview')} onClick={goOverview} /><IconButton side="top" icon={RotateCcw} label={t('resetCam')} onClick={() => rig.resetView()} /></div>
    </section>
  )
}

/** Nombres de estrellas, galaxias y cúmulos; los coloca `Labels`. */
export function CosmosMarks() {
  const { l } = useT()
  const beyond = useApp((s) => isBeyond(s.level))
  if (!beyond) return null
  return <>{DEEP_LABELS.map((p, i) => <button key={p.id} type="button" tabIndex={-1} data-i={i} className={`label minor cosmos-mark ${p.id === 'laniakea' || p.id === 'cmb' ? '' : 'dot'}`} onWheel={(e) => rig.zoom(Math.exp(Math.max(-140, Math.min(140, e.deltaY)) * 0.0021))} onClick={() => { if (deepPlace(p.id)) visitDeep(p.id); else if (p.id === 'us') visitLevel('galaxy'); else if (p.id === 'sun') goOverview() }}><i style={{ color: p.id === 'sun' || p.id === 'us' ? '#ffcf7a' : '#9fd3ff' }} /><span className="tag">{l(p.name)}</span></button>)}</>
}
