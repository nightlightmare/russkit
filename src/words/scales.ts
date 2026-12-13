import type { Forms } from '../plural/rule'

/**
 * Scale words for 1000^1, 1000^2, …: тысяча is feminine, the rest are masculine and decline
 * alike (миллион, миллиона, миллионов). The short scale is used, up to квинтиллион (10^18), so
 * numbers below 10^21 can be spelled: every `bigint` up to 2^64 and every number `String()` prints
 * without an exponent.
 */
export const SCALES: readonly Forms[] = [
  ['тысяча', 'тысячи', 'тысяч'],
  ...'миллион миллиард триллион квадриллион квинтиллион'
    .split(' ')
    .map((stem): Forms => [stem, `${stem}а`, `${stem}ов`]),
]
