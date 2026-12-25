/** Academia ORBITA: cursos, retos, misiones, logros y progreso, a pantalla completa. */
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Eye, Lock, Star, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BADGES, QUESTS_ED, RANKS, RIDDLES, type Goal } from '@/data/academy'
import { COURSES, GRADES, type Art, type Course, type Grade, type Step } from '@/data/courses'
import { getBody } from '@/data'
import { ENCOUNTERS } from '@/data/encounters'
import type { L } from '@/data/types'
import { advance, answer, count, isFind, levelOf, needFor, nextStep, questionsOf, resetAcademy, restartCourse, runOf, useAcademy, usePrizes } from '@/engine/academy'
import { playEncounter } from '@/engine/actions'
import { openView } from '@/engine/link'
import { routeName, type Route } from '@/engine/routes'
import { sfx } from '@/audio/audio'
import { useT } from '@/i18n'
import { useApp, type Lang } from '@/store/useApp'
import { ART, paint } from './academyArt'
import { BADGE_ICON } from './AcademyHud'
import { BodyIcon, IconButton, Toggle } from './common'
import { km, num } from './format'

type Tab = 'courses' | 'riddles' | 'quests' | 'badges' | 'progress'
const TABS: readonly { id: Tab; name: L }[] = [{ id: 'courses', name: ['Cursos', 'Courses'] }, { id: 'riddles', name: ['Retos', 'Challenges'] }, { id: 'quests', name: ['Misiones', 'Missions'] }, { id: 'badges', name: ['Logros', 'Badges'] }, { id: 'progress', name: ['Progreso', 'Progress'] }]
const ORDER: readonly Grade[] = ['beginner', 'middle', 'advanced']
/** Se conserva al salir a ver algo en 3D y volver. */
let kept: Tab = 'courses'
const close = (): void => useApp.setState({ academy: null })
const open = (id: string): void => useApp.setState({ academy: id })
const visit = (to: Route): void => void openView({ route: to })
function goTo(go: NonNullable<Goal['go']>): void {
  if (typeof go === 'object') { visit(go); return }
  close()
  if (go === 'jump') useApp.setState({ drawer: 'lab', lab: 'jump', menuOpen: true })
  else if (go === 'events') useApp.setState({ drawer: 'events', menuOpen: true })
  else playEncounter('apophis')
}

export default function Academy() {
  const id = useApp((s) => s.academy), course = COURSES.find((c) => c.id === id)
  useEffect(() => { usePrizes.setState({ back: null }) }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent): void => { if (e.key === 'Escape') { if (useApp.getState().academy) open(''); else close() } }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])
  return (
    <div role="main" className="fixed inset-0 z-30 flex flex-col bg-void text-[0.875rem]" style={{ backgroundImage: 'radial-gradient(90% 60% at 75% -10%, rgb(37 99 235 / .2), transparent), radial-gradient(60% 50% at 5% 105%, rgb(139 92 246 / .12), transparent)' }}>
      {course ? <Lesson key={course.id} course={course} /> : <Home />}
    </div>
  )
}

function Home() {
  const { l } = useT(), [tab, setTab] = useState<Tab>(kept)
  const pick = (t: Tab): void => { kept = t; setTab(t) }
  return (
    <>
      <header className="shrink-0 border-b border-white/8 px-3 pt-3 min-[900px]:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-1.5"><IconButton icon={ArrowLeft} label={l(['Volver al universo', 'Back to the universe'])} onClick={close} /><h1 className="font-display text-lg font-medium">{l(['Academia ORBITA', 'ORBITA Academy'])}</h1></div>
          <Rank />
        </div>
        <div role="tablist" className="mx-auto mt-2 flex max-w-5xl gap-1 overflow-x-auto [scrollbar-width:none]">{TABS.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={(e) => { pick(t.id); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' }) }} className={`shrink-0 cursor-pointer border-b-2 px-3 py-2.5 transition-colors max-sm:px-2 ${tab === t.id ? 'border-cyan text-snow' : 'border-transparent text-mist hover:text-snow'}`}>{l(t.name)}</button>)}</div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-5 pb-[max(28px,env(safe-area-inset-bottom))] min-[900px]:px-6"><div className="mx-auto max-w-5xl">{tab === 'courses' ? <Courses /> : tab === 'riddles' ? <Riddles /> : tab === 'quests' ? <Quests /> : tab === 'badges' ? <Badges /> : <Progress />}</div></div>
    </>
  )
}
function Rank() {
  const { l, lang } = useT(), xp = useAcademy((s) => s.xp), n = levelOf(xp), last = n >= RANKS.length, from = needFor(n), to = needFor(n + 1), f = last ? 1 : (xp - from) / (to - from)
  return (
    <div className="ml-auto flex items-center gap-3 max-sm:ml-0 max-sm:w-full">
      <span className="grid size-9 shrink-0 place-items-center rounded-full border border-cyan/50 bg-cyan/10 font-display font-medium text-[#a5f0fc]">{n}</span>
      <div className="w-52 max-sm:flex-1"><p className="flex justify-between gap-3 text-xs"><span>{l(RANKS[n - 1]!)}</span><span className="tnum text-mist">{last ? num(xp, lang) : `${num(xp, lang)} / ${num(to, lang)}`} XP</span></p><Meter value={f} label={l(['Experiencia', 'Experience'])} /></div>
    </div>
  )
}
const Meter = ({ value, label, color = 'var(--color-cyan)' }: { value: number; label: string; color?: string }): ReactNode => <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${value * 100}%`, background: color }} /></div>
const Head = ({ grade }: { grade: Grade }): ReactNode => { const { l } = useT(), g = GRADES[grade]; return <h2 className="mb-2.5 flex items-baseline gap-2.5"><i aria-hidden className="size-2 shrink-0 self-center rounded-full" style={{ background: g.color }} /><span className="font-display text-base font-medium">{l(g.name)}</span><span className="text-xs text-mist">{l(g.note)}</span></h2> }

function Courses() {
  const { l } = useT(), runs = useAcademy((s) => s.runs)
  return (
    <div className="grid gap-x-5 gap-y-7 min-[820px]:grid-cols-3">
      {ORDER.map((g) => (
        <section key={g}><Head grade={g} />
          <ul className="space-y-2.5">{COURSES.filter((c) => c.grade === g).map((c) => {
            const r = runs[c.id], ended = r?.best !== undefined, going = !!r && r.step > 0 && r.step < c.steps.length
            return (
              <li key={c.id}><button type="button" onClick={() => open(c.id)} className="glass w-full cursor-pointer rounded-xl p-4 text-left transition-colors hover:border-cyan/40">
                <span className="flex items-start justify-between gap-2"><span className="font-display text-[0.9375rem] font-medium">{l(c.name)}</span>{ended && <span className="flex shrink-0 items-center gap-1 text-xs text-[#6ee7b7]"><Check size={14} />{Math.round(r.best! * questionsOf(c.id))}/{questionsOf(c.id)}</span>}</span>
                <span className="mt-1 block leading-relaxed text-mist">{l(c.text)}</span>
                {going ? <Meter value={r.step / c.steps.length} label={l(c.name)} color={GRADES[g].color} /> : <span className="mt-2 block text-xs" style={{ color: GRADES[g].color }}>{ended ? l(['Repasar', 'Review']) : l(['Empezar', 'Start'])}</span>}
              </button></li>)
          })}</ul>
        </section>
      ))}
    </div>
  )
}
function Riddles() {
  const { l } = useT(), marks = useAcademy((s) => s.marks), on = useAcademy((s) => s.riddle)
  const start = (id: string): void => { useAcademy.setState({ riddle: id }); sfx('select'); close() }
  return (
    <>
      <p className="mb-5 max-w-2xl leading-relaxed text-mist">{l(['Lee la pista, vuelve al universo y encuentra de qué se habla. La pista te acompaña mientras buscas.', 'Read the clue, go back to the universe and find what it is about. The clue stays with you while you search.'])}</p>
      <div className="grid gap-x-5 gap-y-7 min-[820px]:grid-cols-3">{ORDER.map((g) => (
        <section key={g}><Head grade={g} />
          <ul className="space-y-2.5">{RIDDLES.filter((r) => r.grade === g).map((r) => { const ok = !!marks[`riddle:${r.id}`]; return (
            <li key={r.id} className={`glass rounded-xl p-4 ${on === r.id ? 'border-cyan/50' : ''}`}>
              <p className="leading-relaxed text-pretty">{l(r.clue)}</p>
              {ok ? <p className="mt-2 flex gap-1.5 leading-relaxed text-[#6ee7b7]"><Check size={16} className="mt-0.5 shrink-0" />{l(r.answer)}</p>
                : on === r.id ? <div className="mt-2.5 flex gap-2"><button type="button" className="chip chip-primary h-8 px-3" onClick={close}>{l(['Seguir buscando', 'Keep searching'])}</button><button type="button" className="chip h-8 px-3" onClick={() => useAcademy.setState({ riddle: null })}>{l(['Dejarlo', 'Give up'])}</button></div>
                : <button type="button" className="chip mt-2.5 h-8 px-3" onClick={() => start(r.id)}>{l(['Buscar', 'Search'])}</button>}
            </li>) })}</ul>
        </section>))}</div>
    </>
  )
}
function Quests() {
  const { l } = useT(), marks = useAcademy((s) => s.marks)
  return (
    <div className="grid gap-4 min-[820px]:grid-cols-2">{QUESTS_ED.map((q) => { const f = advance(marks, q.goals), all = f >= 1; return (
      <section key={q.id} className="glass rounded-xl p-4">
        <h2 className="flex items-center justify-between gap-3"><span className="font-display text-base font-medium">{l(q.name)}</span><span className="shrink-0 text-xs" style={{ color: all ? '#6ee7b7' : GRADES[q.grade].color }}>{all ? l(['Completada', 'Complete']) : l(GRADES[q.grade].name)}</span></h2>
        <p className="mt-1 text-mist">{l(q.text)}</p><Meter value={f} label={l(q.name)} color={all ? '#6ee7b7' : GRADES[q.grade].color} />
        <ul className="mt-2.5 space-y-1">{q.goals.map((g) => { const n = count(marks, g), ok = n >= g.need; return (
          <li key={g.name[0]} className="flex min-h-9 items-center gap-2.5"><span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-full border ${ok ? 'border-[#6ee7b7] text-[#6ee7b7]' : 'border-white/25'}`}>{ok && <Check size={13} />}</span><span className={`flex-1 leading-snug ${ok ? 'text-mist' : ''}`}>{l(g.name)}{g.need > 1 && <span className="tnum text-mist"> · {n}/{g.need}</span>}{ok && <span className="sr-only"> ({l(['hecho', 'done'])})</span>}</span>
            {!ok && g.go && <button type="button" className="chip h-8 shrink-0 px-3" aria-label={`${l(['Ir', 'Go'])}: ${l(g.name)}`} onClick={() => goTo(g.go!)}>{l(['Ir', 'Go'])}</button>}</li>) })}</ul>
      </section>) })}</div>
  )
}
function Badges() {
  const { l, lang } = useT(), { badges, marks } = useAcademy(), won = Object.keys(badges).length
  return (
    <>
      <p className="mb-5 text-mist">{l([`Tienes ${won} de ${BADGES.length}.`, `You have ${won} of ${BADGES.length}.`])}</p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(230px,100%),1fr))] gap-x-5 gap-y-6">{BADGES.map((b) => { const at = badges[b.id], I = BADGE_ICON[b.icon], f = advance(marks, b.goals), main = b.goals.length === 1 ? b.goals[0]! : null; return (
        <li key={b.id} className="flex gap-3.5">
          <Medal on={!!at}><I size={22} strokeWidth={1.6} /></Medal>
          <div className="min-w-0 flex-1"><h2 className={`font-medium leading-snug ${at ? '' : 'text-mist'}`}>{l(b.name)}</h2><p className="mt-0.5 text-[0.8125rem] leading-snug text-mist">{l(b.text)}</p>
            {at ? <p className="mt-1 text-xs text-[#ffd08a]">{new Date(at).toLocaleDateString(lang === 'es' ? 'es' : 'en', { day: 'numeric', month: 'long', year: 'numeric' })}</p> : <div className="flex items-center gap-2"><div className="flex-1"><Meter value={f} label={l(b.name)} color="#94a3b8" /></div><span className="tnum mt-1 text-xs text-mist">{main && main.need > 1 ? `${count(marks, main)}/${main.need}` : `${Math.floor(f * 100)} %`}</span></div>}</div>
        </li>) })}</ul>
    </>
  )
}
const Medal = ({ on, children }: { on: boolean; children: ReactNode }): ReactNode => <span aria-hidden className={`grid size-13 shrink-0 place-items-center rounded-full border ${on ? 'border-[#ffd08a]/70 text-[#ffd98f]' : 'border-white/12 text-white/30'}`} style={on ? { background: 'radial-gradient(circle at 35% 25%, rgb(255 208 138 / .32), rgb(120 72 20 / .22) 70%)', boxShadow: '0 0 22px rgb(255 190 100 / .18)' } : { background: 'rgb(148 163 184 / .05)' }}>{on ? children : <Lock size={17} strokeWidth={1.6} />}</span>

/** De qué trata un descubrimiento y cómo volver a verlo. */
function place(key: string): { name: L; to?: Route } | null {
  const [k, id = ''] = key.split(/:(.*)/) as [string, string?]
  if (k === 'flyby') return id in ENCOUNTERS ? { name: ENCOUNTERS[id as keyof typeof ENCOUNTERS].name } : null
  const to: Route | null = k === 'body' ? { kind: 'body', id } : k === 'deep' ? (id.startsWith('exo-') ? { kind: 'exo', id: id.slice(4) } : { kind: 'deep', id }) : k === 'mission' ? { kind: 'mission', id, step: 0 } as Route : k === 'region' ? { kind: 'region', id, step: 0 } as Route : k === 'walk' ? { kind: 'walk', id } as Route : k === 'sim' ? { kind: 'whatif', id } as Route : k === 'topic' ? { kind: 'beyond', id } as Route : k === 'level' ? { kind: 'level', id } as Route : k === 'life' ? { kind: 'life' } : k === 'history' ? { kind: 'history' } : null
  const name = to && routeName(to)
  return to && name ? { name: [name[0]!, name[1]!], to } : null
}
function Progress() {
  const { l, lang } = useT(), s = useAcademy(), favorites = useApp((x) => x.favorites), [all, setAll] = useState(false), [sure, setSure] = useState(false)
  const finds = Object.entries(s.marks).filter(([k]) => isFind(k)).sort((a, b) => b[1] - a[1]), bodies = finds.filter(([k]) => k.startsWith('body:')).length, deep = finds.filter(([k]) => k.startsWith('deep:')).length, ended = Object.values(s.runs).filter((r) => r.best !== undefined).length, h = s.seconds / 3600
  const rows: [L, string][] = [
    [['Descubrimientos', 'Discoveries'], num(finds.length, lang)], [['Mundos del sistema solar', 'Solar system worlds'], num(bodies, lang)], [['Lugares más lejanos', 'Places farther out'], num(deep, lang)], [['Cursos terminados', 'Courses finished'], `${ended} / ${COURSES.length}`],
    [['Preguntas acertadas', 'Questions right'], s.answers ? `${s.right} / ${s.answers}` : '–'], [['Viajes', 'Trips'], num(s.trips, lang)], [['Distancia viajada', 'Distance travelled'], s.km ? far(s.km, lang) : '–'], [['Tiempo explorando', 'Time exploring'], h < 1 ? `${Math.round(h * 60)} min` : `${num(+h.toFixed(1), lang)} h`],
  ]
  return (
    <div className="grid gap-x-10 gap-y-7 min-[820px]:grid-cols-2">
      <section>
        <h2 className="font-display text-base font-medium">{l(['Estadísticas', 'Statistics'])}</h2>
        <dl className="mt-2">{rows.map(([n, v]) => <div key={n[0]} className="flex items-baseline justify-between gap-4 border-b border-white/6 py-2"><dt className="text-mist">{l(n)}</dt><dd className="tnum font-medium">{v}</dd></div>)}</dl>
        <h2 className="mt-7 font-display text-base font-medium">{l(['Favoritos', 'Favorites'])}</h2>
        {favorites.length ? <ul className="mt-2.5 flex flex-wrap gap-2">{favorites.map((id) => <li key={id}><button type="button" className="chip" onClick={() => visit({ kind: 'body', id })}><BodyIcon id={id} size={20} />{l(getBody(id).name)}</button></li>)}</ul> : <p className="mt-2 flex gap-2 leading-relaxed text-mist"><Star size={16} className="mt-0.5 shrink-0" />{l(['Pulsa la estrella de una ficha para guardar ese mundo aquí.', 'Press the star on a card to keep that world here.'])}</p>}
        <div className="mt-7 border-t border-white/8 pt-3">
          <Toggle label={l(['Avisar al ganar algo', 'Tell me when I earn something'])} on={!s.quiet} onChange={(v) => useAcademy.setState({ quiet: !v })} />
          <p className="mt-2 leading-relaxed text-mist">{l(['Tu progreso solo se guarda en este dispositivo.', 'Your progress is only stored on this device.'])}</p>
          {sure ? <div className="mt-2.5 flex flex-wrap items-center gap-2"><span>{l(['¿Borrar todo tu progreso?', 'Erase all your progress?'])}</span><button type="button" className="chip h-8 border-[#f87171]/50 px-3 text-[#fca5a5]" onClick={() => { resetAcademy(); setSure(false) }}>{l(['Borrar', 'Erase'])}</button><button type="button" className="chip h-8 px-3" onClick={() => setSure(false)}>{l(['Cancelar', 'Cancel'])}</button></div>
            : <button type="button" className="chip mt-2.5 h-8 px-3" onClick={() => setSure(true)}>{l(['Empezar de cero', 'Start over'])}</button>}
        </div>
      </section>
      <section>
        <h2 className="font-display text-base font-medium">{l(['Historial de descubrimientos', 'Discovery history'])}</h2>
        {!finds.length && <p className="mt-2 leading-relaxed text-mist">{l(['Aquí aparecerá, con su fecha, lo que visites por primera vez.', 'What you visit for the first time will appear here, with its date.'])}</p>}
        <ul className="mt-2">{(all ? finds : finds.slice(0, 14)).map(([k, at]) => { const p = place(k); if (!p) return null; const inner = <><span className="min-w-0 flex-1 truncate">{l(p.name)}</span><time className="tnum shrink-0 text-xs text-mist">{new Date(at).toLocaleDateString(lang === 'es' ? 'es' : 'en', { day: 'numeric', month: 'short', year: 'numeric' })}</time></>; return <li key={k} className="border-b border-white/6">{p.to ? <button type="button" onClick={() => visit(p.to!)} className="flex min-h-9 w-full cursor-pointer items-center gap-3 py-1.5 text-left transition-colors hover:text-[#a5f0fc]">{inner}</button> : <span className="flex min-h-9 items-center gap-3 py-1.5">{inner}</span>}</li> })}</ul>
        {finds.length > 14 && !all && <button type="button" className="chip mt-3 h-8 px-3" onClick={() => setAll(true)}>{l([`Ver los ${finds.length}`, `See all ${finds.length}`])}</button>}
      </section>
    </div>
  )
}
/** Distancias acumuladas: en años luz cuando los kilómetros dejan de decir algo. */
const far = (v: number, lang: Lang): string => { const ly = v / 9.4607e12; return ly < 0.1 ? km(v, lang) : ly < 1e6 ? `${num(+ly.toPrecision(3), lang)} ${lang === 'es' ? 'años luz' : 'light-years'}` : `${num(+(ly / 1e6).toPrecision(3), lang)} ${lang === 'es' ? 'millones de años luz' : 'million light-years'}` }

/* ---------- Lecciones ---------- */
function Lesson({ course }: { course: Course }) {
  const { l } = useT(), run = useAcademy((s) => s.runs[course.id]), step = run?.step ?? 0, end = step >= course.steps.length, st = course.steps[step], body = useRef<HTMLDivElement>(null)
  useEffect(() => { body.current?.scrollTo({ top: 0 }) }, [step])
  return (
    <>
      <header className="shrink-0 px-3 pt-3 min-[900px]:px-6"><div className="mx-auto flex max-w-3xl items-center gap-2">
        <IconButton icon={ArrowLeft} label={l(['Volver a los cursos', 'Back to the courses'])} onClick={() => open('')} /><h1 className="truncate font-display text-[0.9375rem] font-medium">{l(course.name)}</h1>
        <ol aria-label={l(['Pasos', 'Steps'])} className="ml-auto flex shrink-0 gap-1.5">{course.steps.map((_, i) => <li key={i} aria-current={i === step ? 'step' : undefined} className="h-1.5 w-6 rounded-full transition-colors max-sm:w-3.5" style={{ background: i < step ? GRADES[course.grade].color : i === step ? '#f8fafc' : 'rgb(255 255 255 / .14)' }}><span className="sr-only">{i + 1}</span></li>)}</ol>
      </div></header>
      <div ref={body} className="min-h-0 flex-1 overflow-y-auto px-4 pt-6 pb-[max(28px,env(safe-area-inset-bottom))] min-[900px]:px-6 min-[900px]:pt-10 [@media(max-height:500px)]:pt-3">
        <motion.div key={step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="mx-auto max-w-2xl">{end || !st ? <End course={course} /> : <StepView id={course.id} step={st} answered={(run?.asked ?? 0) > step} />}</motion.div>
      </div>
    </>
  )
}
const Next = ({ id }: { id: string }): ReactNode => { const { l } = useT(); return <button type="button" autoFocus className="chip chip-primary h-11 px-5" onClick={() => { nextStep(id); sfx('select') }}>{l(['Seguir', 'Continue'])}<ArrowRight size={17} /></button> }
function StepView({ id, step, answered }: { id: string; step: Step; answered: boolean }) {
  const { l } = useT()
  if (step.k === 'read') return (
    <article>
      <h2 className="font-display text-2xl font-medium text-balance">{l(step.title)}</h2>
      {step.art && <Picture art={step.art} />}
      <p className="mt-4 text-base leading-relaxed text-pretty">{l(step.text)}</p>
      <div className="mt-6 flex flex-wrap gap-2.5"><Next id={id} />{step.see && <button type="button" className="chip h-11 px-5" onClick={() => { usePrizes.setState({ back: id }); visit(step.see!.to) }}><Eye size={17} />{l(step.see.name)}</button>}</div>
    </article>
  )
  return (
    <article><h2 className="font-display text-xl leading-snug font-medium text-balance">{l(step.q)}</h2>
      {step.k === 'quiz' ? <Quiz id={id} step={step} was={answered} /> : step.k === 'order' ? <Sort id={id} step={step} was={answered} /> : <Guess id={id} step={step} was={answered} />}
    </article>
  )
}
/** Lo que se dice después de contestar. `ok` nulo: ya se había contestado antes. */
function Verdict({ id, ok, why }: { id: string; ok: boolean | null; why: L }) {
  const { l } = useT()
  return (
    <motion.div role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
      {ok !== null && <p className={`flex items-center gap-2 font-display text-lg font-medium ${ok ? 'text-[#6ee7b7]' : 'text-[#fca5a5]'}`}>{ok ? <Check size={20} /> : <X size={20} />}{ok ? l(['¡Correcto!', 'Correct!']) : l(['No es eso', 'Not quite'])}</p>}
      <p className="mt-1.5 mb-5 text-base leading-relaxed text-pretty">{l(why)}</p><Next id={id} />
    </motion.div>
  )
}
const mix = (n: number): number[] => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!] } return a }
const say = (id: string, ok: boolean): boolean => { answer(id, ok); sfx(ok ? 'select' : 'back'); return ok }
function Quiz({ id, step, was }: { id: string; step: Extract<Step, { k: 'quiz' }>; was: boolean }) {
  const { l } = useT(), [order] = useState(() => mix(step.options.length)), [pick, setPick] = useState<number | null>(was ? -1 : null), done = pick !== null
  return (
    <>
      <ul className="mt-5 grid gap-2.5">{order.map((i) => { const good = done && i === 0, bad = pick === i && i !== 0; return <li key={i}><button type="button" disabled={done} onClick={() => { setPick(i); say(id, i === 0) }} className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-base transition-colors disabled:opacity-100 ${good ? 'border-[#34d399]/60 bg-[#34d399]/12' : bad ? 'border-[#f87171]/60 bg-[#f87171]/10' : done ? 'border-white/8 text-mist' : 'cursor-pointer border-white/14 bg-white/3 hover:border-cyan/50 hover:bg-cyan/8'}`}><span className="flex-1">{l(step.options[i]!)}</span>{good && <Check size={18} className="text-[#6ee7b7]" />}{bad && <X size={18} className="text-[#fca5a5]" />}</button></li> })}</ul>
      {done && <Verdict id={id} ok={pick === -1 ? null : pick === 0} why={step.why} />}
    </>
  )
}
function Sort({ id, step, was }: { id: string; step: Extract<Step, { k: 'order' }>; was: boolean }) {
  const { l } = useT(), n = step.items.length, [order] = useState(() => { let m = mix(n); while (m.every((x, i) => x === i)) m = mix(n); return m }), [put, setPut] = useState<number[]>([]), [ok, setOk] = useState<boolean | null>(null), done = was || ok !== null
  const shown = done ? step.items.map((_, i) => i) : order
  return (
    <>
      <p className="mt-2 text-mist">{done ? l(['El orden correcto:', 'The correct order:']) : l(['Tócalos en orden. Toca otra vez para quitar uno.', 'Tap them in order. Tap again to remove one.'])}</p>
      <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">{shown.map((i) => { const at = done ? i : put.indexOf(i); return <li key={i}><button type="button" disabled={done} aria-pressed={at >= 0} onClick={() => { const next = put.includes(i) ? put.filter((x) => x !== i) : [...put, i]; setPut(next); sfx('select'); if (next.length === n) setOk(say(id, next.every((x, k) => x === k))) }} className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-base transition-colors disabled:opacity-100 ${done ? 'border-white/12' : 'cursor-pointer border-white/14 bg-white/3 hover:border-cyan/50'} ${at >= 0 && !done ? 'border-cyan/50 bg-cyan/10' : ''}`}><span className="tnum grid size-7 shrink-0 place-items-center rounded-full border border-white/20 text-sm">{at >= 0 ? at + 1 : ''}</span>{l(step.items[i]!)}</button></li> })}</ul>
      {done && <Verdict id={id} ok={ok} why={step.why} />}
    </>
  )
}
function Guess({ id, step, was }: { id: string; step: Extract<Step, { k: 'guess' }>; was: boolean }) {
  const { l, lang } = useT(), { min, max, log } = step, at = (f: number): number => (log ? min * (max / min) ** f : min + (max - min) * f), of = (v: number): number => (log ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min))
  const [f, setF] = useState(0.5), [ok, setOk] = useState<boolean | null>(null), done = was || ok !== null, v = +at(f).toPrecision(2), txt = (x: number): string => `${num(x, lang, 5)} ${l(step.unit)}`
  return (
    <>
      <p className="mt-6 text-center font-display text-3xl font-medium tnum">{txt(v)}</p>
      <div className="relative mt-4"><input type="range" min={0} max={1} step={0.005} value={f} disabled={done} aria-label={l(step.q)} aria-valuetext={txt(v)} onChange={(e) => setF(+e.target.value)} className="w-full" />
        {done && <span aria-hidden className="absolute -top-1 h-7 w-0.5 rounded bg-[#6ee7b7]" style={{ left: `calc(8px + (100% - 16px) * ${of(step.answer)})` }} />}</div>
      <p className="flex justify-between text-xs text-mist"><span>{txt(min)}</span><span>{txt(max)}</span></p>
      {done ? <Verdict id={id} ok={ok} why={step.why} /> : <button type="button" className="chip chip-primary mt-6 h-11 px-5" onClick={() => setOk(say(id, Math.max(v / step.answer, step.answer / v) <= step.within))}>{l(['Comprobar', 'Check'])}</button>}
    </>
  )
}
function End({ course }: { course: Course }) {
  const { l } = useT(), r = runOf(course.id), n = questionsOf(course.id), next = COURSES.slice(COURSES.indexOf(course) + 1).find((c) => runOf(c.id).best === undefined) ?? COURSES.find((c) => runOf(c.id).best === undefined)
  return (
    <div className="pt-4 text-center">
      <p className="font-display text-5xl font-medium tnum">{r.right}<span className="text-mist">/{n}</span></p>
      <h2 className="mt-3 font-display text-xl font-medium">{r.right === n ? l(['¡Todo bien! Curso perfecto.', 'All correct! A perfect course.']) : l(['Curso terminado', 'Course finished'])}</h2>
      <p className="mt-2 text-base text-mist">{r.right === n ? l(course.name) : l(['Puedes repetirlo cuando quieras para mejorar la nota.', 'You can repeat it whenever you like to improve your score.'])}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        {next && <button type="button" className="chip chip-primary h-11 px-5" onClick={() => open(next.id)}>{l(['Siguiente', 'Next'])}: {l(next.name)}<ArrowRight size={17} /></button>}
        <button type="button" className="chip h-11 px-5" onClick={() => restartCourse(course.id)}>{l(['Repetir', 'Repeat'])}</button><button type="button" className="chip h-11 px-5" onClick={() => open('')}>{l(['Todos los cursos', 'All courses'])}</button>
      </div>
    </div>
  )
}
/** El dibujo de una lección, con su mando. */
function Picture({ art }: { art: Art }) {
  const { l, lang } = useT(), a = ART[art], [v, setV] = useState(a.start), ref = useRef<HTMLCanvasElement>(null), now = useRef({ v, lang })
  useEffect(() => { now.current = { v, lang } }, [v, lang])
  useEffect(() => {
    const el = ref.current!, c = el.getContext('2d')!, calm = useApp.getState().reducedMotion
    let frame = 0, w = 0, h = 0
    const fit = (): void => { const k = Math.min(2, devicePixelRatio); w = el.clientWidth; h = el.clientHeight; el.width = w * k; el.height = h * k; c.setTransform(k, 0, 0, k, 0, 0) }
    const watch = new ResizeObserver(fit)
    watch.observe(el); fit()
    const loop = (t: number): void => { frame = requestAnimationFrame(loop); if (w) paint(art, c, w, h, now.current.v, calm ? 3 : t / 1000, now.current.lang === 'es' ? 0 : 1) }
    frame = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(frame); watch.disconnect() }
  }, [art])
  const text = a.say(v, lang)
  return (
    <figure className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-[#050a16]">
      <canvas ref={ref} role="img" aria-label={`${l(a.label)}: ${text}`} className="block h-[clamp(190px,36dvh,300px)] w-full" />
      <label className="block border-t border-white/8 px-4 pt-2.5 pb-2"><span className="flex flex-wrap justify-between gap-x-3"><span className="text-mist">{l(a.label)}</span><span className="tnum">{text}</span></span><input type="range" min={a.min} max={a.max} step={a.step} value={v} aria-valuetext={text} onChange={(e) => setV(+e.target.value)} className="w-full" /></label>
    </figure>
  )
}
