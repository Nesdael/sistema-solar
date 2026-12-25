import { Navigation, Square } from 'lucide-react'
import { sfx } from '@/audio/audio'
import { deepPlace, type DeepPlace } from '@/data/cosmos'
import { DUST, HYDROGEN, NEBULA_CLASS, NEBULAE, nebulaOf, paletteOf, SECOND } from '@/data/nebulae'
import type { L } from '@/data/types'
import { crossNebula, visitDeep } from '@/engine/actions'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'
import { num } from './format'
import { farDistance } from './Scales'

const T = {
  title: ['Nebulosas', 'Nebulae'], intro: ['Nubes de gas y polvo entre las estrellas. Aquí tienen volumen: puedes entrar en ellas.', 'Clouds of gas and dust between the stars. Here they have volume: you can fly into them.'],
  look: ['Colores', 'Colours'], cinema: ['Cinematográfico', 'Cinematic'], science: ['Científico', 'Scientific'],
  cross: ['Atravesarla', 'Fly through it'], stop: ['Detener el vuelo', 'Stop the flight'],
  dist: ['Distancia', 'Distance'], size: ['Tamaño', 'Size'], age: ['Edad', 'Age'], source: ['La ilumina', 'Lit by'],
  photo: ['¿Se vería así?', 'Would it look like this?'],
  why: ['No. A simple vista sería una mancha gris muy tenue, incluso de cerca. Las fotos acumulan luz durante horas y a menudo asignan un color a cada elemento para distinguirlos.', 'No. To the naked eye it would be a very faint grey patch, even up close. Photographs gather light for hours and often assign a colour to each element to tell them apart.'],
  cinemaNote: ['Colores asignados, como en muchas fotos del Hubble.', 'Assigned colours, as in many Hubble pictures.'], scienceNote: ['Colores parecidos a los de la luz que emite cada elemento, con mucho más brillo del real.', 'Colours close to the light each element emits, much brighter than in reality.'],
  shape: ['La forma imita las fotos; la profundidad es una interpretación.', 'The shape follows photographs; the depth is an interpretation.'],
  loose: ['Distancia poco segura.', 'Uncertain distance.'],
} as const satisfies Record<string, L>

/** Elige entre colores de foto y colores naturales. */
function ColourMode() {
  const { l } = useT(), on = useApp((s) => s.nebulaScience)
  const item = (v: boolean, name: L) => <button type="button" aria-pressed={on === v} onClick={() => { sfx('click'); useApp.setState({ nebulaScience: v }) }} className={`min-h-8 flex-1 rounded-lg px-2 text-xs transition-colors ${on === v ? 'bg-electric/30 text-snow' : 'text-mist hover:bg-white/8'}`}>{l(name)}</button>
  return <div role="group" aria-label={l(T.look)} className="flex gap-1 rounded-xl bg-void/40 p-1">{item(false, T.cinema)}{item(true, T.science)}</div>
}

/** Ficha de una nebulosa. */
export function NebulaCard({ place }: { place: DeepPlace }) {
  const { l, lang } = useT(), n = nebulaOf(place.id)!, science = useApp((s) => s.nebulaScience), crossing = useApp((s) => s.crossing), colours = paletteOf(n, science)
  const rows: [L, string][] = [[T.dist, `${n.loose ? '≈ ' : ''}${farDistance(n.pc, lang)}`], [T.size, `≈ ${num(n.span, lang)} ${n.span === 1 ? l(['año luz', 'light-year']) : l(['años luz', 'light-years'])}`], ...(n.age ? [[T.age, l(n.age)] as [L, string]] : []), [T.source, l(n.source)]]
  return (
    <>
      <p className="mt-0.5 text-xs text-mist">{l(NEBULA_CLASS[n.cls])}</p>
      <p className="mt-2 text-[0.8438rem] leading-relaxed text-snow/85 max-[899px]:text-xs">{l(n.text)}</p>
      <button type="button" className={`chip mt-2.5 ${crossing ? '' : 'chip-primary'}`} onClick={() => { if (crossing) visitDeep(place.id); else crossNebula(place.id) }}>{crossing ? <Square size={14} /> : <Navigation size={14} />}{l(crossing ? T.stop : T.cross)}</button>
      <div className="mt-3"><ColourMode /></div>
      <ul className="mt-2 space-y-1 text-xs">
        {[HYDROGEN, SECOND[n.second], ...(n.dust > 0 ? [DUST] : [])].map((name, i) => <li key={i} className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colours[i] }} />{l(name)}</li>)}
      </ul>
      <p className="mt-1.5 text-xs leading-relaxed text-mist">{l(science ? T.scienceNote : T.cinemaNote)}</p>
      <dl className="mt-3 border-t border-white/10 pt-2 text-[0.8125rem]">
        {rows.map(([a, b]) => <div key={a[0]} className="flex justify-between gap-4 py-0.5"><dt className="shrink-0 text-mist">{l(a)}</dt><dd className="tnum text-right">{b}</dd></div>)}
      </dl>
      {n.loose && <p className="mt-1 text-xs leading-relaxed text-[#fcd9a0]">{l(T.loose)}</p>}
      <h3 className="mt-3 text-[0.8125rem] font-medium">{l(T.photo)}</h3>
      <p className="mt-0.5 text-xs leading-relaxed text-mist">{l(T.why)} {l(T.shape)}</p>
    </>
  )
}

/** Cajón con las quince nebulosas. */
export function NebulaPanel() {
  const { l, lang } = useT(), at = useApp((s) => s.deep), science = useApp((s) => s.nebulaScience)
  return (
    <>
      <h2 className="px-4 pt-4 pb-1 font-display text-base font-medium">{l(T.title)}</h2>
      <p className="px-4 pb-2.5 text-xs leading-relaxed text-mist">{l(T.intro)}</p>
      <div className="px-4 pb-2"><ColourMode /></div>
      <ul className="overflow-y-auto px-2 pb-3">
        {[...NEBULAE].sort((a, b) => a.pc - b.pc).map((n) => {
          const id = `neb-${n.id}`, [a, b] = paletteOf(n, science)
          return (
            <li key={id}>
              <button type="button" aria-current={at === id || undefined} onClick={() => visitDeep(id)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8 aria-[current]:bg-electric/20">
                <span aria-hidden className="h-5 w-5 shrink-0 rounded-full" style={{ background: `radial-gradient(circle at 45% 45%, ${b}, ${a} 55%, transparent 72%)` }} />
                <span className="min-w-0 flex-1"><span className="block truncate">{l(deepPlace(id)!.name)}</span><span className="block truncate text-xs text-mist">{l(NEBULA_CLASS[n.cls])} · {farDistance(n.pc, lang)}</span></span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
