import { formIndex } from '../plural/rule'
import { type CurrencyDef, currencies } from './currencies'
import { toMinorUnits } from './decimal'
import { fail, type Gender } from './dictionary'
import { spell } from './spell'

export type { Case } from '../shared/case'
export type { Gender } from './dictionary'
export { declineNumber } from './decline'
export { ordinalToWords } from './ordinal'
export { type CurrencyCode, type CurrencyDef, currencies } from './currencies'
export { decimalToWords, percentToWords } from './decimals'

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
 * picks один/одна/одно, два/две. Negative numbers get «минус». Integers up to 10^21 − 1 (квинтиллионы).
 *
 * @example numberToWords(2, { gender: 'f' }) // 'две'
 * @example numberToWords(1_000_001n) // 'один миллион один'
 * @throws {RangeError} for fractions, `NaN`, `±Infinity` and |n| ≥ 10^21.
 */
export function numberToWords(n: number | bigint, opts?: { gender?: Gender }): string {
  // BigInt() throws a RangeError for fractions, NaN and ±Infinity.
  const value = BigInt(n)
  return (value < 0n ? 'минус ' : '') + spell(value < 0n ? -value : value, opts?.gender)
}

/**
 * Writes a money amount in words, as on invoices and contracts.
 *
 * The amount is in major units (rubles), whatever its type: `100n` and `100` are both 100 rubles.
 * Strings are parsed exactly (`'1 234,56'`). Extra fraction digits are rounded half up. Negative
 * amounts get «минус». For a count of minor units (kopecks) use {@link amountInWordsFromMinor}.
 *
 * @example amountInWords(1234.56) // 'Одна тысяча двести тридцать четыре рубля 56 копеек'
 * @example amountInWords('1000000.00', { minor: 'words' }) // 'Один миллион рублей ноль копеек'
 * @throws {RangeError} for an unparsable amount, an unknown currency or |amount| ≥ 10^21.
 */
export function amountInWords(amount: number | string | bigint, opts?: AmountOptions): string {
  return write(amount, opts)
}

/**
 * Like {@link amountInWords}, but `minor` is an integer count of minor units (kopecks, cents):
 * the currency's `minorUnits` digits are its fraction.
 *
 * @example amountInWordsFromMinor(123456n) // 'Одна тысяча двести тридцать четыре рубля 56 копеек'
 * @throws {RangeError} for anything but an integer, an unknown currency or a too large amount.
 */
export function amountInWordsFromMinor(
  minor: bigint | number | string,
  opts?: AmountOptions,
): string {
  return write(minor, opts, true)
}

/** Shared body of the two amount functions; `fromMinor` means `amount` is in minor units. */
function write(amount: number | string | bigint, opts?: AmountOptions, fromMinor?: true): string {
  const currency = opts?.currency ?? 'RUB'
  const { major, minor, minorUnits } =
    (typeof currency === 'string'
      ? Object.hasOwn(currencies, currency) && currencies[currency]
      : currency) || fail('currency', currency)
  const total = toMinorUnits(amount, fromMinor ? 0 : minorUnits, fromMinor)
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
