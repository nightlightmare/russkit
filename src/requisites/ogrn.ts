import { remainder, validateDigits } from './checksum'
import type { CommonError, ValidationResult } from './types'

/** Validates an OGRN (13 digits): the first 12 as a number mod 11 mod 10 = the 13th. */
export function validateOgrn(v: string): ValidationResult<CommonError> {
  return validateDigits(v, [13], (d) => remainder(d.slice(0, 12), 11) % 10 === +d[12]!)
}

/** Validates an OGRNIP (15 digits): the first 14 as a number mod 13 mod 10 = the 15th. */
export function validateOgrnip(v: string): ValidationResult<CommonError> {
  return validateDigits(v, [15], (d) => remainder(d.slice(0, 14), 13) % 10 === +d[14]!)
}
