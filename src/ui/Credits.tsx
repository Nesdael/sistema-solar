import { Fragment, type ReactNode } from 'react'
import en from '../../CREDITS.en.md?raw'
import es from '../../CREDITS.md?raw'
import { useT } from '@/i18n'

/** Formato en línea: enlaces, código, negrita y cursiva. */
function inline(s: string): ReactNode[] {
  const re = /\[([^\]]+)\]\(((?:[^()]|\([^()]*\))+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*/g
  const out: ReactNode[] = []
  let at = 0
  for (const m of s.matchAll(re)) {
    if (m.index > at) out.push(s.slice(at, m.index))
    const k = m.index
    if (m[2]) out.push(<a key={k} href={m[2]} target="_blank" rel="noreferrer" className="text-cyan underline decoration-cyan/40 underline-offset-2 hover:decoration-cyan">{m[1]}</a>)
    else if (m[3]) out.push(<code key={k} className="text-[.92em] text-snow">{m[3]}</code>)
    else if (m[4]) out.push(<strong key={k} className="font-medium text-snow">{inline(m[4])}</strong>)
    else out.push(<em key={k}>{m[5]}</em>)
    at = k + m[0].length
  }
  if (at < s.length) out.push(s.slice(at))
  return out
}

const cells = (row: string): string[] => row.split('|').slice(1, -1).map((c) => c.trim())

/** Permite partir la línea tras barras y guiones bajos, salvo dentro de enlaces. */
const breakable = (s: string): string => (s.includes('](') ? s : s.replace(/[/_]/g, '$&\u200b'))

function Block({ text }: { text: string }) {
  if (text.startsWith('# ')) return null
  if (text.startsWith('### ')) return <h4 className="mt-6 mb-2 font-display font-medium">{text.slice(4)}</h4>
  if (text.startsWith('## ')) return <h3 className="mt-9 mb-2 font-display text-lg font-medium">{text.slice(3)}</h3>
  if (text.startsWith('```')) return <pre className="my-3 border-l border-white/20 pl-4 font-sans text-xs leading-relaxed whitespace-pre-wrap text-mist">{text.split('\n').slice(1, -1).join('\n')}</pre>
  if (text.startsWith('- ')) return <ul className="my-2 space-y-1.5">{text.split('\n').map((x) => <li key={x} className="flex gap-2.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-cyan" /><span className="min-w-0">{inline(x.slice(2))}</span></li>)}</ul>
  if (text.startsWith('|')) {
    const [head, , ...rows] = text.split('\n')
    return (
      <table className="my-3 w-full text-left text-[0.8125rem]">
        <thead><tr>{cells(head!).map((c) => <th key={c} scope="col" className="border-b border-white/15 py-2 pr-4 font-medium text-snow">{c}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r}>{cells(r).map((c, i) => <td key={i} className="border-b border-white/7 py-2 pr-4 align-top">{inline(breakable(c))}</td>)}</tr>)}</tbody>
      </table>
    )
  }
  return <p className="my-2">{inline(text)}</p>
}

/** Une los bloques de código partidos por líneas en blanco. */
function blocks(md: string): string[] {
  return md.replace(/\r\n/g, '\n').split(/(```[\s\S]*?```)/).flatMap((p) => (p.startsWith('```') ? [p] : p.split(/\n{2,}/))).map((x) => x.trim()).filter(Boolean)
}

/** Muestra CREDITS.md tal cual, para que haya una única fuente. */
export default function Credits() {
  const { lang } = useT()
  return <div className="leading-relaxed text-snow/80 select-text">{blocks(lang === 'es' ? es : en).map((b, i) => <Fragment key={i}><Block text={b} /></Fragment>)}</div>
}
