import { type Forms, formIndex } from '../plural/rule'
import { parseDecimal } from './decimal'
import { fail, type Gender } from './dictionary'
import { spell } from './spell'

/** A counted noun: its forms after a number and its gender. */
interface Unit {
  forms: Forms
  gender: Gender
}

// Denominator stems for 1–6 fraction digits; with целая they take the feminine `[-ая, -ых, -ых]`.
const STEMS = /* @__PURE__ */ 'цел десят сот тысячн десятитысячн стотысячн миллионн'.split(' ')
const PERCENT: Unit = { forms: ['процент', 'процента', 'процентов'], gender: 'm' }

/** `n` (feminine) followed by the feminine adjective `stem` agreeing with it. */
const feminine = (n: bigint, stem?: string): string =>
  `${spell(n, 'f')} ${stem}${formIndex(n) ? 'ых' : 'ая'}`

/**
 * Writes a decimal fraction in words, digits as written: trailing zeros are kept and nothing is
 * rounded. The integer part takes «целая/целых», the fraction its denominator (десятая …
 * миллионная). The `unit` follows in its `few` form (the genitive singular) after a fraction,
 * and in the agreeing form after an integer, which is spelled in the unit's gender.
 *
 * Input is read like an amount: strings exactly (`'1 234,5'`), numbers as `String(n)`.
 *
 * @example decimalToWords('0.25') // 'ноль целых двадцать пять сотых'
 * @example decimalToWords('5.50') // 'пять целых пятьдесят сотых'
 * @example decimalToWords(2, { unit: { forms: ['тонна', 'тонны', 'тонн'], gender: 'f' } }) // 'две тонны'
 * @throws {RangeError} for an unparsable value, more than 6 fraction digits or |value| ≥ 10^21.
 */
export function decimalToWords(
  value: number | string | bigint,
  opts?: { unit?: { forms: Forms; gender: Gender } },
): string {
  const [, sign, int = '', fraction = ''] = parseDecimal(value, 'number')
  const unit = opts?.unit
  const whole = BigInt(int)
  const digits = fraction.length
  if (digits > 6) fail('number', value)
  const text =
    (sign && /[1-9]/.test(int + fraction) ? 'минус ' : '') +
    (digits
      ? `${feminine(whole, STEMS[0])} ${feminine(BigInt(fraction), STEMS[digits])}`
      : spell(whole, unit?.gender))
  return unit ? `${text} ${unit.forms[digits ? 1 : formIndex(whole)]}` : text
}

/**
 * {@link decimalToWords} with the unit процент.
 *
 * @example percentToWords('12.5') // 'двенадцать целых пять десятых процента'
 * @example percentToWords(22) // 'двадцать два процента'
 * @throws {RangeError} as {@link decimalToWords}.
 */
export const percentToWords = (value: number | string | bigint): string =>
  decimalToWords(value, { unit: PERCENT })
