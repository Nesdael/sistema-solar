import { motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { byKind } from '@/data'
import { beginExploration, startTour } from '@/engine/actions'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'

/** Emblema: un planeta y su órbita inclinada. */
export function Logo({ size = 32, animate = false }: { size?: number; animate?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden>
      <defs><linearGradient id="lg" x1="0" y1="0" x2="64" y2="64"><stop stopColor="#22d3ee" /><stop offset="1" stopColor="#3b82f6" /></linearGradient></defs>
      <motion.path d="M10 39C3 45 3 51 9 52c12 2 47-19 47-33 0-5-6-6-14-3" stroke="url(#lg)" strokeWidth="2.6" strokeLinecap="round" initial={animate ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: 2, ease: 'easeInOut' }} />
      <motion.circle cx="31" cy="33" r="11.5" fill="#f8fafc" initial={animate ? { scale: 0 } : false} animate={{ scale: 1 }} transition={{ duration: 0.9, delay: 0.3, ease: [0.2, 0.9, 0.2, 1] }} />
      <circle cx="44" cy="15.4" r="3.4" fill="#22d3ee" />
    </svg>
  )
}

export function Loading() {
  const { t, l } = useT()
  const p = useApp((s) => s.progress * 0.85 + s.compiled * 0.15)
  const facts = useMemo(() => byKind('star', 'planet', 'dwarf', 'tno').flatMap((b) => b.facts).sort(() => Math.random() - 0.5), [])
  const [i, setI] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setI((x) => x + 1), 5200)
    return () => clearInterval(id)
  }, [])
  const pct = Math.floor(p * 100)
  return (
    <motion.div className="fixed inset-0 z-60 grid place-items-center bg-void px-6" exit={{ opacity: 0 }} transition={{ duration: 1.1 }}>
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        <Logo size={72} animate />
        <p className="mt-6 text-mist">{t('loading')}</p>
        <div className="mt-5 h-0.5 w-full overflow-hidden rounded bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={t('loading')}>
          <div className="h-full bg-cyan transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
        <span className="tnum mt-3 font-display text-sm text-snow">{pct} %</span>
        <motion.p key={i} className="mt-10 min-h-16 text-balance text-snow/85" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <span className="mb-1 block text-sm text-cyan">{t('didYouKnow')}</span>{l(facts[i % facts.length]!)}
        </motion.p>
      </div>
    </motion.div>
  )
}

export function Welcome() {
  const { t } = useT()
  const ease = [0.2, 0.7, 0.2, 1] as const
  return (
    <motion.main className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-end px-6 pb-[6vh] text-center" exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.8 }}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 1.6 }}><Logo size={46} animate /></motion.div>
      <motion.h1 className="mt-3 pl-[.32em] font-display text-[clamp(3.2rem,11vw,8rem)] leading-none font-light tracking-[.32em]" initial={{ opacity: 0, letterSpacing: '.6em' }} animate={{ opacity: 1, letterSpacing: '.32em' }} transition={{ delay: 0.7, duration: 2.4, ease }}>ORBITA</motion.h1>
      <motion.p className="mt-5 max-w-md text-[clamp(1rem,2.2vw,1.2rem)] text-balance text-snow/85" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.7, duration: 1.2, ease }}>{t('welcomeSub')}</motion.p>
      <motion.div className="pointer-events-auto mt-9 flex flex-wrap justify-center gap-3" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.1, duration: 1, ease }}>
        <button type="button" onClick={beginExploration} className="h-12 rounded-xl bg-snow px-7 font-medium text-void transition hover:bg-white hover:shadow-[0_0_44px_rgb(34_211_238/.4)] active:scale-[.98]">{t('start')}</button>
        <button type="button" onClick={startTour} className="glass h-12 rounded-xl px-7 font-medium transition hover:border-cyan/50 active:scale-[.98]">{t('tour')}</button>
      </motion.div>
    </motion.main>
  )
}
