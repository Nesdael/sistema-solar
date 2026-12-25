import { Navigation, Square } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Level } from '@/astronomy/cosmos'
import { DEEP_PLACES, LEVEL_INFO, type DeepPlace } from '@/data/cosmos'
import { STAR_CLUSTERS, starClusterOf } from '@/data/starClusters'
import type { L } from '@/data/types'
import { crossCluster, visitDeep, visitLevel } from '@/engine/actions'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'
import { farDistance } from './Scales'

const T = {
  title: ['Grandes estructuras', 'Large structures'], intro: ['De los cúmulos de estrellas a la red cósmica.', 'From star clusters to the cosmic web.'],
  open: ['Cúmulo abierto', 'Open cluster'], globular: ['Cúmulo globular', 'Globular cluster'], opens: ['Cúmulos abiertos', 'Open clusters'], globulars: ['Cúmulos globulares', 'Globular clusters'], groups: ['Grupos y cúmulos de galaxias', 'Galaxy groups and clusters'], vast: ['Lo más grande', 'The largest'],
  cross: ['Atravesarlo', 'Fly through it'], stop: ['Detener el vuelo', 'Stop the flight'],
  dist: ['Distancia', 'Distance'], stars: ['Estrellas', 'Stars'], age: ['Edad', 'Age'],
  what: ['¿En qué se diferencian?', 'What is the difference?'],
  diff: ['Los abiertos son jóvenes, están en el disco y se van deshaciendo. Los globulares son casi tan viejos como la galaxia, viven sobre todo en su halo y se mantienen unidos.', 'Open clusters are young, live in the disc and slowly fall apart. Globulars are almost as old as the galaxy, live mostly in its halo and stay bound.'],
  made: ['La posición y la distancia son reales. Las estrellas que ves están generadas con la forma y los colores típicos de estos cúmulos; el tamaño es aproximado.', 'The position and distance are real. The stars you see are generated with the typical shape and colours of these clusters; the size is approximate.'],
  loose: ['La distancia cambia algo según la fuente.', 'The distance varies a little between sources.'],
} as const satisfies Record<string, L>

/** Ficha de un cúmulo de estrellas. */
export function ClusterCard({ place }: { place: DeepPlace }) {
  const { l, lang } = useT(), c = starClusterOf(place.id)!, crossing = useApp((s) => s.crossing)
  const rows: [L, string][] = [[T.dist, `${c.loose ? '≈ ' : ''}${farDistance(c.pc, lang)}`], [T.stars, l(c.stars)], [T.age, l(c.age)]]
  return (
    <>
      <p className="mt-0.5 text-xs text-mist">{l(c.globular ? T.globular : T.open)}</p>
      <p className="mt-2 text-[0.8438rem] leading-relaxed text-snow/85 max-[899px]:text-xs">{l(c.text)}</p>
      <button type="button" className={`chip mt-2.5 ${crossing ? '' : 'chip-primary'}`} onClick={() => { if (crossing) visitDeep(place.id); else crossCluster(place.id) }}>{crossing ? <Square size={14} /> : <Navigation size={14} />}{l(crossing ? T.stop : T.cross)}</button>
      <dl className="mt-3 border-t border-white/10 pt-2 text-[0.8125rem]">
        {rows.map(([a, b]) => <div key={a[0]} className="flex justify-between gap-4 py-0.5"><dt className="shrink-0 text-mist">{l(a)}</dt><dd className="tnum text-right">{b}</dd></div>)}
      </dl>
      {c.loose && <p className="mt-1 text-xs leading-relaxed text-[#fcd9a0]">{l(T.loose)}</p>}
      <h3 className="mt-3 text-[0.8125rem] font-medium">{l(T.what)}</h3>
      <p className="mt-0.5 text-xs leading-relaxed text-mist">{l(T.diff)}</p>
      <p className="mt-2 text-xs leading-relaxed text-mist">{l(T.made)}</p>
    </>
  )
}

const Group = ({ name, children }: { name: string; children: ReactNode }) => <section className="mb-2"><h3 className="px-2 pt-1.5 pb-0.5 text-xs text-cyan">{name}</h3><ul>{children}</ul></section>
const Row = ({ on, name, note, go }: { on: boolean; name: string; note: string; go: () => void }) => <li><button type="button" aria-current={on || undefined} onClick={go} className="block w-full rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8 aria-[current]:bg-electric/20"><span className="block truncate">{name}</span><span className="block truncate text-xs text-mist">{note}</span></button></li>

/** Cajón con todo lo que es mayor que un sistema de estrellas y no es una galaxia. */
export function StructurePanel() {
  const { l, lang } = useT(), at = useApp((s) => s.deep), level = useApp((s) => s.level), get = (id: string): DeepPlace => DEEP_PLACES.find((p) => p.id === id)!
  const place = (p: DeepPlace) => <Row key={p.id} on={at === p.id} name={l(p.name)} note={farDistance(Math.hypot(...p.pos), lang)} go={() => visitDeep(p.id)} />
  const step = (id: Level) => <Row key={id} on={!at && level === id} name={l(LEVEL_INFO[id].name)} note={l(LEVEL_INFO[id].size)} go={() => visitLevel(id)} />
  const stars = (globular: boolean) => STAR_CLUSTERS.filter((c) => c.globular === globular).sort((a, b) => a.pc - b.pc).map((c) => place(get(`sc-${c.id}`)))
  return (
    <>
      <h2 className="px-4 pt-4 pb-1 font-display text-base font-medium">{l(T.title)}</h2>
      <p className="px-4 pb-2 text-xs leading-relaxed text-mist">{l(T.intro)}</p>
      <div className="overflow-y-auto px-2 pb-3">
        <Group name={l(T.opens)}>{stars(false)}</Group>
        <Group name={l(T.globulars)}>{stars(true)}</Group>
        <Group name={l(T.groups)}>{step('local')}{DEEP_PLACES.filter((p) => p.kind === 'cluster' && p.id !== 'great-attractor').map(place)}</Group>
        <Group name={l(T.vast)}>{step('virgo')}{place(get('great-attractor'))}{step('laniakea')}{place(get('void-bootes'))}{step('web')}{step('universe')}</Group>
      </div>
    </>
  )
}

