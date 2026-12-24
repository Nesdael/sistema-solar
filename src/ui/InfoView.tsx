import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, Languages, Orbit, Search } from 'lucide-react'
import { AU_KM } from '@/astronomy/constants'
import { planetPosition, type PlanetId } from '@/astronomy/planets'
import { byKind, findBody, getBody, MAJOR_IDS, type BodyData, type BodyKind } from '@/data'
import { clock } from '@/engine/clock'
import { readyOrbits } from '@/engine/missionPlayer'
import { world } from '@/engine/world'
import { useT, type Key } from '@/i18n'
import { useApp } from '@/store/useApp'
import { BodyIcon } from './common'
import Credits from './Credits'
import { au, simDate, simTime } from './format'
import { ExploreTab, General, OrbitTab, Physical } from './InfoPanel'
import { Logo } from './Intro'

const GROUPS: [Key, BodyKind[]][] = [['sunPlanets', ['star', 'planet', 'dwarf', 'tno']], ['moons', ['moon']], ['asteroids', ['asteroid', 'comet', 'interstellar']], ['missions', ['station', 'probe']]]
const CREDITS = 'credits'
const plain = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const readHash = (): string => decodeURIComponent(location.hash.slice(1))
const openBody = (id: string): void => { location.hash = id }

/**
 * Versión informativa, sin WebGL: las mismas fichas en una página de lectura.
 * Se navega con enlaces reales, así que funcionan el historial y los marcadores.
 */
export default function InfoView({ webgl }: { webgl: boolean }) {
  const { t, l, lang } = useT()
  const [route, setRoute] = useState(readHash)
  const root = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)
  useMemo(() => { clock.goLive(); world.update(0) }, [])
  useEffect(() => {
    const f = (): void => setRoute(readHash())
    addEventListener('hashchange', f)
    const tick = (): void => { clock.tick(0); world.update(0); useApp.setState({ jd: clock.jd }) }
    tick()
    const id = setInterval(tick, 30_000)
    return () => { removeEventListener('hashchange', f); clearInterval(id) }
  }, [])
  const body = findBody(route)
  const credits = route === CREDITS
  const heading = body ? l(body.name) : credits ? t('credits') : t('nowTitle')
  useEffect(() => {
    document.title = `${heading} · ORBITA`
  }, [heading])
  useEffect(() => {
    if (first.current) { first.current = false; return }
    root.current?.scrollTo(0, 0)
    title.current?.focus({ preventScroll: true })
  }, [route])
  const home = !body && !credits

  return (
    <div ref={root} className="h-full overflow-y-auto select-text">
      <button type="button" className="chip chip-primary fixed top-3 left-3 z-50 not-focus:sr-only" onClick={() => title.current?.focus()}>{t('skip')}</button>
      <header className="sticky top-0 z-20 border-b border-white/10 bg-void">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-5">
          <a href="#" className="flex items-center gap-3 rounded-lg"><Logo size={30} /><span className="font-display text-lg tracking-[.2em]">ORBITA</span></a>
          <nav className="ml-auto flex items-center gap-2">
            {webgl && <a href={location.pathname} className="chip"><Orbit size={15} />{t('open3d')}</a>}
            <button type="button" className="chip" onClick={() => useApp.setState({ lang: lang === 'es' ? 'en' : 'es' })} aria-label={`${lang === 'es' ? 'EN' : 'ES'}. ${t('language')}`}><Languages size={15} />{lang === 'es' ? 'EN' : 'ES'}</button>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-6xl gap-12 px-5 min-[900px]:grid min-[900px]:grid-cols-[15rem_minmax(0,1fr)]">
        <main className="py-8 min-[900px]:col-start-2 min-[900px]:row-start-1">
          {!home && <a href="#" className="mb-5 inline-flex items-center gap-1.5 text-mist hover:text-snow min-[900px]:hidden"><ArrowLeft size={15} />{t('allBodies')}</a>}
          {home && !webgl && <div className="mb-8 border-b border-white/10 pb-6"><p className="font-display text-lg">{t('noWebgl')}</p><p className="mt-1.5 max-w-[65ch] leading-relaxed text-mist">{t('noWebglText')}</p></div>}
          <div className="flex items-center gap-4">
            {body && <BodyIcon id={body.id} size={64} />}
            <div>
              <h1 ref={title} tabIndex={-1} className="font-display text-3xl font-medium text-balance outline-none">{heading}</h1>
              {body && <p className="mt-1 text-mist">{l(body.subtitle)}{body.parent && body.parent !== 'sun' && <> · <a className="text-cyan hover:underline" href={`#${body.parent}`}>{l(getBody(body.parent).name)}</a></>}</p>}
            </div>
          </div>
          {body ? <Sheet key={body.id} b={body} /> : credits ? <div className="mt-4 max-w-3xl"><Credits /></div> : <Now />}
        </main>
        <Index route={route} home={home} />
      </div>
    </div>
  )
}

function Index({ route, home }: { route: string; home: boolean }) {
  const { t, l } = useT()
  const [q, setQ] = useState('')
  const groups = GROUPS.map(([k, kinds]) => [k, byKind(...kinds).filter((b) => b.name.some((n) => plain(n).includes(plain(q.trim()))))] as const).filter(([, b]) => b.length > 0)
  return (
    <nav aria-label={t('allBodies')} className={`pb-10 min-[900px]:sticky min-[900px]:top-16 min-[900px]:col-start-1 min-[900px]:row-start-1 min-[900px]:block min-[900px]:h-[calc(100dvh-4rem)] min-[900px]:overflow-y-auto min-[900px]:pt-8 min-[900px]:pr-2 ${home ? '' : 'hidden'}`}>
      <label className="relative block"><Search size={15} className="absolute top-3 left-3 text-mist" aria-hidden /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchShort')} aria-label={t('search')} className="h-10 w-full rounded-lg border border-white/15 bg-deep pr-3 pl-9 placeholder:text-mist" /></label>
      {groups.length === 0 && <p className="mt-4 text-mist">{t('noResults')}</p>}
      {groups.map(([k, list]) => (
        <section key={k} className="mt-6">
          <h2 className="mb-1.5 px-2 text-mist">{t(k)}</h2>
          <ul className="grid grid-cols-2 gap-x-2 min-[900px]:block">{list.map((b) => <li key={b.id}><a href={`#${b.id}`} aria-current={route === b.id ? 'page' : undefined} className="flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-white/8 aria-[current]:bg-white/10 aria-[current]:text-cyan min-[900px]:py-1.5"><BodyIcon id={b.id} size={22} />{l(b.name)}</a></li>)}</ul>
        </section>
      ))}
      <a href={`#${CREDITS}`} aria-current={route === CREDITS ? 'page' : undefined} className="mt-6 block rounded-lg px-2 py-2 text-mist hover:text-snow aria-[current]:text-cyan">{t('credits')}</a>
    </nav>
  )
}

/** Dónde está cada planeta en este momento: esquema y tabla equivalente. */
function Now() {
  const { t, l, lang } = useT()
  const jd = useApp((s) => s.jd)
  const paths = useMemo(() => MAJOR_IDS.map((id) => {
    const days = getBody(id).yearDays!
    return Array.from({ length: 120 }, (_, i) => project(planetPosition(id as PlanetId, clock.jd + (days * i) / 120)).join(' ')).join('L')
  }), [])
  const date = new Date((jd - 2440587.5) * 86400000)
  return (
    <>
      <p className="tnum mt-1 text-mist">{simDate(date, lang)}, {simTime(date).slice(0, 5)} UTC</p>
      <div className="mt-6 grid items-center gap-8 lg:grid-cols-2">
        <figure>
          <svg viewBox="-112 -112 224 224" className="mx-auto w-full max-w-md" aria-hidden>
            {paths.map((d, i) => <path key={i} d={`M${d}Z`} fill="none" stroke="#94a3b8" strokeOpacity=".3" strokeWidth=".5" />)}
            <circle r="4.5" fill={getBody('sun').color} />
            {MAJOR_IDS.map((id, i) => {
              const [x, y] = project(world.get(id).au)
              return <a key={id} href={`#${id}`} tabIndex={-1}><circle cx={x} cy={y} r="6" fill="transparent" /><circle cx={x} cy={y} r={i > 3 ? 3.4 : 2.3} fill={getBody(id).color} />{i > 3 && <text x={x} y={y + (y > 90 ? -6 : 10)} textAnchor="middle" fontSize="6" fill="#dfe7f2">{l(getBody(id).name)}</text>}</a>
            })}
          </svg>
          <figcaption className="mt-2 text-xs leading-relaxed text-mist">{t('mapNote')}</figcaption>
        </figure>
        <table className="w-full">
          <thead><tr className="text-left text-xs text-mist"><th scope="col" className="pb-2 font-normal">{t('planets')}</th><th scope="col" className="pb-2 text-right font-normal">{t('toSun')}</th><th scope="col" className="pb-2 text-right font-normal">{t('toEarth')}</th></tr></thead>
          <tbody>{MAJOR_IDS.map((id) => (
            <tr key={id} className="border-t border-white/8">
              <th scope="row" className="py-2.5 text-left font-normal"><a href={`#${id}`} className="inline-flex items-center gap-2.5 hover:text-cyan"><span className="h-2.5 w-2.5 rounded-full" style={{ background: getBody(id).color }} />{l(getBody(id).name)}</a></th>
              <td className="tnum text-right">{au(world.distanceKm('sun', id) / AU_KM, lang)}</td>
              <td className="tnum text-right">{id === 'earth' ? '–' : au(world.distanceKm('earth', id) / AU_KM, lang)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="mt-8 max-w-[70ch] text-xs leading-relaxed text-mist">{t('precision')}</p>
    </>
  )
}
/** Eclíptica vista desde el norte, con la distancia comprimida. */
function project(p: readonly [number, number, number]): [number, number] {
  const r = Math.hypot(p[0], p[1])
  const k = (100 * (r / 30.4) ** 0.45) / r
  return [+(p[0] * k).toFixed(2), +(-p[1] * k).toFixed(2)]
}

const Part = ({ title, children }: { title: string; children: ReactNode }) => <section className="mt-10 border-t border-white/10 pt-6"><h2 className="mb-4 font-display text-xl font-medium">{title}</h2>{children}</section>

function Sheet({ b }: { b: BodyData }) {
  const { t, l } = useT()
  // Galileo, Cassini y Juno necesitan sus años en órbita para saber dónde están.
  useEffect(() => { if (b.kind === 'probe') readyOrbits().catch(() => undefined) }, [b])
  return (
    <div className="max-w-[70ch]">
      <div className="mt-6"><General b={b} onPick={openBody} /></div>
      <Part title={t('tabPhysical')}><Physical b={b} /></Part>
      <Part title={t('tabOrbit')}><OrbitTab b={b} /></Part>
      {b.layers && (
        <Part title={t('interior')}>
          <ol>{[...b.layers].reverse().map((x) => <li key={x.name[0]} className="border-b border-white/7 py-3 first:pt-0"><h3 className="flex items-center gap-2.5 font-medium"><span className="h-3 w-3 rounded-full" style={{ background: x.color }} />{l(x.name)}</h3><p className="mt-1 text-snow/85">{l(x.comp)}. {l(x.temp)}.</p><p className="mt-1 leading-relaxed text-mist">{l(x.note)}</p></li>)}</ol>
          <p className="mt-3 text-xs text-mist">{t('layerNote')}</p>
        </Part>
      )}
      {(b.photos || b.missions || b.discovery || b.findings) && <Part title={t('tabExplore')}><ExploreTab b={b} /></Part>}
      <Part title={t('tabFacts')}><ul className="space-y-3">{b.facts.map((f) => <li key={f[0]} className="leading-relaxed">{l(f)}</li>)}</ul></Part>
      {b.kind === 'planet' && <NextBody id={b.id} />}
    </div>
  )
}
function NextBody({ id }: { id: string }) {
  const { t, l } = useT()
  const next = MAJOR_IDS[MAJOR_IDS.indexOf(id) + 1]
  if (!next) return null
  return <a href={`#${next}`} className="mt-10 mb-6 flex items-center gap-3 rounded-xl border border-white/12 p-4 hover:border-cyan/50"><BodyIcon id={next} size={36} /><span><span className="block text-xs text-mist">{t('next')}</span>{l(getBody(next).name)}</span></a>
}
