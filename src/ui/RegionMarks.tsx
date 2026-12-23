import type { L } from '@/data/types'
import { useT } from '@/i18n'
import { useApp } from '@/store/useApp'
import type { RegionId } from '@/data/regions'

const lp = (pair: string, names: Partial<Record<string, L>>): [string, L][] => ['L1', 'L2', 'L3', 'L4', 'L5'].map((p) => [`${pair}-${p}`, names[p] ?? [p, p]])
/** Textos de cada región; `Regions` calcula dónde van y `Labels` los coloca. */
const TEXTS: Partial<Record<RegionId, readonly [string, L][]>> = {
  trojans: [['tr-greek', ['Griegos (L4)', 'Greeks (L4)']], ['tr-trojan', ['Troyanos (L5)', 'Trojans (L5)']]],
  lagrange: [...lp('earth', { L1: ['L1 · SOHO, IMAP', 'L1 · SOHO, IMAP'], L2: ['L2 · Webb, Euclid', 'L2 · Webb, Euclid'] }), ...lp('moon', {}), ...lp('jupiter', { L4: ['L4 · griegos', 'L4 · Greeks'], L5: ['L5 · troyanos', 'L5 · Trojans'] })],
  magneto: [['mg-pause', ['Magnetopausa', 'Magnetopause']], ['mg-shock', ['Arco de choque', 'Bow shock']], ['mg-tail', ['Cola magnética', 'Magnetotail']]],
  vanallen: [['va-in', ['Cinturón interior', 'Inner belt']], ['va-out', ['Cinturón exterior', 'Outer belt']]],
  heliosphere: [['he-shock', ['Choque de terminación', 'Termination shock']], ['he-pause', ['Heliopausa', 'Heliopause']], ['he-tail', ['Cola', 'Tail']]],
  heliopause: [['hp-v1', ['Cruce de la Voyager 1 · 2012', 'Voyager 1 crossing · 2012']], ['hp-v2', ['Cruce de la Voyager 2 · 2018', 'Voyager 2 crossing · 2018']]],
  ism: [['is-flow', ['Viento interestelar · 25 km/s', 'Interstellar wind · 25 km/s']], ['he-pause', ['Heliopausa', 'Heliopause']]],
  oort: [['oo-in', ['Nube interior', 'Inner cloud']], ['oo-out', ['Nube exterior', 'Outer cloud']]],
  nine: [['ni-orbit', ['Órbita propuesta, sin confirmar', 'Proposed orbit, unconfirmed']]],
}

export function RegionMarks() {
  const { l } = useT()
  const id = useApp((s) => s.region)
  return id ? <>{(TEXTS[id] ?? []).map(([k, text]) => <span key={k} data-key={k} className="label minor region-mark"><span className="tag">{l(text)}</span></span>)}</> : null
}
