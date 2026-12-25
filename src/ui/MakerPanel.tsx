/** Paneles del creador de sistemas: generación, piezas, avisos, archivos y edición de cada pieza. */
import { Copy, Crosshair, Dices, Download, FilePlus2, FlaskConical, Save, Trash2, Undo2, Upload } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { AU_KM } from '@/astronomy/constants'
import { density, EARTH_SUN, escapeKms, habitable, starLum, starRadius, starTemp, surfaceG } from '@/astronomy/gravity'
import { n2, time, unit } from '@/data/labBodies'
import { buildSystem, KIND_NAME, label, radiusFor, review, zoneOf, type Kind, type Note, type Piece } from '@/data/maker'
import type { L } from '@/data/types'
import { CREATOR, addPiece, anySeed, blank, approach, dropPiece, editPiece, exportSystem, forget, generate, importSystem, keepSystem, openKept, packed, rename, tryOut, undo, useMaker } from '@/engine/maker'
import { LINKS } from '@/engine/link'
import { pathOf } from '@/engine/routes'
import { useLab } from '@/engine/lab'
import { useT } from '@/i18n'
import { IconButton } from './common'
import { Num, Part, Row, Word } from './labParts'

const TEXT = {
  name: ['Nombre del sistema', 'System name'], unnamed: ['Sistema sin nombre', 'Unnamed system'], seed: ['Semilla', 'Seed'], make: ['Generar', 'Generate'], any: ['Uno al azar', 'A random one'],
  seedNote: ['La misma semilla da siempre el mismo sistema.', 'The same seed always gives the same system.'], add: ['Añadir', 'Add'], pieces: ['Piezas', 'Pieces'], blank: ['Empezar de cero', 'Start from scratch'], undo: ['Deshacer', 'Undo'],
  data: ['Datos del sistema', 'System data'], zone: ['Zona habitable aproximada', 'Approximate habitable zone'], light: ['Luz de sus estrellas', 'Light from its stars'], inside: ['Mundos en la zona habitable', 'Worlds in the habitable zone'], none: ['Ninguno', 'None'],
  notes: ['Estabilidad y riesgos', 'Stability and risks'], fine: ['Sin problemas a la vista.', 'No problems in sight.'], test: ['Calcular su futuro', 'Compute its future'], testing: ['Calculando…', 'Computing…'], calm: ['nadie choca ni se escapa.', 'nothing collides or escapes.'], after: ['En', 'Over'], hit: ['choque', 'collision'], lost: ['se escapa', 'escapes'],
  files: ['Guardar y compartir', 'Save and share'], keep: ['Guardar', 'Save'], out: ['Exportar JSON', 'Export JSON'], into: ['Importar JSON', 'Import JSON'], link: ['Copiar enlace', 'Copy link'], copied: ['Enlace copiado', 'Link copied'], manual: ['Copia este enlace', 'Copy this link'], drop: ['Borrar', 'Delete'], saved: ['Tus sistemas', 'Your systems'],
  done: ['Listo', 'Done'], follow: ['Seguir', 'Follow'], remove: ['Quitar', 'Remove'], pname: ['Nombre', 'Name'], mass: ['Masa', 'Mass'], radius: ['Radio', 'Radius'], density: ['Densidad', 'Density'], gravity: ['Gravedad', 'Gravity'], escape: ['Velocidad de escape', 'Escape velocity'],
  orbit: ['Órbita', 'Orbit'], a: ['Distancia media', 'Mean distance'], e: ['Excentricidad', 'Eccentricity'], i: ['Inclinación', 'Inclination'], nu: ['Posición de partida', 'Starting position'], spin: ['Rotación', 'Rotation'], tilt: ['Inclinación del eje', 'Axial tilt'], look: ['Aspecto', 'Appearance'], colour: ['Color', 'Colour'], land: ['Color de la tierra', 'Land colour'], water: ['Color del agua', 'Water colour'],
  ring: ['Anillos', 'Rings'], ringIn: ['Borde interior', 'Inner edge'], ringOut: ['Borde exterior', 'Outer edge'], air: ['Atmósfera, frente a la Tierra', 'Atmosphere, versus Earth'], sea: ['Océanos', 'Oceans'], shape: ['Otros continentes', 'Other continents'], around: ['Gira alrededor de', 'Orbits'],
  year: ['Año', 'Year'], day: ['Día', 'Day'], turns: ['Da la vuelta en', 'Period'], temp: ['Temperatura, sin efecto invernadero', 'Temperature, no greenhouse effect'], zoneIn: ['En la zona habitable', 'In the habitable zone'], yes: ['Sí', 'Yes'], no: ['No', 'No'], locked: ['Siempre el mismo lado', 'Always the same side'],
  lum: ['Luminosidad', 'Luminosity'], surface: ['Temperatura', 'Temperature'], dry: ['Con esta temperatura el agua no sería líquida.', 'At this temperature water would not be liquid.'],
} satisfies Record<string, L>
const DOT: Record<Note['level'], string> = { bad: '#ff7a6b', warn: '#ffb84d', info: '#22d3ee' }
const ADD: readonly Kind[] = ['star', 'rock', 'gas', 'moon', 'asteroid', 'belt', 'comet']
const celsius = (k: number): L => { const v = Math.round(k - 273.15), s = v < 0 ? `−${-v}` : `${v}`; return [`${s} °C`, `${s} °C`] }

export function MakerPanel() {
  const { l } = useT()
  const def = useMaker((s) => s.def), trial = useMaker((s) => s.trial), message = useMaker((s) => s.message), saved = useMaker((s) => s.saved), past = useMaker((s) => s.undo.length)
  const [seed, setSeed] = useState<string | null>(null), [url, setUrl] = useState(''), [told, setTold] = useState(false), file = useRef<HTMLInputElement>(null)
  const { looks, notes } = useMemo(() => review(def), [def]), zone = useMemo(() => zoneOf(buildSystem({ ...def, pieces: def.pieces.filter((p) => p.kind === 'star') })), [def])
  const lum = def.pieces.reduce((t, p) => t + (p.kind === 'star' ? starLum(p.m) : 0), 0), live = def.pieces.filter((p) => looks.get(p.id)?.zone && p.kind !== 'belt' && p.kind !== 'comet' && p.kind !== 'asteroid')
  const nameOf = (id: string): string => { const p = def.pieces.find((x) => x.id === id); return p ? l(label(p)) : id }, text = seed ?? def.seed
  const share = (): void => {
    const lang = l(['es', 'en']) as 'es' | 'en', u = `${location.origin}${import.meta.env.BASE_URL}${pathOf({ kind: 'whatif', id: CREATOR }, lang)}?sistema=${packed()}`
    setUrl(u); setTold(false)
    void navigator.clipboard?.writeText(u).then(() => setTold(true)).catch(() => undefined)
  }
  // Los planetas en orden, cada uno con sus lunas detrás.
  const rows = def.pieces.filter((p) => !p.around).sort((a, b) => +(b.kind === 'star') - +(a.kind === 'star') || (a.kind === 'star' ? 0 : a.a - b.a)).flatMap((p) => [p, ...def.pieces.filter((m) => m.around === p.id).sort((a, b) => a.a - b.a)])
  return (
    <>
      <div className="flex items-center gap-1"><Word label={l(TEXT.name)} holder={l(TEXT.unnamed)} value={def.name} onSet={rename} /><IconButton icon={Undo2} label={l(TEXT.undo)} disabled={!past} onClick={undo} /></div>
      <form className="mt-3" onSubmit={(e) => { e.preventDefault(); generate(text || anySeed()); setSeed(null) }}>
        <label className="text-xs text-mist" htmlFor="seed">{l(TEXT.seed)}</label>
        <div className="mt-1 flex flex-wrap gap-1.5"><input id="seed" maxLength={40} autoComplete="off" spellCheck={false} value={text} onChange={(e) => setSeed(e.target.value)} className="min-w-[8rem] flex-1 rounded-lg border border-white/15 bg-black/25 px-2.5 py-1.5" /><button type="submit" className="chip">{l(TEXT.make)}</button><button type="button" className="chip" onClick={() => { setSeed(null); generate(anySeed()) }}><Dices size={14} />{l(TEXT.any)}</button></div>
        <p className="mt-1 text-xs text-mist">{l(TEXT.seedNote)}</p>
      </form>
      {message && <p role="status" className="mt-3 rounded-lg bg-white/8 px-3 py-2">{l(message)}</p>}
      <h3 className="mt-4 mb-1.5 text-snow/90">{l(TEXT.add)}</h3>
      <div className="flex flex-wrap gap-1.5">{ADD.map((k) => <button key={k} type="button" className="chip" onClick={() => addPiece(k)}>{l(KIND_NAME[k])}</button>)}</div>
      <h3 className="mt-4 mb-1 text-snow/90">{l(TEXT.pieces)}</h3>
      <ul>{rows.map((p) => { const x = looks.get(p.id), bad = notes.find((n) => n.level !== 'info' && n.ids.includes(p.id)); return (
        <li key={p.id}><button type="button" onClick={() => useLab.setState({ selected: p.id })} className={`flex w-full items-center gap-2 rounded-lg py-1.5 pr-2 text-left hover:bg-white/8 ${p.around ? 'pl-6' : 'pl-2'}`}>
          <span className="size-2.5 shrink-0 rounded-full" style={{ background: p.kind === 'star' ? '#ffe0a8' : p.color }} /><span className="min-w-0 flex-1 truncate">{l(label(p))}</span>
          {bad && <span className="size-2 shrink-0 rounded-full" style={{ background: DOT[bad.level] }} title={l(bad.text)} />}
          <span className={`tnum shrink-0 text-xs ${x?.zone && p.kind !== 'belt' ? 'text-[#6ee7a0]' : 'text-mist'}`}>{p.kind === 'star' ? l(unit(n2(p.m), ['soles', 'suns'])) : x ? l(celsius(x.temp)) : ''}</span>
        </button></li>) })}</ul>
      <h3 className="mt-4 mb-1.5 text-snow/90">{l(TEXT.notes)}</h3>
      {notes.length ? <ul className="space-y-1.5">{notes.map((n, i) => <li key={i} className="flex gap-2 leading-snug"><span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: DOT[n.level] }} /><span>{l(n.text)}</span></li>)}</ul> : <p className="text-mist">{l(TEXT.fine)}</p>}
      <button type="button" className="chip mt-2" disabled={trial?.running} onClick={() => void tryOut()}><FlaskConical size={14} />{l(trial?.running ? TEXT.testing : TEXT.test)}</button>
      {trial && <p role="status" className={`mt-2 rounded-lg px-3 py-2 ${trial.hits.length || trial.lost.length ? 'bg-[#ffb84d]/10 text-[#ffd79a]' : 'bg-electric/15 text-snow'}`}>{l(TEXT.after)} {l(time(trial.days))}: {trial.hits.length || trial.lost.length ? [...trial.hits.map((h) => `${l(TEXT.hit)} ${nameOf(h.a)} – ${nameOf(h.b)}`), ...trial.lost.map((x) => `${nameOf(x)} ${l(TEXT.lost)}`)].slice(0, 6).join('; ') : l(TEXT.calm)}</p>}
      <Part title={l(TEXT.data)}>
        <dl className="space-y-1.5">
          <Row label={l(TEXT.light)} value={l(unit(n2(lum), ['soles', 'suns']))} />
          {zone && <Row label={l(TEXT.zone)} value={`${l(n2(zone.near))}–${l(n2(zone.far))} ${l(['UA', 'AU'])}`} />}
          <Row label={l(TEXT.inside)} value={live.length ? String(live.length) : l(TEXT.none)} />
        </dl>
      </Part>
      <Part title={l(TEXT.files)}>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="chip" onClick={keepSystem}><Save size={14} />{l(TEXT.keep)}</button>
          {LINKS && <button type="button" className="chip" onClick={share}><Copy size={14} />{l(told ? TEXT.copied : TEXT.link)}</button>}
          <button type="button" className="chip" onClick={exportSystem}><Download size={14} />{l(TEXT.out)}</button>
          <button type="button" className="chip" onClick={() => file.current?.click()}><Upload size={14} />{l(TEXT.into)}</button>
          <button type="button" className="chip" onClick={blank}><FilePlus2 size={14} />{l(TEXT.blank)}</button>
        </div>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importSystem(f) }} />
        {url && <input readOnly aria-label={l(TEXT.manual)} value={url} onFocus={(e) => e.target.select()} className="mt-2 w-full rounded-lg border border-white/15 bg-black/25 px-2.5 py-1.5 text-xs" />}
        {saved.length > 0 && <><h4 className="mt-3 text-xs text-mist">{l(TEXT.saved)}</h4><ul>{saved.map((s, i) => <li key={i} className="flex items-center gap-1"><button type="button" className="min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-left hover:bg-white/8" onClick={() => openKept(s)}>{s.name || l(TEXT.unnamed)}</button><IconButton icon={Trash2} label={`${l(TEXT.drop)} ${s.name}`} onClick={() => forget(s)} /></li>)}</ul></>}
      </Part>
    </>
  )
}

const Slide = ({ name, value, show, min, max, step, onSet }: { name: string; value: number; show: string; min: number; max: number; step: number; onSet: (v: number) => void }) => (
  <label className="block"><span className="flex justify-between gap-3"><span className="text-mist">{name}</span><span className="tnum text-cyan">{show}</span></span><input type="range" className="mt-1 w-full" min={min} max={max} step={step} value={value} onChange={(e) => onSet(+e.target.value)} /></label>
)
const Tint = ({ name, value, onSet }: { name: string; value: string; onSet: (v: string) => void }) => <label className="flex items-center justify-between gap-3"><span className="text-mist">{name}</span><input type="color" value={value} onChange={(e) => onSet(e.target.value)} className="h-8 w-14 cursor-pointer rounded-lg border border-white/15 bg-transparent p-0.5" /></label>

export function PieceCard({ p }: { p: Piece }) {
  const { l } = useT()
  const def = useMaker((s) => s.def), focus = useLab((s) => s.focus), { looks, notes } = useMemo(() => review(def), [def])
  const x = looks.get(p.id), set = (c: Partial<Piece>): void => editPiece(p.id, c), host = def.pieces.find((q) => q.id === p.around), star = p.kind === 'star', world = p.kind === 'rock' || p.kind === 'gas' || p.kind === 'moon', solid = p.kind === 'rock' || p.kind === 'moon', firstStar = star && def.pieces.find((q) => q.kind === 'star') === p
  const body = { m: p.m * (star ? 1 : EARTH_SUN), r: star ? starRadius(p.m) * 695700 : p.r }, L0 = starLum(p.m), small = p.kind === 'comet' || p.kind === 'asteroid', kg = 5.9722e24
  // Las lunas, en miles de kilómetros.
  const k = host ? AU_KM / 1000 : 1
  const pct = (v: number): string => `${Math.round(v * 100)} %`, warm = x && Number.isFinite(x.temp) ? x.temp + 33 * Math.min(1.5, p.air) : 288
  return (
    <>
      <div className="flex items-center justify-between gap-2"><h2 className="min-w-0 truncate font-display text-lg font-medium">{l(label(p))}</h2><button type="button" className="chip" onClick={() => useLab.setState({ selected: null })}>{l(TEXT.done)}</button></div>
      <p className="text-xs text-mist">{l(KIND_NAME[p.kind])}{host ? ` · ${l(label(host))}` : ''}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {p.kind !== 'belt' && <button type="button" className="chip" aria-pressed={focus === p.id} onClick={() => approach(focus === p.id ? null : p.id)}><Crosshair size={14} />{l(TEXT.follow)}</button>}
        {(p.kind === 'rock' || p.kind === 'gas') && <button type="button" className="chip" onClick={() => addPiece('moon')}>{l(['Añadir luna', 'Add moon'])}</button>}
        <button type="button" className="chip" onClick={() => dropPiece(p.id)}><Trash2 size={14} />{l(TEXT.remove)}</button>
      </div>
      {notes.filter((n) => n.ids.includes(p.id)).map((n, i) => <p key={i} role="status" className="mt-2 flex gap-2 leading-snug"><span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: DOT[n.level] }} /><span>{l(n.text)}</span></p>)}
      <dl className="mt-3 space-y-1.5">
        {star && <><Row label={l(TEXT.lum)} value={l(unit(n2(L0), ['soles', 'suns']))} /><Row label={l(TEXT.surface)} value={l(unit(n2(starTemp(L0, starRadius(p.m))), 'K'))} /><Row label={l(TEXT.radius)} value={l(unit(n2(starRadius(p.m)), ['soles', 'suns']))} /><Row label={l(['Su zona habitable', 'Its habitable zone'])} value={`${habitable(L0).map((v) => l(n2(v))).join('–')} ${l(['UA', 'AU'])}`} /></>}
        {x && !firstStar && <Row label={l(host || star ? TEXT.turns : TEXT.year)} value={l(time(x.year))} />}
        {x && world && <Row label={l(TEXT.day)} value={x.day > 1e6 ? l(TEXT.locked) : l(time(x.day))} />}
        {x && !star && <><Row label={l(TEXT.temp)} value={l(celsius(x.temp))} /><Row label={l(TEXT.zoneIn)} value={l(x.zone ? TEXT.yes : TEXT.no)} /></>}
        {world && <><Row label={l(TEXT.gravity)} value={l(unit(n2(surfaceG(body)), 'm/s²'))} /><Row label={l(TEXT.escape)} value={l(unit(n2(escapeKms(body)), 'km/s'))} /><Row label={l(TEXT.density)} value={l(unit(n2(density(body)), 'g/cm³'))} /></>}
      </dl>
      <div className="mt-4 space-y-2">
        <div className="flex items-center gap-2"><span className="text-mist">{l(TEXT.pname)}</span><Word label={l(TEXT.pname)} holder={l(KIND_NAME[p.kind])} value={p.name} onSet={(name) => set({ name })} /></div>
        {p.kind !== 'belt' && <Num label={l(TEXT.mass)} value={small ? p.m * kg / 1e15 : p.m} suffix={small ? '10¹⁵ kg' : l(star ? ['soles', 'suns'] : ['Tierras', 'Earths'])} min={0} onSet={(v) => { const m = small ? (v * 1e15) / kg : v; set({ m, ...(world && m > 0 ? { r: Math.round(radiusFor(p.kind, m)) } : {}) }) }} />}
        {!star && p.kind !== 'belt' && <Num label={l(TEXT.radius)} value={p.r} suffix="km" min={0.1} max={1e6} onSet={(r) => set({ r })} />}
        {!star && p.kind !== 'belt' && <Num label={l(TEXT.spin)} value={p.spin} suffix="h" onSet={(spin) => set({ spin: spin || 24 })} />}
        {world && <Num label={l(TEXT.tilt)} value={p.tilt} suffix="°" min={0} max={180} onSet={(tilt) => set({ tilt })} />}
      </div>
      {!firstStar && <><h3 className="mt-4 mb-2 text-snow/90">{l(TEXT.orbit)}</h3><div className="space-y-2">
        <Num label={l(TEXT.a)} value={p.a * k} suffix={host ? l(['mil km', '10³ km']) : l(['UA', 'AU'])} min={1e-5 * k} max={5000 * k} onSet={(v) => set({ a: v / k })} />
        <Slide name={l(TEXT.e)} value={p.e} show={l(n2(p.e))} min={0} max={0.98} step={0.01} onSet={(e) => set({ e })} />
        <Slide name={l(TEXT.i)} value={p.i} show={`${l(n2(p.i))}°`} min={0} max={180} step={1} onSet={(i) => set({ i })} />
        {p.kind !== 'belt' && <Slide name={l(TEXT.nu)} value={(p.nu + 360) % 360} show={`${Math.round((p.nu + 360) % 360)}°`} min={0} max={359} step={1} onSet={(nu) => set({ nu })} />}
      </div></>}
      {!star && <><h3 className="mt-4 mb-2 text-snow/90">{l(TEXT.look)}</h3><div className="space-y-2.5">
        <Tint name={l(p.sea > 0 ? TEXT.land : TEXT.colour)} value={p.color} onSet={(color) => set({ color })} />
        {solid && <Slide name={l(TEXT.sea)} value={p.sea} show={pct(p.sea)} min={0} max={1} step={0.01} onSet={(sea) => set({ sea })} />}
        {solid && p.sea > 0 && <Tint name={l(TEXT.water)} value={p.seaColor} onSet={(seaColor) => set({ seaColor })} />}
        {solid && p.sea > 0 && (warm < 250 || warm > 372) && <p className="text-xs text-[#ffd79a]">{l(TEXT.dry)}</p>}
        {solid && <Slide name={l(TEXT.air)} value={p.air} show={pct(p.air)} min={0} max={3} step={0.05} onSet={(air) => set({ air })} />}
        {solid && <button type="button" className="chip" onClick={() => set({ seed: (p.seed + 1) % 99999 })}><Dices size={14} />{l(TEXT.shape)}</button>}
        {world && <label className="flex items-center justify-between gap-3"><span className="text-mist">{l(TEXT.ring)}</span><input type="checkbox" checked={p.ring !== null} onChange={(e) => set({ ring: e.target.checked ? [1.3, 2.2] : null })} className="size-5 accent-cyan" /></label>}
        {p.ring && <><Slide name={l(TEXT.ringIn)} value={p.ring[0]} show={l(unit(n2(p.ring[0]), ['radios', 'radii']))} min={1.05} max={2.8} step={0.05} onSet={(v) => set({ ring: [v, p.ring![1]] })} /><Slide name={l(TEXT.ringOut)} value={p.ring[1]} show={l(unit(n2(p.ring[1]), ['radios', 'radii']))} min={1.1} max={3} step={0.05} onSet={(v) => set({ ring: [p.ring![0], v] })} /></>}
      </div></>}
    </>
  )
}
