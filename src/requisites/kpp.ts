import { fail, normalize } from './checksum'
import type { ValidationResult } from './types'

/**
 * Validates the KPP format: 4 digits (tax office), 2 digits or Latin capitals (reason code),
 * 3 digits. The reason code `00` does not exist and is `wrong_format`. KPP has no control number.
 */
export function validateKpp(v: string): ValidationResult<'empty' | 'wrong_format'> {
  const d = normalize(v).toUpperCase()
  return !d
    ? fail('empty')
    : /^\d{4}(?!00)[\dA-Z]{2}\d{3}$/.test(d)
      ? { valid: true, normalized: d }
      : fail('wrong_format')
}
