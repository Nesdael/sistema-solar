import { Navigation, RotateCw, Square } from 'lucide-react'
import { useEffect, useState } from 'react'
import { sfx } from '@/audio/audio'
import { deepPlace, type DeepPlace } from '@/data/cosmos'
import { GALAXIES, GALAXY_CLASS, galaxyOf, type GalaxyClass } from '@/data/galaxies'
import type { L } from '@/data/types'
import { enterGalaxy, visitDeep } from '@/engine/actions'
import { spin } from '@/engine/galaxy'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'
import { num } from './format'
import { farDistance } from './Scales'

const T = {
  title: ['Galaxias', 'Galaxies'], intro: ['Islas de miles de millones de estrellas. Puedes rodearlas y entrar en ellas.', 'Islands of billions of stars. You can fly around them and into them.'],
  enter: ['Entrar en ella', 'Fly into it'], home: ['Entrar hasta el Sol', 'Fly in to the Sun'], stop: ['Detener el vuelo', 'Stop the flight'],
  spin: ['Verla girar', 'Watch it spin'], still: ['Detener el giro', 'Stop the spin'],
  spinNote: ['10 millones de años por segundo. Las estrellas de dentro dan la vuelta antes; los brazos son una onda y no se enrollan.', '10 million years per second. Inner stars go around sooner; the arms are a wave and do not wind up.'],
  elapsed: ['Han pasado', 'Elapsed'], myr: ['millones de años', 'million years'],
  dist: ['Distancia', 'Distance'], size: ['Diámetro', 'Diameter'], stars: ['Estrellas', 'Stars'], type: ['Tipo', 'Type'], hole: ['Agujero negro central', 'Central black hole'], none: ['No se ha encontrado', 'None found'], suns: ['masas solares', 'solar masses'], speed: ['Giro de sus estrellas', 'Speed of its stars'],
  active: ['Galaxia activa: su agujero negro está tragando materia.', 'Active galaxy: its black hole is swallowing matter.'],
  made: ['¿Qué es real aquí?', 'What is real here?'],
  real: ['La posición, la distancia, el tamaño y el tipo; la inclinación es aproximada. El dibujo imita las fotos. Las estrellas, nebulosas y cúmulos que ves dentro están generados: no son objetos descubiertos.', 'The position, distance, size and type; the tilt is approximate. The drawing follows photographs. The stars, nebulae and clusters you see inside are generated: they are not discovered objects.'],
  realHome: ['La barra, los brazos y la posición del Sol siguen mediciones. Las estrellas lejanas están generadas; las cercanas al Sol son de catálogo.', 'The bar, the arms and the Sun’s position follow measurements. Distant stars are generated; those near the Sun come from catalogues.'],
  loose: ['Distancia poco segura.', 'Uncertain distance.'],
} as const satisfies Record<string, L>

/** Dibujo sencillo de cada tipo. */
function Shape({ cls, colours: [warm, blue] }: { cls: GalaxyClass; colours: readonly string[] }) {
  const arms = cls === 'spiral' || cls === 'barred' || cls === 'interacting', flat = cls === 'lenticular' || cls === 'starburst'
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none" stroke={blue} strokeWidth={1.7} strokeLinecap="round">
      {arms && <path d="M15 12c0 4-3 6.5-7 6.5M9 12c0-4 3-6.5 7-6.5M12 9c4 0 7.5 1 8.5 5M12 15c-4 0-7.5-1-8.5-5" opacity={0.8} />}
      {cls === 'ring' && <ellipse cx={12} cy={12} rx={9} ry={7} />}
      {cls === 'irregular' && <path d="M6 14c2-5 5-1 7-4s5 0 4 3-6 1-7 4" />}
      {flat ? <ellipse cx={12} cy={12} rx={9} ry={3} fill={warm} stroke="none" /> : <circle cx={12} cy={12} r={cls === 'elliptical' ? 7 : 2.8} fill={warm} stroke="none" opacity={0.9} />}
    </svg>
  )
}

/** Ficha de una de las doce galaxias. */
export function GalaxyCard({ place }: { place: DeepPlace }) {
  const { l, lang } = useT(), g = galaxyOf(place.id)!, home = g.id === 'milkyway', crossing = useApp((s) => s.crossing), spinning = useApp((s) => s.galaxySpin), pc = Math.hypot(...place.pos)
  const [myr, setMyr] = useState(0)
  useEffect(() => { spin.myr = 0; return () => { spin.myr = 0; useApp.setState({ galaxySpin: false }) } }, [place.id])
  useEffect(() => { if (!spinning) return; const id = setInterval(() => setMyr(Math.round(spin.myr)), 250); return () => clearInterval(id) }, [spinning])
  const mass = (m: number): string => `≈ ${m >= 1e9 ? `${num(m / 1e6, lang)} ${l(['millones de', 'million'])}` : m >= 1e6 ? `${num(m / 1e6, lang)} ${l([m < 2e6 ? 'millón de' : 'millones de', 'million'])}` : num(m, lang)} ${l(T.suns)}`
  const rows: [L, string][] = [
    ...(home ? [] : [[T.dist, `${g.loose ? '≈ ' : ''}${farDistance(pc, lang)}`] as [L, string]]), [T.size, `≈ ${num(g.span, lang)} ${l(['años luz', 'light-years'])}`], ...(g.stars ? [[T.stars, l(g.stars)] as [L, string]] : []), [T.type, g.type],
    ...(g.hole ? [[T.hole, mass(g.hole)] as [L, string]] : g.noHole ? [[T.hole, l(T.none)] as [L, string]] : []), ...(g.speed ? [[T.speed, `≈ ${num(g.speed, lang)} km/s`] as [L, string]] : []),
  ]
  return (
    <>
      <p className="mt-0.5 text-xs text-mist">{l(GALAXY_CLASS[g.cls])}</p>
      <p className="mt-2 text-[0.8438rem] leading-relaxed text-snow/85 max-[899px]:text-xs">{l(g.text)}</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <button type="button" className={`chip ${crossing ? '' : 'chip-primary'}`} onClick={() => { if (crossing) visitDeep(place.id); else enterGalaxy(place.id) }}>{crossing ? <Square size={14} /> : <Navigation size={14} />}{l(crossing ? T.stop : home ? T.home : T.enter)}</button>
        {!home && g.speed && <button type="button" aria-pressed={spinning} className="chip" onClick={() => { sfx('click'); useApp.setState({ galaxySpin: !spinning }) }}><RotateCw size={14} />{l(spinning ? T.still : T.spin)}</button>}
      </div>
      {spinning && <p className="mt-2 text-xs leading-relaxed text-mist"><span className="tnum block text-snow">{l(T.elapsed)}: {num(myr, lang)} {l(T.myr)}</span>{l(T.spinNote)}</p>}
      {g.active && <p className="mt-2 text-xs leading-relaxed text-[#c9b8ff]">{l(T.active)}</p>}
      <dl className="mt-3 border-t border-white/10 pt-2 text-[0.8125rem]">
        {rows.map(([a, b]) => <div key={a[0]} className="flex justify-between gap-4 py-0.5"><dt className="max-w-[48%] shrink-0 text-mist">{l(a)}</dt><dd className="tnum text-right">{b}</dd></div>)}
      </dl>
      {g.loose && <p className="mt-1 text-xs leading-relaxed text-[#fcd9a0]">{l(T.loose)}</p>}
      <h3 className="mt-3 text-[0.8125rem] font-medium">{l(T.made)}</h3>
      <p className="mt-0.5 text-xs leading-relaxed text-mist">{l(home ? T.realHome : T.real)}</p>
    </>
  )
}

/** Cajón con las doce galaxias. */
export function GalaxyPanel() {
  const { l, lang } = useT(), at = useApp((s) => s.deep)
  return (
    <>
      <h2 className="px-4 pt-4 pb-1 font-display text-base font-medium">{l(T.title)}</h2>
      <p className="px-4 pb-2.5 text-xs leading-relaxed text-mist">{l(T.intro)}</p>
      <ul className="overflow-y-auto px-2 pb-3">
        {GALAXIES.map((g) => (
          <li key={g.id}>
            <button type="button" aria-current={at === g.place || undefined} onClick={() => visitDeep(g.place)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8 aria-[current]:bg-electric/20">
              <Shape cls={g.cls} colours={g.colours} />
              <span className="min-w-0 flex-1"><span className="block truncate">{l(g.name)}</span><span className="block truncate text-xs text-mist">{l(GALAXY_CLASS[g.cls])}{g.id === 'milkyway' ? '' : ` · ${farDistance(Math.hypot(...deepPlace(g.place)!.pos), lang)}`}</span></span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
