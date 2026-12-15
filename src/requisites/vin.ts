import { fail, normalize } from './checksum'
import { PLATE_LETTERS } from './plate-letters'
import type { ValidationResult } from './types'

/**
 * Validates a VIN (ISO 3779): 17 characters of `0-9A-Z` without `I`, `O`, `Q`. Lower case is
 * upper-cased, whitespace and dashes are removed, and the Cyrillic look-alikes А В Е К М Н О Р
 * С Т У Х are mapped to Latin. With `{ checkDigit: true }` position 9 must also be the 49 CFR 565
 * check digit, which only North American VINs are required to have.
 */
export function validateVin(
  v: string,
  opts?: { checkDigit?: boolean },
): ValidationResult<'empty' | 'wrong_format' | 'checksum'> {
  const d = normalize(v)
    .toUpperCase()
    .replace(/[А-Я]/g, (c) => 'ABEKMHOPCTYX'[PLATE_LETTERS.indexOf(c)] ?? c)
  let s = 0
  // Check digit (49 CFR 565): character values (digits as is, A=1…H=8, J=1…R=9, S=2…Z=9:
  // the index here mod 10) times the weights 8 7 6 5 4 3 2 10 0 9 8 7 6 5 4 3 2, sum mod 11.
  for (let i = 0; i < 17; i++)
    s +=
      ('0123456789_ABCDEFGHI_JKLMNOPQR__STUVWXYZ'.indexOf(d[i]!) % 10) *
      (i < 7 ? 8 - i : i < 8 ? 10 : i < 9 ? 0 : 18 - i)
  return !d
    ? fail('empty')
    : !/^[0-9A-HJ-NPR-Z]{17}$/.test(d)
      ? fail('wrong_format')
      : opts?.checkDigit && '0123456789X'[s % 11] !== d[8]
        ? fail('checksum')
        : { valid: true, normalized: d }
}
