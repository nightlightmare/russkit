import type { Case } from '../shared/case'
import { CASES } from './decline'
import { fail, type Gender, spellTriad } from './dictionary'
import { SCALES } from './scales'
import { spell } from './spell'

// Literals, so that bundlers drop them from imports without ordinalToWords.
// Ordinals no rule derives, by the cardinal word.
const ORDINALS: Record<string, string | undefined> = {
  ноль: 'нулевой',
  один: 'первый',
  два: 'второй',
  три: 'третий',
  четыре: 'четвертый',
  шесть: 'шестой',
  семь: 'седьмой',
  восемь: 'восьмой',
  сорок: 'сороковой',
  сто: 'сотый',
  девяносто: 'девяностый',
}
// Genitives no rule derives, as they appear inside a compound (одно, сто: стотысячный).
const GENITIVES: Record<string, string | undefined> = {
  один: 'одно',
  два: 'двух',
  две: 'двух',
  три: 'трех',
  четыре: 'четырех',
  восемь: 'восьми',
  сорок: 'сорока',
  сто: 'сто',
  девяносто: 'девяносто',
}

/** The genitive stem of a cardinal word inside a compound: двух, пятидесяти, двухсот. */
const genitive = (word: string): string => {
  // 50–80 and 200–900: both parts (пяти-десяти, двух-сот).
  const [, head, tail] = /^(.+?)(десят|сот|ста|сти)$/.exec(word) ?? []
  return (
    GENITIVES[word] ??
    (head ? genitive(head) + (tail === 'десят' ? 'десяти' : 'сот') : `${word.slice(0, -1)}и`)
  )
}

/**
 * Spells an ordinal numeral in Russian words. Only the last word is ordinal; the words before it
 * stay nominative cardinals: «две тысячи двадцать седьмой». A round number fuses its last group
 * with the scale word: «двухтысячный», «двадцатиоднотысячный», «один миллион пятисоттысячный».
 * Defaults: masculine, singular, nominative, inanimate; `gender` is ignored with `plural: true`,
 * and `animate` only changes the masculine and plural accusative. `е` is written for `ё`.
 *
 * @example ordinalToWords(21, { gender: 'n' }) // 'двадцать первое'
 * @example ordinalToWords(2027, { case: 'genitive' }) // 'две тысячи двадцать седьмого'
 * @example ordinalToWords(2000) // 'двухтысячный'
 * @throws {RangeError} for negative numbers, fractions, `NaN`, `±Infinity`, n ≥ 10^21 and an
 *   unknown case.
 */
export function ordinalToWords(
  n: number | bigint,
  opts?: { gender?: Gender; plural?: boolean; case?: Case; animate?: boolean },
): string {
  let c = CASES.indexOf(opts?.case ?? 'nominative')
  if (c < 0) fail('case', opts?.case)
  // BigInt() throws a RangeError for fractions, NaN and ±Infinity.
  const value = BigInt(n)
  if (value < 0n || value >= 10n ** 21n) fail('number', n)
  // 0 masculine, 1 feminine, 2 neuter, 3 plural.
  const kind = opts?.plural ? 3 : 'fn'.indexOf(opts?.gender as string) + 1
  // The animate accusative of the masculine and the plural is the genitive.
  if (c === 3 && opts?.animate && !(kind % 3)) c = 1
  // Strip the trailing zero groups: `scale` of them; `group` is the last non-zero group.
  let scale = 0
  let rest = value
  while (rest && !(rest % 1000n)) {
    rest /= 1000n
    scale++
  }
  const group = rest % 1000n
  const head = spell(scale ? (rest - group) * 1000n ** BigInt(scale) : value).split(' ')
  let word: string
  if (scale) {
    // The group in the genitive fused with the scale word: двадцатиоднотысячный, стотысячный;
    // миллионный for a group of 1.
    if (group === rest) head.length = 0
    word =
      (group > 1n
        ? spellTriad(Number(group))
            .map((w) => (w ? genitive(w) : ''))
            .join('')
        : '') + `${(SCALES[scale - 1] as readonly string[])[0]?.replace(/а$/, '')}ный`
  } else {
    word = head.pop() as string
    word =
      ORDINALS[word] ??
      `${word.endsWith('ь') ? word.slice(0, -1) : genitive(word).replace(/и$/, '')}ый`
  }
  // The ending: hard (первый, второй) or soft (третий, третьего), by case for the masculine,
  // feminine, neuter and plural.
  const i = parseInt('0120345667668128349a39ba'.substr(kind * 6 + c, 1), 12)
  let ending = (
    word.endsWith('ий')
      ? 'ий ьего ьему ьим ьем ья ьей ью ье ьи ьих ьими'
      : 'ый ого ому ым ом ая ой ую ое ые ых ыми'
  ).split(' ')[i] as string
  // второй, шестой, седьмой, восьмой, сороковой, нулевой keep their stressed -ой.
  if (!i && word.endsWith('ой')) ending = 'ой'
  return [...head, word.slice(0, -2) + ending].join(' ')
}
