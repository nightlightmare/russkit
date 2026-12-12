import { validateDigits } from './checksum'
import type { ValidationResult } from './types'

/**
 * Validates a BIK: 9 digits starting with `00`–`04` (`04` for banks and Bank of Russia
 * divisions, `00`–`03` for Federal Treasury offices). BIK has no control number.
 */
export function validateBik(
  v: string,
): ValidationResult<'empty' | 'not_digits' | 'wrong_length' | 'wrong_prefix'> {
  return validateDigits<'wrong_prefix'>(
    v,
    [9],
    (d) => /^0[0-4]/.test(d) || 'wrong_prefix',
  ) as ValidationResult<'empty' | 'not_digits' | 'wrong_length' | 'wrong_prefix'>
}
