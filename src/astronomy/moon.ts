/**
 * Posición geocéntrica de la Luna con los términos periódicos principales de
 * J. Meeus, "Astronomical Algorithms" (cap. 47, serie truncada; error ≈ 0,05–0,1°).
 */
import { AU_KM, DEG, type Vec3 } from './constants'
import { centuries } from './time'

/** D, M, M', F, Σl (1e-6 °), Σr (1e-3 km) */
const LR: readonly (readonly [number, number, number, number, number, number])[] = [
  [0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968],
  [0, 0, 2, 0, 213618, -569925], [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149],
  [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138], [2, 0, 1, 0, 53322, -170733],
  [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743],
  [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0],
  [0, 0, 1, -2, 10980, 79661], [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210],
  [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208], [2, 1, 0, 0, -6766, 30824],
  [1, 0, -1, 0, -5163, -8379], [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831],
]
/** D, M, M', F, Σb (1e-6 °) */
const B: readonly (readonly [number, number, number, number, number])[] = [
  [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237],
  [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198],
  [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324], [2, 0, 1, 1, 4200],
]

/** UA, eclíptica J2000. */
export function moonGeocentric(jd: number): Vec3 {
  const T = centuries(jd)
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T
  const D = (297.8501921 + 445267.1114034 * T - 0.0018819 * T * T) * DEG
  const M = (357.5291092 + 35999.0502909 * T - 0.0001536 * T * T) * DEG
  const Mp = (134.9633964 + 477198.8675055 * T + 0.0087414 * T * T) * DEG
  const F = (93.272095 + 483202.0175233 * T - 0.0036539 * T * T) * DEG
  const E = 1 - 0.002516 * T
  let l = 0, r = 0, b = 0
  for (const [d, m, mp, f, sl, sr] of LR) {
    const arg = d * D + m * M + mp * Mp + f * F
    const w = m === 0 ? 1 : E
    l += w * sl * Math.sin(arg)
    r += w * sr * Math.cos(arg)
  }
  for (const [d, m, mp, f, sb] of B) b += (m === 0 ? 1 : E) * sb * Math.sin(d * D + m * M + mp * Mp + f * F)
  // Longitud referida al equinoccio de la fecha → J2000 (precesión general).
  const lon = (Lp + l * 1e-6 - 1.396971 * T - 0.0003086 * T * T) * DEG
  const lat = b * 1e-6 * DEG
  const dist = (385000.56 + r * 1e-3) / AU_KM
  return [dist * Math.cos(lat) * Math.cos(lon), dist * Math.cos(lat) * Math.sin(lon), dist * Math.sin(lat)]
}
