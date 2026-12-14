import { rosstatKey, validateDigits } from './checksum'
import type { CommonError, ValidationResult } from './types'

type FormatError = 'empty' | 'not_digits' | 'wrong_length'

/**
 * Validates an OKPO: 8 digits (legal entity) or 10 (sole proprietor) with a Rosstat check
 * digit; 14 digits (separate subdivision) by format only, as no check rule is documented.
 */
export function validateOkpo(v: string): ValidationResult<CommonError> {
  return validateDigits(v, [8, 10, 14], (d) => {
    const n = d.length - 1
    return n > 12 || rosstatKey(d.slice(0, n)) === +d[n]!
  })
}

/**
 * Validates an OKATO code: 2, 5, 8 or 11 digits. Format only: the classifier's control number
 * is published separately and is not part of the code.
 */
export function validateOkato(v: string): ValidationResult<FormatError> {
  return validateDigits(v, [2, 5, 8, 11], () => true) as ValidationResult<FormatError>
}

/**
 * Validates an OKTMO code: 8 or 11 digits. Format only: the classifier's control number is
 * published separately and is not part of the code.
 */
export function validateOktmo(v: string): ValidationResult<FormatError> {
  return validateDigits(v, [8, 11], () => true) as ValidationResult<FormatError>
}
