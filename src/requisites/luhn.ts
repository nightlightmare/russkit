import { luhn, validateDigits } from './checksum'
import type { CommonError, ValidationResult } from './types'

// Arrow functions, not declarations: they minify shorter and keep `./requisites luhn` in budget.

/**
 * Validates an OMS policy number (the 16-digit unified policy number, ЕНП) with the Luhn check.
 * The FFOMS check-digit rule is arithmetically the same as Luhn. Older policy formats (series and
 * number, temporary certificates) are `wrong_length`.
 */
export const validateOmsPolicy = (v: string): ValidationResult<CommonError> =>
  validateDigits(v, [16], luhn)

/** Validates a bank card number: 13–19 digits with the Luhn check; no payment-system detection. */
export const validateCard = (v: string): ValidationResult<CommonError> =>
  validateDigits(v, [13, 14, 15, 16, 17, 18, 19], luhn)

/** Validates a KIO (code of a foreign organization): 5 digits, no check digit. */
export const validateKio = (v: string): ValidationResult<'empty' | 'not_digits' | 'wrong_length'> =>
  validateDigits(v, [5], () => true) as ValidationResult<'empty' | 'not_digits' | 'wrong_length'>
