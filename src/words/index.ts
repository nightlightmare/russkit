import { type AmountOptions, write } from './amount'
import type { Gender } from './dictionary'
import { spell } from './spell'

export type { Case } from '../shared/case'
export type { Gender } from './dictionary'
export { declineNumber } from './decline'
export { dateToWords } from './date'
export { ordinalToWords } from './ordinal'
export { type CurrencyCode, type CurrencyDef, currencies } from './currencies'
export { decimalToWords, percentToWords } from './decimals'
export type { AmountOptions } from './amount'
export { amountWithVat, type VatOptions } from './vat'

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
