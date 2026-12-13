import { formIndex } from '../plural/rule'
import { type CurrencyDef, currencies } from './currencies'
import { toMinorUnits } from './decimal'
import { fail, type Gender } from './dictionary'
import { spell } from './spell'

export type { Gender } from './dictionary'
export { type CurrencyCode, type CurrencyDef, currencies } from './currencies'

/** Options of {@link amountInWords}. */
export interface AmountOptions {
  /** A code from {@link currencies} or a custom definition. Default `'RUB'`. */
  currency?: keyof typeof currencies | CurrencyDef
  /** Minor units as digits («56 копеек», default), in words («пятьдесят шесть копеек») or not at all. */
  minor?: 'digits' | 'words' | 'none'
  /** Upper-case the first letter. Default `true`. */
  capitalize?: boolean
  /** Show zero minor units («00 копеек»). Default `true`. */
  zeroMinor?: boolean
}

/**
 * Spells an integer in Russian words. The gender (default `'m'`) applies to the last group and
 * picks один/одна/одно, два/две. Negative numbers get «минус». Integers up to 10^36 − 1.
 *
 * @example numberToWords(2, { gender: 'f' }) // 'две'
 * @example numberToWords(1_000_001n) // 'один миллион один'
 * @throws {RangeError} for fractions, `NaN`, `±Infinity` and |n| ≥ 10^36.
 */
export function numberToWords(n: number | bigint, opts?: { gender?: Gender }): string {
  // BigInt() throws a RangeError for fractions, NaN and ±Infinity.
  const value = BigInt(n)
  return value < 0n ? `минус ${spell(-value, opts?.gender)}` : spell(value, opts?.gender)
}

/**
 * Writes a money amount in words, as on invoices and contracts.
 *
 * Strings are parsed exactly (`'1 234,56'`); a `bigint` is a count of minor units (kopecks).
 * Extra fraction digits are rounded half up. Negative amounts get «минус».
 *
 * @example amountInWords(1234.56) // 'Одна тысяча двести тридцать четыре рубля 56 копеек'
 * @example amountInWords('1000000.00', { minor: 'words' }) // 'Один миллион рублей ноль копеек'
 * @throws {RangeError} for an unparsable amount, an unknown currency or |amount| ≥ 10^36.
 */
export function amountInWords(amount: number | string | bigint, opts?: AmountOptions): string {
  const currency = opts?.currency ?? 'RUB'
  const { major, minor, minorUnits } =
    (typeof currency === 'string'
      ? Object.hasOwn(currencies, currency) && currencies[currency]
      : currency) || fail('Unknown currency', currency)
  const total = toMinorUnits(amount, minorUnits)
  const abs = total < 0n ? -total : total
  const scale = 10n ** BigInt(minorUnits)
  const rest = abs % scale
  const mode = opts?.minor
  let text = (total < 0n ? 'минус ' : '') + say(abs / scale, major)
  if (minorUnits && mode !== 'none' && (rest || opts?.zeroMinor !== false)) {
    text += ` ${say(rest, minor, mode === 'words' ? '' : String(rest).padStart(minorUnits, '0'))}`
  }
  return opts?.capitalize === false ? text : (text[0] as string).toUpperCase() + text.slice(1)
}

/** `value` in words (or as `digits`) followed by the agreeing form of the unit. */
const say = (value: bigint, unit: CurrencyDef['major'], digits = ''): string =>
  `${digits || spell(value, unit.gender)} ${unit.forms[formIndex(value)]}`
