/** Laboratorio personal: edad en otros mundos, el cielo del día en que naciste y saltos. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { AU_KM } from '@/astronomy/constants'
import { heliocentric } from '@/astronomy/ground'
import { ageIn, heightAt, jump, nextBirthday, nextEarthBirthday } from '@/astronomy/personal'
import { moonPhase } from '@/astronomy/phases'
import { constellationAt, SKY_BODIES, skyAt } from '@/astronomy/skyview'
import { dateFromJd, nowJd } from '@/astronomy/time'
import { getBody, MAJOR_IDS, physical } from '@/data'
import { MISSION_IDS, MISSIONS } from '@/data/missions'
import { goOverview } from '@/engine/actions'
import { clock } from '@/engine/clock'
import { birthJd, forget, guessZone, useMe } from '@/engine/me'
import { obs, setTime, skyData, useObs } from '@/engine/observatory'
import { useSpot } from '@/engine/spot'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'
import { Bar, BodyIcon } from './common'
import { duration, km, num, simDate } from './format'
import { Row } from './labParts'
import { MoonDisc, PHASE_NAME } from './MoonPhase'
import { SpotPicker } from './SpotPicker'

const today = (): string => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const FIELD = 'tnum rounded-lg border border-white/15 bg-void/50 px-2.5 py-1.5'
function BirthDate() {
  const { l } = useT(), date = useMe((s) => s.date), bad = date !== '' && birthJd(useMe.getState()) === null
  return (
    <>
      <label className="flex items-center justify-between gap-3">{l(['Naciste el', 'You were born on'])}<input type="date" min="1900-01-01" max={today()} value={date} onChange={(e) => useMe.setState({ date: e.target.value })} className={FIELD} /></label>
      {bad && <p role="alert" className="mt-1.5 text-xs text-[#fca5a5]">{l(['Pon una fecha desde 1900 hasta hoy.', 'Enter a date from 1900 to today.'])}</p>}
    </>
  )
}
const Kept = (): React.ReactNode => { const { l } = useT(), date = useMe((s) => s.date); return <p className="mt-3 text-xs leading-relaxed text-mist">{l(['Se guarda solo en este dispositivo.', 'Kept only on this device.'])}{date && <> <button type="button" className="cursor-pointer underline underline-offset-2 hover:text-snow" onClick={forget}>{l(['Borrar', 'Erase'])}</button></>}</p> }

/* ---------- Edad ---------- */
export function Age() {
  const { l, lang } = useT(), me = useMe(), born = birthJd(me), now = nowJd()
  return (
    <div>
      <p className="mb-3 text-mist">{l(['Un año es una vuelta al Sol, y cada mundo tarda lo suyo.', 'A year is one trip around the Sun, and each world takes its own time.'])}</p>
      <BirthDate />
      {born !== null && <ul className="mt-4 space-y-3">{[...MAJOR_IDS, 'pluto'].map((id) => {
        const b = getBody(id), P = b.yearDays!, age = ageIn(born, now, P), next = id === 'earth' ? nextEarthBirthday(born, now) : nextBirthday(born, now, P), wait = next.jd - now, date = simDate(dateFromJd(next.jd), lang)
        return (
          <li key={id} className="grid grid-cols-[24px_minmax(0,1fr)] items-center gap-x-2.5"><BodyIcon id={id} size={24} />
            <div>
              <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-2"><span>{l(b.name)}</span><span className="ml-auto whitespace-nowrap"><b className="tnum text-sm font-medium">{num(age >= 10 ? Math.floor(age) : Math.floor(age * 100) / 100, lang)}</b> <span className="text-xs text-mist">{l(['años', 'years'])}</span></span></div>
              <Bar value={id === 'earth' ? next.age - wait / 365.2425 - Math.floor(next.age - wait / 365.2425) : age % 1} color={id === 'earth' ? 'var(--color-cyan)' : b.color} />
              <p className="mt-1 text-xs text-mist">{l([`Cumples ${next.age} el ${date}`, `You turn ${next.age} on ${date}`])} · {l(['en', 'in'])} {duration(Math.max(wait, 0.05), lang)}</p>
            </div>
          </li>)
      })}</ul>}
      {born !== null && <p className="mt-3 border-t border-white/8 pt-3 leading-relaxed">{l(['Desde que naciste, la Tierra te ha llevado alrededor del Sol', 'Since you were born, the Earth has carried you around the Sun'])} <b className="font-medium text-[#ffd08a]">{km(ageIn(born, now, 365.256) * 2 * Math.PI * AU_KM, lang)}</b>.</p>}
      <Kept />
    </div>
  )
}

/* ---------- El universo cuando naciste ---------- */
/** Los planetas vistos desde el norte, con las distancias comprimidas para que quepan todos. */
function Orrery({ jd }: { jd: number }) {
  const { l } = useT(), R = (au: number): number => 17 + 78 * (Math.log(au / 0.3) / Math.log(33 / 0.3))
  return (
    <svg viewBox="-104 -104 208 208" className="mx-auto w-full max-w-72" role="img" aria-label={l(['Posición de los planetas ese día', 'Position of the planets that day'])}>
      <circle r={5} fill="#ffd98a" /><circle r={9} fill="#ffb457" opacity={0.22} />
      {MAJOR_IDS.map((id) => {
        const p = heliocentric(id, jd), a = Math.atan2(p[1], p[0]), r = R(getBody(id).distAu!), x = Math.cos(a) * r, y = -Math.sin(a) * r
        return <g key={id}><circle r={r} fill="none" stroke="#94a3b8" strokeOpacity={0.2} strokeWidth={0.6} /><circle cx={x} cy={y} r={id === 'jupiter' || id === 'saturn' ? 5 : 3.6} fill={getBody(id).color} /><title>{l(getBody(id).name)}</title>{id === 'earth' && <text x={x} y={y - 6.5} textAnchor="middle" fontSize={8} fill="#a5f0fc">{l(getBody(id).name)}</text>}</g>
      })}
    </svg>
  )
}
const ZONES = Array.from({ length: 27 }, (_, i) => i - 12).flatMap((h) => (h === 14 ? [h] : h === 5 || h === 3 || h === 9 || h === 4 || h === 6 || h === -4 || h === 10 ? [h, h + 0.5] : [h]))
const utc = (h: number): string => `UTC${h < 0 ? '−' : '+'}${Math.floor(Math.abs(h))}${h % 1 ? ':30' : ''}`
const list = (names: string[], and: string): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${and} ${names.at(-1)}`)
export function Birth() {
  const { t, l, lang } = useT(), me = useMe(), spot = useSpot((s) => s.spot), lon = spot?.lon ?? null, jd = birthJd(me, lon), [sign, setSign] = useState<string | null>(null)
  const auto = guessZone(me.date || today(), me.time, lon), zone = me.zone ?? auto
  const sky = useMemo(() => (jd !== null && spot ? skyAt(spot, jd) : null), [jd, spot])
  useEffect(() => {
    if (!sky) return
    let on = true
    const id = constellationAt(sky.bodies.find((b) => b.id === 'sun')!.dir)
    void skyData().then((d) => { if (on) setSign(d.figures.find((f) => f.id.toLowerCase() === id.toLowerCase())?.name[lang === 'es' ? 0 : 1] ?? null) }).catch(() => undefined)
    return () => { on = false }
  }, [sky, lang])
  const year = jd === null ? 0 : dateFromJd(jd).getUTCFullYear(), flying = jd === null ? [] : MISSION_IDS.filter((id) => { const m = MISSIONS[id], end = m.last ? Number(m.last) : m.status === 'ended' ? dateFromJd(m.moments.at(-1)?.jd ?? 0).getUTCFullYear() : 9999; return m.launch <= jd && end >= year })
  const see = (): void => { if (jd === null) return; setTime(jd); useObs.setState({ playing: false, rate: 1 }); obs.sky = null; useApp.setState({ drawer: null, observatory: true }) }
  const go = (): void => { if (jd === null) return; clock.set(jd); clock.paused = true; useApp.setState({ paused: true, live: false }); goOverview() }
  const up = sky?.bodies.filter((b) => b.alt > 0) ?? [], day = up.some((b) => b.id === 'sun'), seen = up.filter((b) => b.id !== 'sun' && b.id !== 'uranus' && b.id !== 'neptune'), moon = jd === null ? null : moonPhase(jd), and = l(['y', 'and'])
  return (
    <div>
      <p className="mb-3 text-mist">{l(['Dónde estaba cada planeta y qué había en el cielo en ese momento.', 'Where each planet was and what was in the sky at that moment.'])}</p>
      <div className="space-y-2">
        <BirthDate />
        <label className="flex items-center justify-between gap-3">{l(['A las', 'At'])}<input type="time" value={me.time} onChange={(e) => useMe.setState({ time: e.target.value || '12:00' })} className={FIELD} /></label>
        <label className="flex items-center justify-between gap-3">{l(['Hora de ese lugar', 'Local time zone'])}<select value={zone} onChange={(e) => useMe.setState({ zone: +e.target.value })} className={FIELD}>{(ZONES.includes(zone) ? ZONES : [...ZONES, zone].sort((a, b) => a - b)).map((h) => <option key={h} value={h}>{utc(h)}</option>)}</select></label>
        <SpotPicker />
      </div>
      {!spot && <p className="mt-2 text-xs text-mist">{l(['Elige el lugar para ver qué había en su cielo.', 'Choose the place to see what was in its sky.'])}</p>}
      {jd !== null && moon && (
        <div className="mt-4 space-y-3 border-t border-white/8 pt-3">
          <Orrery jd={jd} />
          <div className="flex items-center gap-3"><MoonDisc angle={moon.angle} size={52} /><div><div className="font-display text-base font-medium">{t(PHASE_NAME[moon.name])}</div><div className="tnum text-mist">{num(Math.round(moon.lit * 100), lang)} % {t('phLit')}</div></div></div>
          {sky && <p className="leading-relaxed text-pretty">{day ? l(['Era de día.', 'It was daytime.']) : l(['El Sol estaba bajo el horizonte.', 'The Sun was below the horizon.'])} {seen.length ? <>{day ? l(['Por encima del horizonte, ocultos por la luz del Sol:', 'Above the horizon, hidden by sunlight:']) : l(['En el cielo:', 'In the sky:'])} {list(SKY_BODIES.filter((id) => seen.some((b) => b.id === id)).map((id) => l(getBody(id).name)), and)}.</> : l(['No había ningún planeta visible sobre el horizonte.', 'No visible planet was above the horizon.'])}</p>}
          {sign && <Row label={l(['El Sol estaba delante de', 'The Sun was in front of'])} value={sign} />}
          <div><h3 className="text-[#a5f0fc]">{l(['Misiones en marcha', 'Missions under way'])}</h3><p className="mt-0.5 leading-relaxed text-pretty">{flying.length ? `${list(flying.map((id) => l(getBody(id).name)), and)}.` : l(['Ninguna de las que hay en ORBITA había despegado o seguía activa.', 'None of those in ORBITA had launched or was still active.'])}</p></div>
          <div className="grid gap-1.5"><button type="button" className="chip chip-primary h-auto min-h-9 justify-center py-1.5" disabled={!spot} onClick={see}>{l(['Ver ese cielo', 'See that sky'])}</button><button type="button" className="chip h-auto min-h-9 justify-center py-1.5" onClick={go}>{l(['Ver los planetas ese día', 'See the planets that day'])}</button></div>
          <p className="text-xs leading-relaxed text-pretty text-mist">{l(['En el dibujo las distancias están comprimidas; los ángulos son los reales. La constelación puede no coincidir con tu signo: el eje de la Tierra ha girado desde que se inventó el zodiaco.', 'The drawing compresses distances; the angles are real. The constellation may not match your sign: the Earth’s axis has shifted since the zodiac was invented.'])}</p>
        </div>
      )}
      <Kept />
    </div>
  )
}

/* ---------- Saltos ---------- */
const WORLDS = ['earth', 'moon', 'mars', 'mercury', 'venus', 'titan', 'jupiter', 'pluto', 'ceres', 'phobos', 'bennu'] as const
export function Leap() {
  const { l, lang } = useT(), [v, setV] = useState(3), [lanes, setLanes] = useState<string[]>(['earth', 'mars', 'moon']), canvas = useRef<HTMLCanvasElement>(null)
  const rows = WORLDS.map((id) => { const b = getBody(id), g = physical(b).gravity!; return { id, g, name: b.name, ...jump(v, g, b.radiusKm * 1000) } })
  useEffect(() => {
    const el = canvas.current!, c = el.getContext('2d')!, i = lang === 'es' ? 0 : 1, start = performance.now(), still = useApp.getState().reducedMotion
    const who = lanes.map((id) => { const b = getBody(id), g = physical(b).gravity!, j = jump(v, g, b.radiusKm * 1000); return { b, g, j } }), slow = Math.min(12, Math.max(...who.map((x) => (x.j.escapes ? 4 : x.j.seconds)))), tall = Math.min(9, Math.max(1.2, ...who.map((x) => (x.j.escapes ? 9 : x.j.height))))
    let frame = 0
    const draw = (now: number): void => {
      frame = still ? 0 : requestAnimationFrame(draw)
      const r = Math.min(2, devicePixelRatio), w = el.clientWidth, h = el.clientHeight, t = still ? -1 : ((now - start) / 1000) % (slow + 0.9)
      if (el.width !== Math.round(w * r)) { el.width = w * r; el.height = h * r }
      c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h)
      const floor = h - 36, m = (floor - 14) / (tall + 1.85), lane = w / who.length
      c.font = '11px Inter, sans-serif'; c.textAlign = 'left'; c.fillStyle = '#94a3b8'; c.strokeStyle = 'rgba(148,163,184,.16)'; c.lineWidth = 1
      const step = tall > 5 ? 2 : 1
      for (let y = 0; y <= tall + 1.8; y += step) { c.beginPath(); c.moveTo(0, floor - y * m); c.lineTo(w, floor - y * m); c.stroke(); if (y) c.fillText(`${y} m`, 2, floor - y * m - 3) }
      who.forEach(({ b, g, j }, k) => {
        const x = lane * (k + 0.5), up = t < 0 ? Math.min(tall, j.height) : j.escapes ? v * t : heightAt(v, g, t), air = up > 0.001, y = floor - up * m, s = 1.7 * m, high = Math.min(tall + 3, j.height)
        c.fillStyle = b.color; c.globalAlpha = 0.85; c.beginPath(); c.roundRect(lane * k + 5, floor, lane - 10, 5, 2.5); c.fill(); c.globalAlpha = 1
        if (!j.escapes) { c.strokeStyle = '#ffd08a'; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x - lane * 0.3, floor - high * m); c.lineTo(x + lane * 0.3, floor - high * m); c.stroke(); c.setLineDash([]) }
        // Figura sencilla: encoge las piernas en el aire.
        c.strokeStyle = '#e2f7fd'; c.lineCap = 'round'; c.lineWidth = Math.max(2, s * 0.085)
        const leg = air ? 0.4 : 0.47, arm = air ? -0.16 : 0.24
        c.beginPath(); c.moveTo(x, y - s * 0.8); c.lineTo(x, y - s * leg); c.moveTo(x, y - s * leg); c.lineTo(x - s * 0.1, y); c.moveTo(x, y - s * leg); c.lineTo(x + s * (air ? 0.15 : 0.1), y - (air ? s * 0.1 : 0)); c.moveTo(x, y - s * 0.74); c.lineTo(x - s * 0.19, y - s * (0.74 - arm)); c.moveTo(x, y - s * 0.74); c.lineTo(x + s * 0.19, y - s * (0.74 - arm)); c.stroke()
        c.fillStyle = '#e2f7fd'; c.beginPath(); c.arc(x, y - s * 0.91, s * 0.085, 0, 7); c.fill()
        c.textAlign = 'center'; c.fillStyle = '#f8fafc'; c.font = '12px Inter, sans-serif'; c.fillText(b.name[i]!, x, floor + 22)
      })
    }
    draw(start)
    return () => cancelAnimationFrame(frame)
  }, [v, lanes, lang])
  const pick = (id: string): void => setLanes((s) => (s.includes(id) ? (s.length > 1 ? s.filter((x) => x !== id) : s) : [...s.slice(-3), id]))
  const time = (s: number): string => (s < 100 ? `${num(+s.toPrecision(2), lang)} s` : duration(s / 86400, lang))
  return (
    <div>
      <label className="block"><span className="flex justify-between gap-2"><span>{l(['Velocidad al despegar', 'Take-off speed'])}</span><span className="tnum text-cyan">{num(v, lang)} m/s</span></span><input type="range" min={0.5} max={6} step={0.1} value={v} aria-valuetext={`${num(v, lang)} m/s`} onChange={(e) => setV(+e.target.value)} className="mt-1.5 w-full" /></label>
      <div className="mt-1.5 flex gap-1.5">{([[2.4, ['Corriente', 'Average']], [3.2, ['Deportista', 'Athlete']], [4.4, ['Élite', 'Elite']]] as const).map(([x, n]) => <button key={x} type="button" className="chip h-8 flex-1 justify-center px-1 text-xs" aria-pressed={v === x} onClick={() => setV(x)}>{l(n)}</button>)}</div>
      <canvas ref={canvas} role="img" aria-label={l(['Tres saltos a la vez, a tiempo real', 'Jumps side by side, in real time'])} className="mt-3 h-64 w-full rounded-xl border border-white/8 bg-void/40" />
      <ul className="mt-3 space-y-0.5">{rows.map((r) => (
        <li key={r.id}><button type="button" aria-pressed={lanes.includes(r.id)} onClick={() => pick(r.id)} className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors ${lanes.includes(r.id) ? 'bg-cyan/12' : 'hover:bg-white/6'}`}><BodyIcon id={r.id} size={22} /><span className="min-w-0 flex-1">{l(r.name)}</span><span className="tnum text-right">{r.escapes ? <span className="text-[#ffd08a]">{l(['No vuelves a caer', 'You never come down'])}</span> : <>{r.height < 1000 ? `${num(+r.height.toPrecision(2), lang)} m` : km(+(r.height / 1000).toPrecision(2), lang)}<span className="block text-xs text-mist">{time(r.seconds)}</span></>}</span></button></li>
      ))}</ul>
      <p className="mt-3 text-xs leading-relaxed text-pretty text-mist">{l(['Se supone que despegas igual de rápido en todas partes, sin aire ni traje: con uno de 100 kg saltarías bastante menos. En Júpiter no hay suelo: se usa la gravedad en lo alto de sus nubes. Toca un mundo para verlo saltar.', 'It assumes you take off equally fast everywhere, with no air or suit: a 100 kg one would cut your jump a lot. Jupiter has no ground: the gravity at its cloud tops is used. Tap a world to watch the jump there.'])}</p>
    </div>
  )
}
