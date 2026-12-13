import { formIndex } from '../plural/rule'
import { type CurrencyCode, type CurrencyDef, currencies } from './currencies'
import { toMinorUnits } from './decimal'
import { type Gender, spellTriad } from './dictionary'
import { scaleGender, SCALES } from './scales'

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

/** Spells an integer; `gender` applies to the last group only. */
export function spell(n: bigint, gender: Gender): string {
  if (n === 0n) return 'ноль'
  const words: string[] = n < 0n ? ['минус'] : []
  const digits = (n < 0n ? -n : n).toString()
  let group = Math.ceil(digits.length / 3) - 1
  if (group > SCALES.length) throw new RangeError(`Number is too large: ${n}`)
  for (let end = digits.length - group * 3; group >= 0; group--, end += 3) {
    const value = +digits.slice(Math.max(0, end - 3), end)
    if (!value) continue
    const scale = SCALES[group - 1]
    spellTriad(value, scale ? scaleGender(group - 1) : gender, words)
    if (scale) words.push(scale[formIndex(value)])
  }
  return words.join(' ')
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
  if (typeof n === 'number' && !Number.isInteger(n)) {
    throw new RangeError(`Not an integer: ${n}`)
  }
  return spell(BigInt(n), opts?.gender ?? 'm')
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
  const def =
    typeof currency === 'string'
      ? Object.hasOwn(currencies, currency)
        ? currencies[currency as CurrencyCode]
        : undefined
      : currency
  if (!def) throw new RangeError(`Unknown currency: ${String(currency)}`)
  const digits = def.minorUnits
  const total = toMinorUnits(amount, digits)
  const abs = total < 0n ? -total : total
  const scale = 10n ** BigInt(digits)
  const major = abs / scale
  const rest = abs % scale
  let text = `${total < 0n ? 'минус ' : ''}${spell(major, def.major.gender)} ${def.major.forms[formIndex(major)]}`
  const minor = opts?.minor ?? 'digits'
  if (digits && minor !== 'none' && (rest || opts?.zeroMinor !== false)) {
    const value =
      minor === 'words' ? spell(rest, def.minor.gender) : String(rest).padStart(digits, '0')
    text += ` ${value} ${def.minor.forms[formIndex(rest)]}`
  }
  return opts?.capitalize === false ? text : text.charAt(0).toUpperCase() + text.slice(1)
}
