import type { Forms } from '../plural/rule'
import type { Gender } from './dictionary'

/**
 * Scale words for 1000^1, 1000^2, …: тысяча is feminine, the rest are masculine and decline
 * alike (миллион, миллиона, миллионов). The short scale is used, up to дециллион (10^33).
 */
export const SCALES: readonly Forms[] = [
  ['тысяча', 'тысячи', 'тысяч'],
  ...'миллион миллиард триллион квадриллион квинтиллион секстиллион септиллион октиллион нониллион дециллион'
    .split(' ')
    .map((stem): Forms => [stem, `${stem}а`, `${stem}ов`]),
]

/** Gender of the scale word at `index` (0 = тысяча). */
export const scaleGender = (index: number): Gender => (index ? 'm' : 'f')
