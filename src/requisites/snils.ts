import { normalize, validateDigits, weightedSum } from './checksum'
import type { CommonError, ValidationResult } from './types'

/**
 * Validates a SNILS (11 digits, e.g. `112-233-445 95`). The control number is the sum of the
 * first 9 digits weighted 9…1, taken mod 101, with 100 written as 00. Numbers up to
 * 001-001-998 predate the control number and are not checked.
 */
export function validateSnils(v: string): ValidationResult<CommonError> {
  return validateDigits(
    v,
    [11],
    (d) =>
      +d.slice(0, 9) < 1001999 ||
      (weightedSum(d, [9, 8, 7, 6, 5, 4, 3, 2, 1]) % 101) % 100 === +d.slice(9),
  )
}

/**
 * Formats a SNILS for display: `'11223344595'` → `'112-233-445 95'`. Does not check the control
 * number. Input that does not normalize to 11 digits is returned unchanged.
 */
export function formatSnils(v: string): string {
  const d = normalize(v)
  return /^\d{11}$/.test(d) ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6, 9)} ${d.slice(9)}` : v
}
