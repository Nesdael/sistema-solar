/** Lo que la Academia enseña sobre las demás pantallas: premios, la pista del reto y la vuelta al curso. */
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, BookOpen, CircleDashed, Disc, Eclipse, Flag, GraduationCap, Hammer, History, Infinity as Endless, Magnet, Moon, Orbit, Rocket, Search, Sparkle, Sparkles, Star, Sun, TrendingUp, X, Zap, type LucideIcon } from 'lucide-react'
import { useEffect } from 'react'
import { BADGES, RIDDLES, type IconName } from '@/data/academy'
import { COURSES } from '@/data/courses'
import { sfx } from '@/audio/audio'
import { dropPrize, useAcademy, usePrizes, type Prize } from '@/engine/academy'
import { openView } from '@/engine/link'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'

export const BADGE_ICON: Record<IconName, LucideIcon> = { rocket: Rocket, moon: Moon, planet: Orbit, sun: Sun, star: Star, galaxy: Sparkles, eclipse: Eclipse, gravity: Magnet, comet: Sparkle, burst: Zap, hole: Disc, tools: Hammer, cosmos: Endless, book: BookOpen, cap: GraduationCap, flag: Flag, search: Search, history: History }
const iconOf = (p: Prize): LucideIcon => (p.kind === 'badge' ? BADGE_ICON[BADGES.find((b) => b.id === p.id)!.icon] : p.kind === 'quest' ? Flag : p.kind === 'riddle' ? Search : p.kind === 'level' ? TrendingUp : CircleDashed)

export function AcademyHud() {
  const { l } = useT(), prize = usePrizes((s) => s.list[0]), back = usePrizes((s) => s.back), riddle = useAcademy((s) => RIDDLES.find((r) => r.id === s.riddle)), inside = useApp((s) => s.academy !== null)
  const hidden = useApp((s) => s.clean || s.photo || s.cine !== null || s.tour !== null || s.travel !== null || s.modal !== null || s.searchOpen)
  const course = COURSES.find((c) => c.id === back)
  useEffect(() => {
    if (!prize || hidden) return
    sfx('open')
    const id = setTimeout(dropPrize, 5000)
    return () => clearTimeout(id)
  }, [prize, hidden])
  if (hidden) return null
  const I = prize && iconOf(prize)
  return (
    <div className={`pointer-events-none fixed inset-x-0 z-40 flex flex-col items-center gap-2 px-3 ${inside ? 'bottom-[max(16px,env(safe-area-inset-bottom))]' : 'top-30 min-[900px]:top-21'}`}>
      {!inside && (course ? (
        <div className="glass pointer-events-auto flex max-w-full items-center rounded-xl p-0.5"><button type="button" className="flex h-9 min-w-0 cursor-pointer items-center gap-2 rounded-lg px-3 hover:bg-white/6" onClick={() => void openView({ route: { kind: 'academy', id: course.id } })}><ArrowLeft size={16} className="shrink-0" /><span className="truncate">{l(['Volver al curso', 'Back to the course'])}: {l(course.name)}</span></button><button type="button" className="icon-btn" aria-label={l(['Quitar', 'Dismiss'])} onClick={() => usePrizes.setState({ back: null })}><X size={16} /></button></div>
      ) : riddle && (
        <div className="glass pointer-events-auto flex max-w-[min(440px,100%)] max-[640px]:max-w-[calc(100%-3.75rem)] max-[640px]:self-end items-center gap-2.5 rounded-xl py-1 pr-1 pl-3.5"><Search size={16} className="shrink-0 text-cyan" /><p className="py-1 text-[0.8125rem] leading-snug text-pretty">{l(riddle.clue)}</p><button type="button" className="icon-btn" aria-label={l(['Dejar el reto', 'Give up the challenge'])} onClick={() => useAcademy.setState({ riddle: null })}><X size={16} /></button></div>
      ))}
      <div role="status"><AnimatePresence mode="wait">{prize && I && (
        <motion.div key={`${prize.kind}${prize.id}`} initial={{ opacity: 0, y: inside ? 14 : -14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.3 }} className="glass pointer-events-auto flex max-w-[380px] items-center gap-3 rounded-2xl p-3 pr-2" style={{ borderColor: 'rgb(255 208 138 / .4)' }}>
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full border border-[#ffd08a]/60 text-[#ffd98f]" style={{ background: 'radial-gradient(circle at 35% 25%, rgb(255 208 138 / .32), rgb(120 72 20 / .22) 70%)' }}><I size={19} strokeWidth={1.7} /></span>
          <div className="min-w-0 flex-1"><p className="font-display font-medium">{l(prize.title)}</p><p className="text-[0.8125rem] leading-snug text-mist">{l(prize.text)}</p></div>
          {prize.xp > 0 && <span className="tnum shrink-0 text-xs text-[#ffd08a]">+{prize.xp} XP</span>}
          <button type="button" className="icon-btn" aria-label={l(['Cerrar', 'Close'])} onClick={dropPrize}><X size={16} /></button>
        </motion.div>
      )}</AnimatePresence></div>
    </div>
  )
}
