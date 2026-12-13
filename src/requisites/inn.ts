import { validateDigits, weightedSum } from './checksum'
import type { CommonError, ValidationResult } from './types'

// The 12-digit INN weights; shorter keys use a suffix of this list.
const W = [3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8]

/** Control digit over the first `n` digits: weighted sum mod 11 mod 10. */
const key = (d: string, n: number): number => (weightedSum(d, W.slice(11 - n)) % 11) % 10

/**
 * Validates an INN: 10 digits for a legal entity, 12 for an individual or sole proprietor.
 * A valid result carries `kind`.
 */
export function validateInn(
  v: string,
): ValidationResult<CommonError> & { kind?: 'legal' | 'individual' } {
  const r = validateDigits(v, [10, 12], (d) =>
    d.length === 10 ? key(d, 9) === +d[9]! : key(d, 10) === +d[10]! && key(d, 11) === +d[11]!,
  )
  return r.valid ? { ...r, kind: r.normalized.length === 10 ? 'legal' : 'individual' } : r
}
