import { validateDigits } from './checksum'
import { validateBik } from './bik'
import type { CommonError, ValidationResult } from './types'

/**
 * Checks a 20-digit account against a 3-digit prefix derived from the BIK: weights 7, 1, 3
 * repeat over the 23-digit key and the sum of the products must be divisible by 10. Accounts
 * starting with `keyless` have no control key and skip the sum.
 */
function check(
  account: string,
  bik: string,
  prefix: (bik: string) => string,
  keyless?: string,
): ValidationResult<CommonError | 'invalid_bik'> {
  return validateDigits<'invalid_bik'>(account, [20], (d) => {
    const b = validateBik(bik)
    if (!b.valid) return 'invalid_bik'
    const key = prefix(b.normalized) + d
    let s = 0
    for (let i = 0; i < 23; i++) s += +key[i]! * [7, 1, 3][i % 3]!
    return d[0] === keyless || s % 10 === 0
  })
}

/**
 * Validates a settlement account: the key is the last 3 digits of the BIK + the account.
 * Treasury accounts (starting with `0`) have no control key: only their format and the BIK are
 * checked.
 */
export function validateAccount(
  account: string,
  bik: string,
): ValidationResult<CommonError | 'invalid_bik'> {
  return check(account, bik, (b) => b.slice(6), '0')
}

/** Validates a correspondent account: the key is `0` + digits 5–6 of the BIK + the account. */
export function validateCorrAccount(
  account: string,
  bik: string,
): ValidationResult<CommonError | 'invalid_bik'> {
  return check(account, bik, (b) => `0${b.slice(4, 6)}`)
}
