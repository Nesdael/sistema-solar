import { Pause, Play } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AGE, ageAt, CMB_MPC, comoving, eventHorizon, growth, H0, HORIZON_MPC, hubble, lookback, scaleAt } from '@/astronomy/cosmos'
import type { L } from '@/data/types'
import { visitDeep, visitLevel } from '@/engine/actions'
import { rng } from '@/engine/cosmosGen'
import { webSlice } from '@/engine/webSlice'
import { useT } from '@/i18n'
import { num } from './format'

/** Megapársecs a miles de millones de años luz. */
const gly = (mpc: number): number => (mpc * 3.26156) / 1000
const TABS = ['expand', 'redshift', 'horizon', 'dark', 'web'] as const
type Tab = (typeof TABS)[number]
const NAME: Record<Tab, L> = { expand: ['Expansión', 'Expansion'], redshift: ['Corrimiento al rojo', 'Redshift'], horizon: ['Horizontes', 'Horizons'], dark: ['Materia oscura', 'Dark matter'], web: ['Evolución', 'Evolution'] }
const Gyr: L = ['miles de millones de años', 'billion years'], Gly: L = ['miles de millones de años luz', 'billion light-years']

/** Láminas sobre el universo entero, cada una con lo que se ha observado y lo que es un modelo. */
export function CosmologyPanel() {
  const { l } = useT(), [tab, setTab] = useState<Tab>('expand')
  return (
    <>
      <h2 className="px-4 pt-4 pb-2 font-display text-base font-medium">{l(['Cosmología', 'Cosmology'])}</h2>
      <div role="group" aria-label={l(['Láminas', 'Panels'])} className="flex flex-wrap gap-1.5 px-4 pb-3">{TABS.map((x) => <button key={x} type="button" className="chip h-8 px-2.5 text-xs" aria-pressed={tab === x} onClick={() => setTab(x)}>{l(NAME[x])}</button>)}</div>
      <div className="overflow-y-auto px-4 pb-4 text-[0.8125rem] leading-relaxed">{tab === 'expand' ? <Expansion /> : tab === 'redshift' ? <Redshift /> : tab === 'horizon' ? <Horizons /> : tab === 'dark' ? <Dark /> : <Evolution />}</div>
    </>
  )
}
function Basis({ seen, model }: { seen: L; model: L }) {
  const { l } = useT()
  return <dl className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5 text-xs text-mist"><div><dt className="inline font-medium text-cyan">{l(['Observado. ', 'Observed. '])}</dt><dd className="inline">{l(seen)}</dd></div><div><dt className="inline font-medium text-[#c9b8ff]">{l(['Modelo. ', 'Model. '])}</dt><dd className="inline">{l(model)}</dd></div></dl>
}
const Rows = ({ rows }: { rows: [string, string][] }) => <dl className="mt-2">{rows.map(([a, b]) => <div key={a} className="flex justify-between gap-3 py-0.5"><dt className="text-mist">{a}</dt><dd className="tnum text-right">{b}</dd></div>)}</dl>
const Slider = ({ label, text, value, min, max, step, set }: { label: string; text: string; value: number; min: number; max: number; step: number; set: (v: number) => void }) => <label className="mt-2 block text-xs text-mist"><span className="flex justify-between gap-2"><span>{label}</span><span className="tnum text-right text-snow">{text}</span></span><input type="range" className="mt-1 block w-full" min={min} max={max} step={step} value={value} aria-valuetext={text} onChange={(e) => set(+e.target.value)} /></label>
const Box = ({ children, label, box = '0 0 100 100' }: { children: ReactNode; label: string; box?: string }) => <svg viewBox={box} role="img" aria-label={label} className="block w-full rounded-xl bg-void/60">{children}</svg>

/** Hace avanzar un valor mientras está en marcha. */
function usePlay(value: number, set: (v: number) => void, max: number, rate: number): [boolean, (v: boolean) => void] {
  const [on, setOn] = useState(false), now = useRef(value)
  useEffect(() => { now.current = value }, [value])
  useEffect(() => {
    if (!on) return
    let id = 0, last = performance.now()
    const f = (t: number): void => {
      const next = Math.min(max, now.current + (Math.max(0, t - last) / 1000) * rate)
      last = t
      set(next)
      if (next >= max) setOn(false); else id = requestAnimationFrame(f)
    }
    id = requestAnimationFrame(f)
    return () => cancelAnimationFrame(id)
  }, [on, max, rate, set])
  return [on, setOn]
}
function PlayButton({ on, go }: { on: boolean; go: () => void }) {
  const { l } = useT()
  return <button type="button" className="chip mt-2" onClick={go}>{on ? <Pause size={14} /> : <Play size={14} />}{l(on ? ['Pausar', 'Pause'] : ['Ver crecer', 'Watch it grow'])}</button>
}

const DOTS = (() => { const r = rng(1929); return Array.from({ length: 90 }, () => [r() * 2 - 1, r() * 2 - 1, r()] as const) })()
const SPREAD = 44
function Expansion() {
  const { l, lang } = useT(), [age, setAge] = useState(AGE), [home, setHome] = useState(0), [on, setOn] = usePlay(age, setAge, 26, 3)
  const a = scaleAt(age), me = DOTS[home]!, today = Math.abs(age - AGE) < 0.06
  // El mismo trozo se repite para que no parezca que hay un borde.
  const reach = Math.ceil(52 / (2 * a * SPREAD)), tiles = Array.from({ length: (2 * reach + 1) ** 2 }, (_, i) => [((i % (2 * reach + 1)) - reach) * 2, (Math.floor(i / (2 * reach + 1)) - reach) * 2] as const)
  return (
    <>
      <Box label={l(['Galaxias que se separan a medida que el espacio crece', 'Galaxies drifting apart as space grows'])} box="-50 -40 100 80">
        {tiles.flatMap(([ox, oy]) => DOTS.map(([x, y, s], i) => {
          const dx = (x - me[0] + ox) * a * SPREAD, dy = (y - me[1] + oy) * a * SPREAD, d = Math.hypot(dx, dy)
          return Math.abs(dx) > 52 || Math.abs(dy) > 42 ? null : (
            <g key={`${ox},${oy},${i}`} onClick={() => setHome(i)} className="cursor-pointer">
              {d > 6 && <line x1={dx} y1={dy} x2={dx * 1.09} y2={dy * 1.09} stroke="#22d3ee" strokeOpacity={0.35} strokeWidth={0.4} />}
              <circle cx={dx} cy={dy} r={3} fill="transparent" />
              <ellipse cx={dx} cy={dy} rx={0.8 + s * 0.8} ry={0.45 + s * 0.4} transform={`rotate(${s * 180} ${dx} ${dy})`} fill={d < 1 ? '#ffd98a' : `color-mix(in srgb, #ff8a70 ${Math.round(Math.min(1, d / 58) * 100)}%, #a9ccff)`} />
            </g>
          )
        }))}
        <circle r={2.8} fill="none" stroke="#ffd98a" strokeWidth={0.35} />
      </Box>
      <Slider label={l(['Edad del universo', 'Age of the universe'])} text={`${num(+age.toFixed(1), lang)} ${l(Gyr)}${today ? l([' · hoy', ' · today']) : ''}`} value={age} min={4} max={26} step={0.1} set={setAge} />
      <div className="flex flex-wrap gap-1.5"><PlayButton on={on} go={() => { if (!on && age >= 26) setAge(4); setOn(!on) }} /><button type="button" className="chip mt-2" onClick={() => setHome((home + 41) % DOTS.length)}>{l(['Mirar desde otra galaxia', 'Look from another galaxy'])}</button></div>
      <Rows rows={[[l(['Distancias respecto a hoy', 'Distances compared with today']), `× ${num(+a.toFixed(2), lang)}`], [l(['Ritmo de expansión', 'Rate of expansion']), `${num(Math.round(hubble(1 / a - 1)), lang)} km/s ${l(['por Mpc', 'per Mpc'])}`]]} />
      <p className="mt-2">{l(['El espacio entre las galaxias crece; ellas no. Desde cualquiera se ve lo mismo: todas se alejan, y más deprisa las más lejanas. No hay un centro.', 'The space between galaxies grows; the galaxies do not. From any of them the view is the same: all the others recede, the farthest ones fastest. There is no centre.'])}</p>
      <Basis seen={['las galaxias se alejan más deprisa cuanto más lejos están, y desde hace unos miles de millones de años la expansión se acelera.', 'galaxies recede faster the farther they are, and for the last few billion years the expansion has been speeding up.']} model={['las edades y el futuro salen de los valores de Planck 2018 (67,4 km/s por Mpc hoy). Otras medidas dan cerca de 73, y aún no se sabe por qué. Las galaxias del dibujo son inventadas.', 'ages and the future come from the Planck 2018 values (67.4 km/s per Mpc today). Other measurements give about 73, and nobody knows why yet. The galaxies drawn are made up.']} />
    </>
  )
}

const LINES: readonly [number, string][] = [[121.6, 'Lyα'], [393.4, 'Ca'], [486.1, 'Hβ'], [500.7, 'O III'], [656.3, 'Hα']]
/** Color de una longitud de onda, en nanómetros; gris si no se ve. */
const hueOf = (nm: number): string => (nm < 380 || nm > 750 ? '#64748b' : `hsl(${nm < 490 ? 275 - ((nm - 380) / 110) * 85 : nm < 580 ? 190 - ((nm - 490) / 90) * 130 : Math.max(0, 60 - ((nm - 580) / 80) * 60)} 90% 62%)`)
const MARKS: readonly [L, number][] = [[['z = 1', 'z = 1'], 1], [['Cuásares lejanos', 'Distant quasars'], 6], [['Primeras galaxias vistas', 'Earliest galaxies seen'], 14], [['Fondo de microondas', 'Microwave background'], 1089]]
function Redshift() {
  const { l, lang } = useT(), [u, setU] = useState(Math.log1p(1)), z = Math.expm1(u), v = useMemo(() => ({ far: gly(comoving(z)), back: lookback(z), age: ageAt(z) }), [z])
  const x = (nm: number): number => 4 + (Math.log(nm / 100) / Math.log(200)) * 92, f = (n: number, d = 1): string => num(n < 1 ? +n.toPrecision(2) : +n.toFixed(d), lang), then = v.far / (1 + z)
  const three: [L, number, string][] = [[['Cuando salió la luz', 'When the light left'], then, '#8b5cf6'], [['Lo que recorrió la luz', 'What the light travelled'], v.back, '#22d3ee'], [['Ahora (comóvil)', 'Now (comoving)'], v.far, '#3b82f6']]
  return (
    <>
      <Box label={l(['Líneas del espectro desplazadas hacia el rojo', 'Spectral lines shifted towards the red'])} box="0 0 100 46">
        <defs><linearGradient id="seen">{[380, 430, 480, 520, 580, 620, 700, 750].map((nm) => <stop key={nm} offset={`${((nm - 380) / 370) * 100}%`} stopColor={hueOf(nm)} />)}</linearGradient></defs>
        <rect x={x(380)} y={3} width={x(750) - x(380)} height={34} fill="url(#seen)" opacity={0.16} />
        {LINES.map(([nm, name]) => {
          const to = nm * (1 + z), at = x(Math.min(to, 20000))
          return <g key={name}><line x1={x(nm)} x2={x(nm)} y1={5} y2={15} stroke={hueOf(nm)} strokeWidth={0.7} /><line x1={x(nm)} y1={15} x2={at} y2={24} stroke="#94a3b8" strokeWidth={0.18} /><line x1={at} x2={at} y1={24} y2={34} stroke={hueOf(to)} strokeWidth={0.7} /></g>
        })}
        <text x={98} y={11} fontSize={3.9} textAnchor="end" fill="#94a3b8">{l(['Emitida', 'Emitted'])}</text><text x={98} y={21} fontSize={3.9} textAnchor="end" fill="#94a3b8">{l(['Recibida ↓', 'Received ↓'])}</text>
        <text x={x(530)} y={43} fontSize={3.9} textAnchor="middle" fill="#cbd5e1">{l(['luz visible', 'visible light'])}</text><text x={98} y={43} fontSize={3.9} textAnchor="end" fill="#94a3b8">{l(['infrarrojo →', 'infrared →'])}</text>
      </Box>
      <Slider label={l(['Corrimiento al rojo (z)', 'Redshift (z)'])} text={num(z < 10 ? +z.toFixed(2) : Math.round(z), lang)} value={u} min={0} max={Math.log1p(1100)} step={0.01} set={setU} />
      <div className="mt-2 flex flex-wrap gap-1.5">{MARKS.map(([name, m]) => <button key={m} type="button" className="chip h-7 px-2 text-xs" aria-pressed={Math.abs(z - m) < 0.02 * (1 + m)} onClick={() => setU(Math.log1p(m))}>{l(name)}</button>)}</div>
      <Rows rows={[[l(['La luz se ha estirado', 'Light has been stretched']), `× ${f(1 + z)}`], [l(['La luz ha viajado', 'Light has travelled']), `${f(v.back, 2)} ${l(Gyr)}`], [l(['El universo tenía', 'The universe was']), v.age < 0.01 ? `${num(Math.round(v.age * 1e6) * 1000, lang)} ${l(['años', 'years'])}` : `${f(v.age, 2)} ${l(Gyr)}`]]} />
      <h3 className="mt-3 font-medium">{l(['Un mismo objeto, tres distancias', 'One object, three distances'])}</h3>
      {three.map(([name, d, c]) => (
        <div key={name[0]} className="mt-1.5 text-xs"><div className="flex justify-between gap-2"><span className="text-mist">{l(name)}</span><span className="tnum">{f(d)}</span></div><div className="mt-0.5 h-1.5 rounded-full bg-white/8"><div className="h-full rounded-full" style={{ width: `${Math.max(0.5, (d / 46.5) * 100)}%`, background: c }} /></div></div>
      ))}
      <p className="mt-1 text-xs text-mist">{l(['En miles de millones de años luz.', 'In billions of light-years.'])}</p>
      <p className="mt-2">{l(['La luz se estira con el espacio mientras viaja, y por eso llega más roja. La distancia comóvil es la que mediríamos hoy si la expansión se detuviera.', 'Light stretches with space as it travels, so it arrives redder. The comoving distance is what we would measure today if expansion stopped.'])}</p>
      <Basis seen={['el corrimiento al rojo se mide directamente en el espectro.', 'redshift is measured directly in the spectrum.']} model={['las distancias, los tiempos y las edades se calculan a partir de él con los valores de Planck 2018.', 'distances, times and ages are computed from it using the Planck 2018 values.']} />
    </>
  )
}

function Horizons() {
  const { l, lang } = useT(), event = useMemo(eventHorizon, []), k = 44 / gly(HORIZON_MPC)
  const rings: [L, number, string, L][] = [
    [['Horizonte de partículas', 'Particle horizon'], HORIZON_MPC, '#3b82f6', ['Lo más lejano desde donde algo ha podido llegarnos. Es el borde del universo observable.', 'The farthest place from which anything can have reached us. It is the edge of the observable universe.']],
    [['Fondo de microondas', 'Microwave background'], CMB_MPC, '#f59e0b', ['La luz más antigua que se puede ver. Antes, el universo era opaco.', 'The oldest light that can be seen. Before it, the universe was opaque.']],
    [['Horizonte de sucesos', 'Event horizon'], event, '#8b5cf6', ['Lo que salga hoy de más allá nunca nos alcanzará, aunque esperemos para siempre.', 'Whatever leaves today from beyond it will never reach us, however long we wait.']],
    [['Radio de Hubble', 'Hubble radius'], 299792.458 / H0, '#22d3ee', ['Más allá, las galaxias se alejan más deprisa que la luz. Aun así vemos algunas: su luz salió cuando estaban más cerca.', 'Beyond it, galaxies recede faster than light. We still see some of them: their light left when they were closer.']],
  ]
  return (
    <>
      <Box label={l(['Horizontes cosmológicos con nosotros en el centro', 'Cosmological horizons with us at the centre'])} box="-52 -47 104 94">
        <rect x={-52} y={-47} width={104} height={94} fill="#0b1326" />
        {rings.map(([name, r, c]) => <circle key={name[0]} r={gly(r) * k} fill="#030712" fillOpacity={0.35} stroke={c} strokeWidth={0.6} />)}
        <circle r={0.9} fill="#ffd98a" /><text y={5} fontSize={3.9} textAnchor="middle" fill="#ffd98a">{l(['Nosotros', 'Us'])}</text>
        <text x={-50} y={-42.5} fontSize={3.9} fill="#94a3b8">{l(['Hay más', 'There is more'])}</text>
      </Box>
      <ul className="mt-2 space-y-2">{rings.map(([name, r, c, text]) => <li key={name[0]}><span className="flex items-baseline gap-2"><span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: c }} /><span className="flex-1">{l(name)}</span><span className="tnum text-xs">{num(+gly(r).toFixed(1), lang)}</span></span><span className="block pl-4 text-xs text-mist">{l(text)}</span></li>)}</ul>
      <p className="mt-1.5 text-xs text-mist">{l(['Radios en ', 'Radii in '])}{l(Gly)}.</p>
      <p className="mt-2">{l(['Ninguno es el borde del universo, que podría seguir mucho más allá o ser infinito. Cada galaxia tiene los suyos, con ella en el centro.', 'None of them is the edge of the universe, which could go on far beyond or be infinite. Every galaxy has its own, centred on itself.'])}</p>
      <button type="button" className="chip chip-primary mt-2.5" onClick={() => visitLevel('universe')}>{l(['Ver el universo observable', 'See the observable universe'])}</button>
      <Basis seen={['el fondo de microondas, medido en todo el cielo por COBE, WMAP y Planck.', 'the microwave background, measured across the whole sky by COBE, WMAP and Planck.']} model={['los radios, calculados con los valores de Planck 2018. El horizonte de sucesos supone que la energía oscura no cambia.', 'the radii, computed with the Planck 2018 values. The event horizon assumes that dark energy does not change.']} />
    </>
  )
}

/** Velocidades de giro de una espiral parecida a la nuestra, en km/s, a `r` kpc del centro. Esquema: disco exponencial, bulbo y halo. */
const G = 4.30091e-6
const lit = (r: number): number => { const m = 5.5e10 * (1 - Math.exp(-r / 3) * (1 + r / 3)) + 1e10 * (r / (r + 0.6)) ** 2; return Math.sqrt((G * m) / r) }
const halo = (r: number): number => { const c = r / 18; return Math.sqrt((G * 8.2e11 * (Math.log1p(c) - c / (1 + c))) / r) }
function Dark() {
  const { l } = useT(), [on, setOn] = useState(true), y = (v: number): number => 46 - (v / 260) * 40
  const curve = (f: (r: number) => number): string => Array.from({ length: 60 }, (_, i) => { const r = 0.6 + (i / 59) * 29.4; return `${i ? 'L' : 'M'}${(10 + (r / 30) * 87).toFixed(1)} ${y(f(r)).toFixed(1)}` }).join('')
  const parts: [L, number, string][] = [[['Energía oscura', 'Dark energy'], 68.5, '#8b5cf6'], [['Materia oscura', 'Dark matter'], 26.6, '#3b82f6'], [['Materia normal', 'Ordinary matter'], 4.9, '#ffd98a']]
  return (
    <>
      <Box label={l(['Velocidad de giro de las estrellas según su distancia al centro', 'Orbital speed of stars against distance from the centre'])} box="0 0 100 57">
        <path d="M10 5V46H97" fill="none" stroke="#475569" strokeWidth={0.4} />
        {[100, 200].map((s) => <g key={s}><line x1={10} x2={97} y1={y(s)} y2={y(s)} stroke="#334155" strokeWidth={0.2} /><text x={9} y={y(s) + 1} fontSize={3.9} textAnchor="end" fill="#94a3b8">{s}</text></g>)}
        <path d={curve(lit)} fill="none" stroke="#ffd98a" strokeWidth={0.9} />{on && <path d={curve((r) => Math.hypot(lit(r), halo(r)))} fill="none" stroke="#22d3ee" strokeWidth={0.9} />}
        <text x={96} y={41} fontSize={3.9} textAnchor="end" fill="#ffd98a">{l(['solo lo que brilla', 'only what shines'])}</text>{on && <text x={96} y={9} fontSize={3.9} textAnchor="end" fill="#22d3ee">{l(['con materia oscura', 'with dark matter'])}</text>}
        <text x={1} y={3.6} fontSize={3.9} fill="#94a3b8">km/s</text><text x={53} y={53} fontSize={3.9} textAnchor="middle" fill="#94a3b8">{l(['distancia al centro, hasta 100 000 años luz', 'distance from the centre, up to 100,000 light-years'])}</text>
      </Box>
      <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} className="h-4 w-4 accent-cyan" />{l(['Añadir la materia oscura', 'Add dark matter'])}</label>
      <p className="mt-2">{l(['Lejos del centro de una espiral, las estrellas giran casi igual de rápido que cerca. Con lo que se ve no hay gravedad bastante para retenerlas: falta materia.', 'Far from the centre of a spiral, stars orbit almost as fast as those closer in. What we see does not have enough gravity to hold them: matter is missing.'])}</p>
      <h3 className="mt-3 font-medium">{l(['De qué está hecho el universo', 'What the universe is made of'])}</h3>
      <div aria-hidden className="mt-1.5 flex h-3 overflow-hidden rounded-full">{parts.map(([n, p, c]) => <span key={n[0]} style={{ width: `${p}%`, background: c }} />)}</div>
      <ul className="mt-1.5 text-xs">{parts.map(([n, p, c]) => <li key={n[0]} className="flex items-center gap-2 py-0.5"><span aria-hidden className="h-2 w-2 rounded-full" style={{ background: c }} /><span className="flex-1 text-mist">{l(n)}</span><span className="tnum">≈ {Math.round(p)} %</span></li>)}</ul>
      <button type="button" className="chip mt-2" onClick={() => visitDeep('cl-coma')}>{l(['Ir a Coma, la primera pista', 'Go to Coma, the first clue'])}</button>
      <Basis seen={['el giro de las galaxias, el movimiento en los cúmulos y la luz que se curva a su paso piden mucha más materia de la que brilla.', 'galaxy rotation, motions in clusters and the bending of light all call for far more matter than shines.']} model={['que esa materia sea una partícula desconocida es la explicación más aceptada, pero nadie la ha detectado. La gráfica es un esquema de una galaxia parecida a la nuestra.', 'an unknown particle is the most accepted explanation, but nobody has detected it. The chart is a sketch of a galaxy like ours.']} />
    </>
  )
}

const INK = 280, NOW = +AGE.toFixed(2)
function Evolution() {
  const { l, lang } = useT(), ref = useRef<HTMLCanvasElement>(null), [age, setAge] = useState(NOW), [stars, setStars] = useState(false), slice = useMemo(() => webSlice(150), []), [on, setOn] = usePlay(age, setAge, NOW, 2.2)
  const grown = useMemo(() => growth(Math.max(0, 1 / scaleAt(age) - 1)), [age])
  useEffect(() => {
    const c = ref.current?.getContext('2d')
    if (!c) return
    const { pts, crowd } = slice, wrap = (v: number): number => ((v % 1) + 1) % 1
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = '#030712'
    c.fillRect(0, 0, INK, INK)
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < crowd.length; i++) {
      const x = wrap(pts[i * 4]! + pts[i * 4 + 2]! * grown) * INK, y = wrap(pts[i * 4 + 1]! + pts[i * 4 + 3]! * grown) * INK, dense = crowd[i]!
      if (!stars) { c.fillStyle = dense * grown > 0.45 ? 'rgba(150,130,255,.34)' : 'rgba(70,95,220,.3)'; c.fillRect(x, y, 1.5, 1.5) }
      // Las galaxias salen solo en lo más denso, y más cuanto más tiempo pasa.
      else if (i % 4 === 0 && dense * grown > 0.3) { c.fillStyle = `rgba(255,${200 + ((i * 7) % 50)},${150 + ((i * 13) % 100)},.9)`; c.fillRect(x, y, 1.7, 1.7) }
    }
  }, [grown, stars, slice])
  return (
    <>
      <canvas ref={ref} width={INK} height={INK} role="img" aria-label={l(['Simulación de la red cósmica', 'Simulation of the cosmic web'])} className="block aspect-square w-full rounded-xl" />
      <Slider label={l(['Edad del universo', 'Age of the universe'])} text={`${num(+age.toFixed(1), lang)} ${l(Gyr)}`} value={age} min={0.2} max={NOW} step={0.01} set={setAge} />
      <div className="flex flex-wrap gap-1.5"><PlayButton on={on} go={() => { if (!on && age > NOW - 0.1) setAge(0.2); setOn(!on) }} /><button type="button" className="chip mt-2" aria-pressed={!stars} onClick={() => setStars(false)}>{l(['Materia oscura', 'Dark matter'])}</button><button type="button" className="chip mt-2" aria-pressed={stars} onClick={() => setStars(true)}>{l(['Galaxias', 'Galaxies'])}</button></div>
      <p className="mt-2">{l(['Al principio la materia estaba repartida casi por igual. La gravedad reforzó pequeñas diferencias hasta formar filamentos y nudos, con vacíos en medio. Las galaxias nacen donde hay más materia.', 'At first matter was spread almost evenly. Gravity strengthened small differences until filaments and knots formed, with voids in between. Galaxies are born where there is most matter.'])}</p>
      <button type="button" className="chip mt-2.5" onClick={() => visitLevel('web')}>{l(['Ver la red cósmica en 3D', 'See the cosmic web in 3D'])}</button>
      <Basis seen={['los mapas de galaxias muestran estos filamentos y vacíos, y el fondo de microondas, las diferencias iniciales.', 'galaxy maps show these filaments and voids, and the microwave background shows the initial differences.']} model={['esta rebanada es una simulación sencilla (aproximación de Zeldóvich), no una zona real. La materia oscura no se ve: se deduce.', 'this slice is a simple simulation (Zeldovich approximation), not a real region. Dark matter is not seen: it is inferred.']} />
    </>
  )
}
