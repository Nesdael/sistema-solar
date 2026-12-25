import { Eye, Pause, Play, RotateCcw, Snail } from 'lucide-react'
import { useEffect, useReducer } from 'react'
import type { DeepPlace } from '@/data/cosmos'
import { EVENT_GROUP, eventOf, EVENTS, type CosmicEvent, type EventGroup } from '@/data/events'
import type { L } from '@/data/types'
import { eventView, visitDeep } from '@/engine/actions'
import { phaseAt, seek, stage, togglePlay } from '@/engine/stage'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'
import { farDistance } from './Scales'

const T = {
  title: ['Eventos cósmicos', 'Cosmic events'], intro: ['Simulaciones de los fenómenos más extremos, situadas donde se observaron.', 'Simulations of the most extreme phenomena, placed where they were observed.'],
  play: ['Reproducir', 'Play'], pause: ['Pausar', 'Pause'], again: ['Repetir', 'Repeat'], slow: ['Cámara lenta', 'Slow motion'], moment: ['Momento', 'Moment'], phases: ['Fases', 'Phases'], really: ['En la realidad', 'In reality'],
  from: ['Perspectivas', 'Perspectives'], real: ['Duración real', 'Real duration'], dist: ['Distancia del observado', 'Distance of the observed one'], seen: ['Observado de verdad', 'Actually observed'], note: ['¿Qué es real en el dibujo?', 'What is real in the drawing?'],
} as const satisfies Record<string, L>
const Row = ({ a, b }: { a: string; b: string }) => <div className="flex justify-between gap-4 py-0.5"><dt className="min-w-0 text-mist">{a}</dt><dd className="tnum max-w-[62%] shrink-0 text-right">{b}</dd></div>

/** Línea temporal con sus fases y los mandos. */
function Player({ e }: { e: CosmicEvent }) {
  const { l } = useT(), [, tick] = useReducer((x: number) => x + 1, 0)
  useEffect(() => { const id = setInterval(tick, 100); return () => clearInterval(id) }, [])
  const i = phaseAt(e, stage.at), p = e.phases[i]!, over = stage.at >= 1
  return (
    <section aria-label={l(T.phases)} className="mt-3 rounded-xl border border-cyan/25 bg-void/40 p-3 text-[0.8125rem]">
      <div className="relative">
        <input type="range" min={0} max={1} step={0.001} value={stage.at} aria-label={l(T.moment)} aria-valuetext={l(p.name)} onChange={(x) => { seek(+x.target.value, false); tick() }} className="block w-full" />
        <div aria-hidden className="pointer-events-none relative mx-[7px] h-1.5">{e.phases.map((x) => <i key={x.at} className="absolute top-0 h-1.5 w-px bg-white/40" style={{ left: `${x.at * 100}%` }} />)}</div>
      </div>
      <div className="mt-1 flex items-center gap-1">
        <button type="button" className="icon-btn" aria-label={l(stage.playing ? T.pause : over ? T.again : T.play)} onClick={() => { togglePlay(); tick() }}>{stage.playing ? <Pause size={16} /> : over ? <RotateCcw size={16} /> : <Play size={16} />}</button>
        <button type="button" className="icon-btn" aria-label={l(T.again)} title={l(T.again)} onClick={() => { seek(0, true); stage.playing = true; tick() }}><RotateCcw size={16} /></button>
        <button type="button" className="icon-btn" aria-label={l(T.slow)} title={l(T.slow)} aria-pressed={stage.slow < 1} onClick={() => { stage.slow = stage.slow < 1 ? 1 : 0.25; tick() }}><Snail size={16} /></button>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1">{e.phases.map((x, k) => <button key={x.at} type="button" aria-current={k === i ? 'step' : undefined} onClick={() => { seek(x.at, true); stage.playing = true; tick() }} className="rounded-md px-1.5 py-0.5 text-xs text-mist transition-colors hover:text-snow aria-[current]:bg-electric/30 aria-[current]:text-snow">{k + 1}. {l(x.name)}</button>)}</div>
      <p className="mt-2 text-xs text-cyan">{l(T.really)}: {l(p.when)}</p>
      <p className="mt-0.5 text-xs leading-relaxed text-snow/85" aria-live="polite">{l(p.text)}</p>
    </section>
  )
}

export function EventCard({ place }: { place: DeepPlace }) {
  const { l, lang } = useT(), e = eventOf(place.id)!
  return (
    <>
      <p className="mt-0.5 text-xs text-mist">{l(EVENT_GROUP[e.group])}</p>
      <p className="mt-2 text-[0.8438rem] leading-relaxed text-snow/85 max-[899px]:text-xs">{l(e.text)}</p>
      <Player key={e.id} e={e} />
      <h3 className="mt-3 text-[0.8125rem] font-medium">{l(T.from)}</h3>
      <div className="mt-1 flex flex-wrap gap-1.5">{e.views.map((x, i) => <button key={x.name[1]} type="button" className="chip" onClick={() => eventView(i)}><Eye size={14} />{l(x.name)}</button>)}</div>
      <dl className="mt-3 border-t border-white/10 pt-2 text-[0.8125rem]">
        <Row a={l(T.real)} b={l(e.real)} />{e.data.map(([a, b]) => <Row key={a[0]} a={l(a)} b={l(b)} />)}
        <Row a={l(T.dist)} b={e.here ? l(e.here) : `${e.loose ? '≈ ' : ''}${farDistance(Math.hypot(...place.pos), lang)}`} />
      </dl>
      <h3 className="mt-3 text-[0.8125rem] font-medium">{l(T.seen)}</h3>
      <p className="mt-0.5 text-xs leading-relaxed text-snow/85">{l(e.seen)}</p>
      <h3 className="mt-3 text-[0.8125rem] font-medium">{l(T.note)}</h3>
      <p className="mt-0.5 text-xs leading-relaxed text-mist">{l(e.note)}</p>
      {e.more && <button type="button" className="chip mt-2" onClick={() => visitDeep(e.more!.place)}>{l(e.more.name)}</button>}
    </>
  )
}

/** Cajón «Eventos cósmicos». */
export function EventPanel() {
  const { l } = useT(), at = useApp((s) => s.deep)
  const row = (id: string, name: L) => <li key={id}><button type="button" aria-current={at === id || undefined} onClick={() => visitDeep(id)} className="block w-full rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8 aria-[current]:bg-electric/20">{l(name)}</button></li>
  return (
    <>
      <h2 className="px-4 pt-4 pb-1 font-display text-base font-medium">{l(T.title)}</h2>
      <p className="px-4 pb-2 text-xs leading-relaxed text-mist">{l(T.intro)}</p>
      <div className="overflow-y-auto px-2 pb-4">
        {(Object.keys(EVENT_GROUP) as EventGroup[]).map((g) => (
          <section key={g} className="mb-2">
            <h3 className="px-2 pt-1 pb-0.5 text-xs text-cyan">{l(EVENT_GROUP[g])}</h3>
            <ul>{EVENTS.filter((e) => e.group === g).map((e) => row(`ev-${e.id}`, e.name))}{g === 'merger' && row('bh-gw150914', ['Fusión de agujeros negros', 'Black hole merger'])}</ul>
          </section>
        ))}
      </div>
    </>
  )
}
