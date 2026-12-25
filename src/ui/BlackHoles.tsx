import { ArrowDownToLine, Orbit, Pause, Play, RotateCcw, Snail, Waves, X, ZoomIn, ZoomOut, Satellite } from 'lucide-react'
import { useEffect, useMemo, useReducer, useState } from 'react'
import { clockRate, ISCO, mergerAt, orbitSeconds, rsKm, SIZES, tideG } from '@/astronomy/blackHole'
import { BLACK_HOLES, HOLE_CLASS, HOLE_PARTS, holeOf, PART_INFO, type BlackHole, type HoleClass, type HolePart } from '@/data/blackHoles'
import type { DeepPlace } from '@/data/cosmos'
import type { L } from '@/data/types'
import { holeView, playHole, visitDeep } from '@/engine/actions'
import { hole, mergeTime, readFall, readMerge, stopShow, type HoleShow } from '@/engine/hole'
import { useT } from '@/i18n'
import { useApp, type Lang } from '@/store/useApp'
import { num } from './format'
import { farDistance } from './Scales'
import { span } from './Trips'

const T = {
  title: ['Agujeros negros', 'Black holes'], intro: ['Ocho, de unos pocos soles a miles de millones. La luz se calcula rayo a rayo.', 'Eight, from a few suns to billions. Light is computed ray by ray.'],
  orbit: ['Orbitar', 'Orbit'], near: ['Acercarse', 'Move closer'], safe: ['Distancia segura', 'Safe distance'], fall: ['Caer en él', 'Fall in'], probe: ['Ver caer una sonda', 'Watch a probe fall'], merge: ['Ver la fusión', 'Watch the merger'],
  mass: ['Masa', 'Mass'], size: ['Diámetro del horizonte', 'Horizon diameter'], dist: ['Distancia', 'Distance'], you: ['Estás a', 'You are at'], radii: ['radios del horizonte', 'horizon radii'], clock: ['Una hora aquí son, lejos,', 'One hour here is, far away,'], lap: ['El gas más cercano da una vuelta en', 'The closest gas orbits in'],
  parts: ['Qué estás viendo', 'What you are seeing'], partsNote: ['Quita y pon cada efecto para ver qué hace.', 'Turn each effect on and off to see what it does.'], big: ['¿Cómo de grande es?', 'How big is it?'], bigNote: ['Tamaños reales de los horizontes, junto a otros conocidos. Mueve la escala.', 'Real sizes of the horizons, next to familiar ones. Move the scale.'], scale: ['Ancho de la vista', 'Width of the view'],
  real: ['¿Qué es real?', 'What is real?'], realText: ['La curvatura de la luz es la de un agujero que no gira; los de verdad giran, y su disco se acerca más. El gas, sus colores y los chorros son una recreación. El cielo de fondo es el que se ve desde la Tierra.', 'The bending of light is that of a non-rotating hole; real ones rotate and their discs reach closer in. The gas, its colours and the jets are a recreation. The background sky is the one seen from Earth.'], realTwo: ['La luz entre dos agujeros se calcula de forma aproximada, sumando el efecto de cada uno.', 'Light between two holes is computed approximately, by adding the effect of each one.'],
  height: ['Altura', 'Height'], own: ['Reloj que cae', 'Falling clock'], far: ['Reloj lejano', 'Distant clock'], speed: ['Velocidad', 'Speed'], light: ['de la luz', 'of light speed'], shift: ['Su luz llega', 'Its light arrives'], redder: ['veces más roja', 'times redder'], tide: ['Tirón entre pies y cabeza', 'Pull between feet and head'],
  play: ['Reproducir', 'Play'], pause: ['Pausar', 'Pause'], again: ['Repetir', 'Repeat'], slow: ['Cámara lenta', 'Slow motion'], end: ['Terminar', 'Finish'], moment: ['Momento', 'Moment'],
  crossed: ['Has cruzado el horizonte. Para ti no hay ninguna pared, pero nada puede volver. Lo que hay dentro no se conoce: aquí termina lo que se puede calcular con seguridad.', 'You have crossed the horizon. There is no wall for you, but nothing can return. What lies inside is unknown: this is where reliable calculations end.'],
  falling: ['La sombra crece y tu propio movimiento encoge lo que tienes delante. Tu reloj sigue marcando segundos normales.', 'The shadow grows and your own motion shrinks what lies ahead. Your clock keeps ticking normal seconds.'],
  probing: ['Desde lejos nunca se la ve cruzar. Parece frenarse junto al horizonte, cada vez más roja y tenue, hasta que se apaga.', 'From afar you never see it cross. It seems to slow down at the horizon, ever redder and fainter, until it fades away.'],
  freq: ['Frecuencia que llegó', 'Frequency received'], sep: ['Separación', 'Separation'], time: ['Tiempo', 'Time'], wave: ['Onda gravitacional', 'Gravitational wave'], merged: ['Ya es uno solo, de unos 62 soles. Los 3 que faltan se han ido en forma de ondas.', 'It is now a single one of about 62 suns. The missing 3 left as waves.'], merging: ['Giran cada vez más deprisa porque las ondas gravitacionales se llevan su energía.', 'They orbit ever faster because gravitational waves carry their energy away.'], slowed: ['En realidad duró unas dos décimas de segundo.', 'In reality it lasted about two tenths of a second.'],
} as const satisfies Record<string, L>

const kms = (v: number, lang: Lang): string => (v < 1e6 ? `${num(+v.toPrecision(3), lang)} km` : v < 1.5e9 ? `${num(+(v / 1e6).toPrecision(3), lang)} ${lang === 'es' ? 'millones de km' : 'million km'}` : farDistance(v / 3.0856775814913673e13, lang))
/** Segundos con decimales; para lo muy breve, milésimas o millonésimas. */
const brief = (s: number, lang: Lang): string => (s < 1e-3 ? `${num(+(s * 1e6).toPrecision(3), lang)} µs` : s < 1 ? `${num(+(s * 1e3).toPrecision(3), lang)} ms` : span(s, lang))
/** Vuelve a dibujar unas veces por segundo mientras algo cambia en la escena. */
function useTicks(ms: number): void {
  const [, tick] = useReducer((x: number) => x + 1, 0)
  useEffect(() => { const id = setInterval(tick, ms); return () => clearInterval(id) }, [ms])
}
const Row = ({ a, b }: { a: string; b: string }) => <div className="flex justify-between gap-4 py-0.5"><dt className="min-w-0 text-mist">{a}</dt><dd className="tnum max-w-[62%] shrink-0 text-right">{b}</dd></div>

function Wave({ h }: { h: BlackHole }) {
  const { l } = useT()
  const path = useMemo(() => Array.from({ length: 420 }, (_, i) => { const m = mergerAt(mergeTime(h, i / 419), h.merger!); return `${i ? 'L' : 'M'}${(i / 419) * 200} ${(22 - m.strain * 17).toFixed(1)}` }).join(''), [h])
  return <svg viewBox="0 0 200 44" role="img" aria-label={l(T.wave)} className="mt-2 block w-full rounded-lg bg-void/60"><path d={path} fill="none" stroke="#22d3ee" strokeWidth={0.7} /><line x1={hole.at * 200} x2={hole.at * 200} y1={2} y2={42} stroke="#f8fafc" strokeWidth={0.6} /></svg>
}

/** Mandos y lecturas de la caída, la sonda o la fusión. */
function Show({ h, show }: { h: BlackHole; show: HoleShow }) {
  const { l, lang } = useT(), again = hole.at >= 1, pct = (v: number): string => `${num(+(v * 100).toPrecision(3), lang)} %`
  useTicks(90)
  const rows: [L, string][] = []
  let text: L
  if (show === 'merge') {
    const m = readMerge(h, hole.at), M = h.merger!.m1 + h.merger!.m2
    rows.push([T.time, `${m.t < 0 ? '−' : '+'}${num(Math.abs(Math.round(m.t * 1000)), lang)} ms`], [T.freq, `${num(Math.round(m.hz), lang)} Hz`], [T.sep, m.merged ? '0' : kms(m.sep * rsKm(M), lang)])
    text = m.merged ? T.merged : T.merging
  } else {
    const x = readFall(h, show, hole.at)
    rows.push([T.height, `${num(+(x.r - 1).toPrecision(2), lang)} ${l(T.radii)}`], [T.own, brief(x.own, lang)], [T.far, brief(x.far, lang)])
    if (show === 'fall') rows.push([T.speed, `${pct(x.speed)} ${l(T.light)}`], [T.tide, tideG(x.r, h.mass) < 0.001 ? l(['imperceptible', 'imperceptible']) : `${num(+tideG(x.r, h.mass).toPrecision(2), lang)} g`])
    else rows.push([T.shift, `${num(+(1 / Math.max(1e-6, x.shift)).toPrecision(3), lang)} ${l(T.redder)}`])
    text = show === 'fall' ? (hole.at > 0.94 ? T.crossed : T.falling) : T.probing
  }
  return (
    <section aria-label={l(show === 'fall' ? T.fall : show === 'probe' ? T.probe : T.merge)} className="mt-3 rounded-xl border border-cyan/25 bg-void/40 p-3 text-[0.8125rem]">
      {show === 'merge' && <Wave h={h} />}
      <input type="range" min={0} max={1} step={0.001} value={hole.at} aria-label={l(T.moment)} onChange={(e) => { hole.at = +e.target.value; hole.playing = false }} className="mt-1 block w-full" />
      <div className="mt-1.5 flex items-center gap-1">
        <button type="button" className="icon-btn" aria-label={l(hole.playing ? T.pause : again ? T.again : T.play)} onClick={() => { if (again) hole.at = 0; hole.playing = !hole.playing || again }}>{hole.playing ? <Pause size={16} /> : again ? <RotateCcw size={16} /> : <Play size={16} />}</button>
        <button type="button" className="icon-btn" aria-label={l(T.slow)} title={l(T.slow)} aria-pressed={hole.slow < 1} onClick={() => { hole.slow = hole.slow < 1 ? 1 : 0.3 }}><Snail size={16} /></button>
        <button type="button" className="chip ml-auto h-8 px-2.5" onClick={() => { stopShow(); useApp.setState({ holeShow: null }) }}><X size={14} />{l(T.end)}</button>
      </div>
      <dl className="mt-1.5">{rows.map(([a, b]) => <Row key={a[0]} a={l(a)} b={b} />)}</dl>
      <p className="mt-1.5 text-xs leading-relaxed text-mist" aria-live="polite">{l(text)}{show === 'merge' ? ` ${l(T.slowed)}` : ''}</p>
    </section>
  )
}

/** Dónde se está y cómo corre el tiempo. */
function Here() {
  const { l, lang } = useT()
  useTicks(250)
  const r = hole.dist, k = clockRate(r)
  return <><Row a={l(T.you)} b={`${num(+r.toPrecision(3), lang)} ${l(T.radii)}`} /><Row a={l(T.clock)} b={k > 0 ? span(3600 / k, lang) : '∞'} /></>
}

export function HoleCard({ place }: { place: DeepPlace }) {
  const { l, lang } = useT(), h = holeOf(place.id)!, raw = useApp((s) => s.holeShow), show = raw && (raw === 'merge') === !!h.merger ? raw : null, view = useApp((s) => s.holeView), [open, setOpen] = useState<HolePart>('lens')
  const parts = HOLE_PARTS.filter((p) => (p === 'jets' ? h.jets : p === 'disc' || p === 'doppler' || p === 'shift' ? h.disc : true))
  return (
    <>
      <p className="mt-0.5 text-xs text-mist">{l(HOLE_CLASS[h.cls].name)}</p>
      <p className="mt-2 text-[0.8438rem] leading-relaxed text-snow/85 max-[899px]:text-xs">{l(h.text)}</p>
      {show ? <Show h={h} show={show} /> : (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {h.merger ? <button type="button" className="chip chip-primary" onClick={() => playHole('merge')}><Waves size={14} />{l(T.merge)}</button> : <><button type="button" className="chip chip-primary" onClick={() => playHole('fall')}><ArrowDownToLine size={14} />{l(T.fall)}</button><button type="button" className="chip" onClick={() => playHole('probe')}><Satellite size={14} />{l(T.probe)}</button></>}
          <button type="button" className="chip" onClick={() => holeView('orbit')}><Orbit size={14} />{l(T.orbit)}</button>
          {!h.merger && <button type="button" className="chip" onClick={() => holeView('near')}><ZoomIn size={14} />{l(T.near)}</button>}
          <button type="button" className="chip" onClick={() => holeView('safe')}><ZoomOut size={14} />{l(T.safe)}</button>
        </div>
      )}
      <dl className="mt-3 border-t border-white/10 pt-2 text-[0.8125rem]">
        <Row a={l(T.mass)} b={l(h.massNote)} /><Row a={l(T.size)} b={kms(2 * rsKm(h.mass), lang)} /><Row a={l(T.dist)} b={`${h.loose ? '≈ ' : ''}${farDistance(Math.hypot(...place.pos), lang)}`} />
        {h.disc && <Row a={l(T.lap)} b={brief(orbitSeconds(ISCO, h.mass), lang)} />}
        {!show && !h.merger && <Here />}
      </dl>
      {h.doubt && <p className="mt-1 text-xs leading-relaxed text-[#fcd9a0]">{l(h.doubt)}</p>}
      <h3 className="mt-3 text-[0.8125rem] font-medium">{l(T.parts)}</h3>
      <p className="text-xs text-mist">{l(T.partsNote)}</p>
      <ul className="mt-1 text-[0.8125rem]">
        {parts.map((p) => (
          <li key={p}>
            <div className="flex items-center gap-2 py-0.5"><input id={`hp-${p}`} type="checkbox" checked={view[p]} className="h-4 w-4 shrink-0 accent-cyan" onChange={(e) => { setOpen(p); useApp.setState({ holeView: { ...view, [p]: e.target.checked } }) }} /><label htmlFor={`hp-${p}`} className="min-w-0 flex-1">{l(PART_INFO[p].name)}</label><button type="button" className="px-1 text-xs text-cyan" aria-expanded={open === p} aria-label={`${l(['Explicar', 'Explain'])}: ${l(PART_INFO[p].name)}`} onClick={() => setOpen(p)}>?</button></div>
            {open === p && <p className="mb-1 pl-6 text-xs leading-relaxed text-mist">{l(PART_INFO[p].text)}</p>}
          </li>
        ))}
      </ul>
      <h3 className="mt-3 text-[0.8125rem] font-medium">{l(T.real)}</h3>
      <p className="mt-0.5 text-xs leading-relaxed text-mist">{l(T.realText)}{h.cls === 'binary' ? ` ${l(T.realTwo)}` : ''}</p>
    </>
  )
}

const REF: readonly { name: L; km: number; ring?: boolean; color: string }[] = [
  { name: ['Tierra', 'Earth'], km: SIZES.earth, color: '#4f9be8' }, { name: ['Sol', 'Sun'], km: SIZES.sun, color: '#ffc861' },
  { name: ['Órbita de Mercurio', 'Mercury’s orbit'], km: SIZES.mercury, ring: true, color: '#94a3b8' }, { name: ['Órbita de Neptuno', 'Neptune’s orbit'], km: SIZES.neptune, ring: true, color: '#3b82f6' },
]
/** Todos los horizontes a la misma escala, que se puede ampliar. */
function SizeChart() {
  const { l, lang } = useT(), at = useApp((s) => s.deep), [z, setZ] = useState(8)
  const wide = 10 ** z, all = [...REF, ...BLACK_HOLES.filter((h) => !h.merger).map((h) => ({ name: h.name, km: 2 * rsKm(h.mass), ring: false, color: holeOf(at) === h ? '#22d3ee' : '#f59e0b' }))]
  // De mayor a menor; lo que no cabe o no se aprecia, fuera.
  const seen = all.map((x) => ({ ...x, r: (x.km / wide) * 50 })).filter((x) => x.r > 0.5 && x.r < 75).sort((a, b) => b.r - a.r)
  return (
    <>
      <svg viewBox="-50 -34 100 68" role="img" aria-label={`${l(T.big)} ${seen.map((x) => l(x.name)).join(', ')}`} className="mt-2 block w-full rounded-xl bg-void/60">
        {seen.map((x) => <circle key={x.name[0]} cy={33 - x.r} r={x.r} fill={x.ring ? 'none' : x.color === '#ffc861' || x.color === '#4f9be8' ? x.color : '#000'} fillOpacity={x.ring ? 0 : 0.92} stroke={x.color} strokeWidth={0.6} strokeDasharray={x.ring ? '2 1.4' : undefined} />)}
      </svg>
      <ul className="mt-1.5 text-xs">{seen.map((x) => <li key={x.name[0]} className="flex items-center gap-2 py-0.5"><span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: x.color }} /><span className="flex-1">{l(x.name)}</span><span className="tnum text-mist">{kms(x.km, lang)}</span></li>)}</ul>
      <label className="mt-1.5 block text-xs text-mist"><span className="flex justify-between"><span>{l(T.scale)}</span><span className="tnum text-snow">{kms(wide, lang)}</span></span><input type="range" min={1.8} max={12.4} step={0.02} value={z} aria-valuetext={kms(wide, lang)} onChange={(e) => setZ(+e.target.value)} className="mt-1 block w-full" /></label>
    </>
  )
}

/** Cajón con los agujeros negros. */
export function HolePanel() {
  const { l } = useT(), at = useApp((s) => s.deep)
  return (
    <>
      <h2 className="px-4 pt-4 pb-1 font-display text-base font-medium">{l(T.title)}</h2>
      <p className="px-4 pb-2 text-xs leading-relaxed text-mist">{l(T.intro)}</p>
      <div className="overflow-y-auto px-2 pb-4">
        {(Object.keys(HOLE_CLASS) as HoleClass[]).map((c) => (
          <section key={c} className="mb-2">
            <h3 className="px-2 pt-1 text-xs text-cyan">{l(HOLE_CLASS[c].name)}</h3>
            <p className="px-2 pb-0.5 text-xs leading-relaxed text-mist">{l(HOLE_CLASS[c].note)}</p>
            <ul>{BLACK_HOLES.filter((h) => h.cls === c).map((h) => { const id = `bh-${h.id}`; return <li key={id}><button type="button" aria-current={at === id || undefined} onClick={() => visitDeep(id)} className="block w-full rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8 aria-[current]:bg-electric/20"><span className="block truncate">{l(h.name)}</span><span className="block truncate text-xs text-mist">{l(h.massNote)}</span></button></li> })}</ul>
          </section>
        ))}
        <div className="px-2"><h3 className="text-[0.8125rem] font-medium">{l(T.big)}</h3><p className="text-xs leading-relaxed text-mist">{l(T.bigNote)}</p><SizeChart /></div>
      </div>
    </>
  )
}
