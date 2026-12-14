import { groups, INTERNATIONAL, MASK } from './format'
import { digitsOf, hasPlus, nationalNumber } from './normalize'
import { classify, type PhoneCountry, type PhoneType } from './ranges'
import { ABC_REGIONS } from './regions'

export type { PhoneCountry, PhoneType } from './ranges'

/** A parsed +7 number. */
export interface ParsedPhone {
  /** `+79123456789` */
  e164: string
  /** `8 (912) 345-67-89` */
  national: string
  /** `+7 912 345-67-89` */
  international: string
  type: PhoneType
  /** `KZ` for +7 6xx and 7xx. */
  country: PhoneCountry
}

/** Output style of `formatPhone`. */
export type PhoneStyle = 'e164' | 'national' | 'international' | 'mask'

/**
 * Parses a Russian or Kazakh (+7) number written in any common way: `8 912 345 67 89`,
 * `+7(912)3456789`, `79123456789`, `9123456789`, `+7 8 912…`. Characters other than digits are
 * dropped. Returns `null` for incomplete, overlong, foreign or out-of-plan numbers.
 */
export function parsePhone(input: string): ParsedPhone | null {
  const n = nationalNumber(input)
  const c = n && classify(n)
  return c
    ? {
        e164: '+7' + n,
        national: groups('8', n, MASK),
        international: groups('+7', n, INTERNATIONAL),
        type: c[1],
        country: c[0],
      }
    : null
}

/**
 * Formats a number in the given style (default `e164`): `+79123456789`, `8 (912) 345-67-89`
 * (`national`), `+7 912 345-67-89` (`international`) or `+7 (912) 345-67-89` (`mask`).
 * Returns `null` when `parsePhone` does.
 */
export function formatPhone(input: string, style: PhoneStyle = 'e164'): string | null {
  const p = parsePhone(input)
  return p && (style === 'mask' ? groups('+7', p.e164.slice(2), MASK) : p[style])
}

/**
 * Whether `input` is a valid +7 number, optionally of the given country (`RU`, `KZ`) and type
 * (`mobile`). Both default to `any`.
 */
export function isValidPhone(
  input: string,
  opts: { country?: 'RU' | 'KZ' | 'any'; type?: 'mobile' | 'any' } = {},
): boolean {
  const p = parsePhone(input)
  const { country = 'any', type = 'any' } = opts
  return !!p && (country === 'any' || p.country === country) && (type === 'any' || p.type === type)
}

/**
 * Formats a phone input field value while the user types. A leading `8` stays as the national
 * prefix (`8 (912) 3`); anything else becomes `+7 (912) 3`. Separators are only written before
 * a digit, so deleting a character always leaves a partial mask. `digits` is the national number
 * typed so far (up to 10 digits); `complete` is true when it is a valid number. A `+` followed by
 * another country code is returned as `+` and its digits, unformatted.
 */
export function formatAsYouType(partial: string): {
  value: string
  digits: string
  complete: boolean
} {
  const plus = hasPlus(partial)
  let d = digitsOf(partial)
  if (plus && d && d[0] !== '7') return { value: '+' + d, digits: '', complete: false }
  const prefix = d ? (d[0] === '8' && !plus ? '8' : '+7') : plus ? '+' : ''
  if (plus || /^[78]/.test(d)) d = d.slice(1)
  if (d.length > 10 && d[0] === '8') d = d.slice(1)
  d = d.slice(0, 10)
  return {
    value: groups(prefix, d, MASK),
    digits: d,
    complete: d.length > 9 && !!classify(d),
  }
}

/**
 * The FNS subject code (`russkit/regions`) of a Russian landline number whose ABC code belongs to
 * one subject in the numbering-plan registry: `'+7 (495) 123-45-67'` → `'77'`, `812` → `'78'`.
 * `null` for mobile and non-geographic (8xx) numbers, Kazakhstan, codes shared by several
 * subjects and input `parsePhone` rejects. A code belongs to the subject that holds at least two
 * thirds of its numbers (ADR 0021), so a minority of numbers of a code may be in a neighbouring
 * subject (Moscow-oblast numbers in 495).
 */
export function phoneRegion(input: string): string | null {
  const abc = nationalNumber(input)?.slice(0, 3)
  if (abc)
    for (let i = 0; i < ABC_REGIONS.length; i += 5)
      if (ABC_REGIONS.startsWith(abc, i)) return ABC_REGIONS.slice(i + 3, i + 5)
  return null
}
