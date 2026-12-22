import { DAY_MS, J2000, JD_MAX, JD_MIN } from './constants'

const UNIX_EPOCH_JD = 2440587.5

export const jdFromMs = (ms: number): number => ms / DAY_MS + UNIX_EPOCH_JD
export const msFromJd = (jd: number): number => (jd - UNIX_EPOCH_JD) * DAY_MS
export const dateFromJd = (jd: number): Date => new Date(msFromJd(jd))
export const nowJd = (): number => jdFromMs(Date.now())
export const centuries = (jd: number): number => (jd - J2000) / 36525
export const clampJd = (jd: number): number => Math.min(JD_MAX, Math.max(JD_MIN, jd))
