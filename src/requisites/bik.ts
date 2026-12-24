import { validateDigits } from './checksum'
import type { ValidationResult } from './types'

/**
 * Validates a BIK: 9 digits, the first of which is `0` (direct participant of the payment
 * system), `1` (indirect participant) or `2` (other Bank of Russia client). BIK has no control
 * number.
 */
export function validateBik(
  v: string,
): ValidationResult<'empty' | 'not_digits' | 'wrong_length' | 'wrong_prefix'> {
  return validateDigits<'wrong_prefix'>(
    v,
    [9],
    (d) => /^[0-2]/.test(d) || 'wrong_prefix',
  ) as ValidationResult<'empty' | 'not_digits' | 'wrong_length' | 'wrong_prefix'>
}
