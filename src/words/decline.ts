import type { Case } from '../shared/case'
import { fail, type Gender } from './dictionary'
import { spell } from './spell'

// The six cases in their traditional order; the index is the case number used below.
export const CASES: readonly string[] = [
  'nominative',
  'genitive',
  'dative',
  'accusative',
  'instrumental',
  'prepositional',
]

// Genitive, dative, instrumental and prepositional of the words no rule derives. A literal, so
// that bundlers drop it from imports without declineNumber.
const ONE = 'одного одному одним одном'
const TWO = 'двух двум двумя двух'
const IRREGULAR: Record<string, string | undefined> = {
  один: ONE,
  одно: ONE,
  одна: 'одной одной одной одной',
  два: TWO,
  две: TWO,
  три: 'трех трем тремя трех',
  четыре: 'четырех четырем четырьмя четырех',
  восемь: 'восьми восьми восемью восьми',
  ноль: 'ноля нолю нолем ноле',
  тысяча: 'тысячи тысяче тысячей тысяче',
}

/**
 * The oblique form of a nominative numeral word; `slot` is 0..3 for the genitive, dative,
 * instrumental and prepositional.
 */
function oblique(word: string, slot: number): string {
  const irregular = IRREGULAR[word]
  if (irregular) return irregular.split(' ')[slot] as string
  // сорок, девяносто, сто: one form -а for every oblique case.
  if (/^(сорок|девяносто|сто)$/.test(word)) return word.replace(/о?$/, 'а')
  // 50–80 and 200–900: both parts decline (пятидесяти, пятьюдесятью; двухсот, двумстам).
  const compound = /^(.+?)(десят|сот|ста|сти)$/.exec(word)
  if (compound) {
    const [, head = '', tail] = compound
    return (
      oblique(head, slot) +
      (tail === 'десят'
        ? slot === 2
          ? 'десятью'
          : 'десяти'
        : ['сот', 'стам', 'стами', 'стах'][slot])
    )
  }
  // 5–20 and 30: -ь → -и, -ью.
  if (word.endsWith('ь')) return word.slice(0, -1) + (slot === 2 ? 'ью' : 'и')
  // A scale noun after 2 or more (тысячи, тысяч, миллиона, миллионов): the plural of the case.
  const stem = word.replace(/и$|а$|ов$/, '')
  if (stem !== word || stem === 'тысяч') {
    return stem + ([stem === 'тысяч' ? '' : 'ов', 'ам', 'ами', 'ах'][slot] as string)
  }
  // миллион and larger after 1: the singular of the case.
  return word + ['а', 'у', 'ом', 'е'][slot]
}

/**
 * Spells an integer in Russian words in a grammatical case. Every word declines, as the
 * literary norm prescribes: «двух тысяч трехсот сорока пяти». The gender (default `'m'`) applies
 * to the last group, as in {@link numberToWords}. In the accusative, `animate: true` (a noun
 * like «студент») turns один, два, три, четыре into одного, двух, трех, четырех, but only when the
 * numeral is one of them alone (or, for один, ends a composite one): «двадцать два студента».
 * «минус» does not decline; `е` is written for `ё` (трех, четырех).
 *
 * @example declineNumber(30, 'genitive') // 'тридцати'
 * @example declineNumber(2345, 'instrumental', { gender: 'f' }) // 'двумя тысячами тремястами сорока пятью'
 * @example declineNumber(2, 'accusative', { animate: true }) // 'двух'
 * @throws {RangeError} for fractions, `NaN`, `±Infinity`, |n| ≥ 10^21 and an unknown case.
 */
export function declineNumber(
  n: number | bigint,
  grammaticalCase: Case,
  opts?: { gender?: Gender; animate?: boolean },
): string {
  const c = CASES.indexOf(grammaticalCase)
  if (c < 0) fail('case', grammaticalCase)
  // BigInt() throws a RangeError for fractions, NaN and ±Infinity.
  const value = BigInt(n)
  const abs = value < 0n ? -value : value
  const words = spell(abs, opts?.gender).split(' ')
  const animate = c === 3 && opts?.animate
  return (
    (value < 0n ? 'минус ' : '') +
    words
      .map((word, i) =>
        c === 3
          ? // The accusative is the nominative, except одна → одну, тысяча → тысячу and animacy.
            word === 'одна'
            ? 'одну'
            : word === 'тысяча'
              ? 'тысячу'
              : animate && i === words.length - 1 && (word === 'один' || (abs > 1n && abs < 5n))
                ? oblique(word, 0)
                : word
          : c
            ? oblique(word, c - 1 - +(c > 3))
            : word,
      )
      .join(' ')
  )
}
