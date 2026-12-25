/** Panel de ORION: preguntas y respuestas sobre lo que se tiene delante. */
import { ArrowUp, Bot, Eraser, Mic, MicOff, Navigation, Square, Volume2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { speak } from '@/audio/audio'
import type { L } from '@/data/types'
import { askOrion, called, clearOrion, hereOf, REMOTE, suggest, useOrion, type Origin, type Turn } from '@/engine/orion'
import { openView } from '@/engine/link'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'
import { IconButton } from './common'

const FROM: Record<Origin, L> = { text: ['Respuesta escrita', 'Written answer'], data: ['Datos de ORBITA', 'ORBITA data'], ai: ['Escrita por una IA: puede equivocarse', 'Written by an AI: it can be wrong'], none: ['', ''] }
const voices = typeof speechSynthesis !== 'undefined'

export function OrionPanel() {
  const { l, lang } = useT(), { turns, deep, voice, ai, failed } = useOrion(), here = useApp(hereOf), [text, setText] = useState(''), [talking, setTalking] = useState<number | null>(null)
  const box = useRef<HTMLDivElement>(null), stop = useRef<(() => void) | null>(null), last = turns.at(-1), said = useRef(last?.answer ? last.id : 0)
  const hush = (): void => { stop.current?.(); stop.current = null; setTalking(null) }
  const read = (t: Turn): void => { hush(); if (!t.answer) return; setTalking(t.id); stop.current = speak(t.answer.text, lang, () => setTalking(null)) }
  useEffect(() => () => stop.current?.(), [])
  useEffect(() => {
    // La última pregunta queda arriba, para leer la respuesta desde el principio.
    const el = box.current, item = el?.querySelector<HTMLElement>('article:last-of-type')
    if (el && item) el.scrollTo({ top: el.scrollTop + item.getBoundingClientRect().top - el.getBoundingClientRect().top - 4, behavior: useApp.getState().reducedMotion ? 'auto' : 'smooth' })
    if (last?.answer && last.id !== said.current) { said.current = last.id; if (voice) read(last) }
    // Solo cuando llega una respuesta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last?.id, last?.answer])
  const first = useMemo(() => suggest(here, lang), [here, lang])
  const send = (q: string): void => { setText(''); hush(); void askOrion(q) }
  const asks = last ? (last.answer?.next ?? []) : first
  return (
    <>
      <header className="flex shrink-0 items-center gap-2 pt-3 pr-2 pl-4 short:pt-1">
        <Bot size={18} className="shrink-0 text-cyan" /><h2 className="flex-1 font-display text-base font-medium">ORION</h2>
        {turns.length > 0 && <IconButton icon={Eraser} label={l(['Borrar la conversación', 'Clear the conversation'])} onClick={() => { hush(); clearOrion() }} />}
        {voices && <IconButton icon={voice ? Mic : MicOff} label={l(['Leer las respuestas en voz alta', 'Read answers aloud'])} on={voice} onClick={() => { if (voice) hush(); useOrion.setState({ voice: !voice }) }} />}
      </header>
      <div role="group" aria-label={l(['Explicaciones', 'Explanations'])} className="flex shrink-0 gap-1.5 px-4 pt-1 pb-2.5 short:hidden">{([[false, ['Sencillas', 'Simple']], [true, ['Avanzadas', 'Advanced']]] as const).map(([v, n]) => <button key={String(v)} type="button" className="chip h-7 px-2.5 text-xs" aria-pressed={deep === v} onClick={() => useOrion.setState({ deep: v })}>{l(n)}</button>)}</div>
      <div ref={box} data-scroll role="log" aria-live="polite" tabIndex={0} className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain px-4 pb-3 select-text">
        {!turns.length && <p className="leading-relaxed text-pretty text-mist">{here ? l([`Pregúntame lo que quieras sobre ${called(here, 'es')} o cualquier otro lugar.`, `Ask me anything about ${called(here, 'en')} or any other place.`]) : l(['Pregúntame sobre cualquier lugar del universo. Si te acercas a un mundo, sabré que hablas de él.', 'Ask me about any place in the universe. If you get close to a world, I will know you mean it.'])}</p>}
        {turns.map((t) => (
          <article key={t.id}>
            <p className="ml-6 w-fit justify-self-end rounded-xl rounded-br-sm bg-electric/22 px-3 py-2 leading-snug">{t.question}</p>
            {t.answer ? (
              <div className="mt-2.5">
                {t.answer.text.split('\n\n').map((p, i) => <p key={i} className={`leading-relaxed text-pretty ${i ? 'mt-2' : ''}`}>{p}</p>)}
                <p className="mt-1.5 flex items-center gap-1 text-xs text-mist">{l(FROM[t.answer.from])}{voices && <button type="button" className="icon-btn -my-1.5 size-8" aria-label={talking === t.id ? l(['Parar', 'Stop']) : l(['Escuchar', 'Listen'])} onClick={() => (talking === t.id ? hush() : read(t))}>{talking === t.id ? <Square size={12} fill="currentColor" /> : <Volume2 size={14} />}</button>}</p>
                {t.answer.links.length > 0 && <div className="mt-1.5 flex flex-wrap gap-1.5">{t.answer.links.map((x) => <button key={x.name[0]} type="button" className="chip h-8 px-2.5 text-[0.8125rem]" onClick={() => void openView({ route: x.to })}><Navigation size={13} />{l(x.name)}</button>)}</div>}
              </div>
            ) : <p className="mt-2.5 text-mist">{l(['Pensando…', 'Thinking…'])}</p>}
          </article>
        ))}
        {failed && <p className="text-xs text-[#ffd08a]">{l(['La IA no ha respondido: esta respuesta es de la base local.', 'The AI did not answer: this reply comes from the local base.'])}</p>}
        {asks.length > 0 && <ul aria-label={l(['Preguntas propuestas', 'Suggested questions'])} className="border-t border-white/8 pt-2">{asks.map((q) => <li key={q}><button type="button" onClick={() => send(q)} className="w-full cursor-pointer rounded-lg px-2 py-1.5 text-left leading-snug text-[#a5f0fc] transition-colors hover:bg-white/8">{q}</button></li>)}</ul>}
      </div>
      <form className="shrink-0 border-t border-white/8 p-2.5 short:p-1.5" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send(text) }}>
        <div className="flex items-center gap-1.5 rounded-xl border border-white/14 bg-void/50 pr-1 pl-3 focus-within:border-cyan/50"><input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} aria-label={l(['Tu pregunta', 'Your question'])} placeholder={l(['Escribe tu pregunta', 'Type your question'])} className="h-10 min-w-0 flex-1 bg-transparent outline-none placeholder:text-mist" /><button type="submit" className="icon-btn text-cyan" disabled={!text.trim()} aria-label={l(['Preguntar', 'Ask'])}><ArrowUp size={18} /></button></div>
        {REMOTE ? <label className="mt-2 flex cursor-pointer items-center gap-2 px-1 text-xs text-mist"><input type="checkbox" checked={ai} onChange={(e) => useOrion.setState({ ai: e.target.checked })} />{l(['Usar la IA. Tu pregunta se envía a un servidor.', 'Use the AI. Your question is sent to a server.'])}</label>
          : <p className="mt-1.5 px-1 text-xs leading-snug text-mist short:hidden">{l(['No es una IA. Nada de lo que escribes sale de tu dispositivo.', 'This is not an AI. Nothing you type leaves your device.'])}</p>}
      </form>
    </>
  )
}
