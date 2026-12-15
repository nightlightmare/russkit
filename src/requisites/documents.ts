import { fail, normalize } from './checksum'
import { plateRegExp, toPlateLetters } from './plate-letters'
import type { ValidationResult } from './types'

type PassportError = 'empty' | 'not_digits' | 'wrong_length'
type SeriesError = 'empty' | 'wrong_format'

// 2 digits, 2 digits or 2 plate letters, 6 digits.
const SERIES = /* @__PURE__ */ plateRegExp('\\d\\d(\\d\\d|LL)\\d{6}')
// Paper: 2 digits, 2 plate letters, 6 digits; electronic: 15 digits.
const PTS = /* @__PURE__ */ plateRegExp('(\\d\\dLL\\d{6}|\\d{15})')

/**
 * Normalizes `v` (ADR 0004, then upper case and the plate letters), and matches it against
 * `re`: `empty`, valid, or the error `mismatch` returns (default `wrong_format`). The passport uses it too, instead of
 * `validateDigits`, to keep this import small; upper-casing does not change an all-digit value.
 */
function check(v: string, re: RegExp): ValidationResult<SeriesError>
function check<E extends string>(
  v: string,
  re: RegExp,
  mismatch: (d: string) => E,
): ValidationResult<'empty' | E>
function check(v: string, re: RegExp, mismatch?: (d: string) => string) {
  const d = toPlateLetters(normalize(v))
  return !d
    ? fail('empty')
    : re.test(d)
      ? { valid: true, normalized: d }
      : fail(mismatch ? mismatch(d) : 'wrong_format')
}

/**
 * Validates the series and number of a Russian internal passport: 10 digits (4-digit series,
 * 6-digit number), e.g. `45 09 123456`. Format only: the series is not checked against regions
 * or issue years, and there is no database lookup.
 */
export function validatePassport(v: string): ValidationResult<PassportError> {
  return check(v, /^\d{10}$/, (d) => (/\D/.test(d) ? 'not_digits' : 'wrong_length'))
}

/**
 * Formats a passport series and number for display: `'4509123456'` → `'45 09 123456'`. Input
 * that does not normalize to 10 digits is returned unchanged.
 */
export function formatPassport(v: string): string {
  const r = validatePassport(v)
  return r.valid ? r.normalized.replace(/(..)(..)/, '$1 $2 ') : v
}

/**
 * Validates a driver's licence number: 2 digits, then 2 digits or 2 letters of the plate
 * alphabet, then 6 digits (`99 99 123456`, `77 АВ 123456`). Latin twins are mapped to Cyrillic,
 * lower case is upper-cased, spaces and dashes are removed.
 */
export const validateDriverLicense = (v: string): ValidationResult<SeriesError> => check(v, SERIES)

/**
 * Validates a vehicle registration certificate (СТС) number; same layout and normalization as
 * `validateDriverLicense` (it is the same function).
 */
export const validateSts: (v: string) => ValidationResult<SeriesError> = validateDriverLicense

/**
 * Validates a vehicle passport (ПТС) number: a paper PTS (2 digits, 2 letters of the plate
 * alphabet, 6 digits: `77 АВ 123456`) or an electronic one (ЭПТС, 15 digits). A valid result
 * carries the `kind`.
 */
export function validatePts(
  v: string,
): ValidationResult<SeriesError> & { kind?: 'paper' | 'electronic' } {
  const r = check(v, PTS)
  // A paper PTS has 10 characters, an electronic one 15.
  return r.valid ? { ...r, kind: r.normalized[10] ? 'electronic' : 'paper' } : r
}
