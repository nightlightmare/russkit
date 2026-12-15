import type { CommonError, ValidationResult } from './types'

/**
 * Removes whitespace (including NBSP) and hyphen/dash characters, and maps full-width digits
 * to ASCII.
 */
export function normalize(v: string): string {
  return v.replace(/[\s\-‐-―−－]/g, '').replace(/[０-９]/g, (c) => String(c.charCodeAt(0) - 0xff10))
}

/** `Σ dᵢ·wᵢ` over the first `weights.length` digits of `d`. */
export function weightedSum(d: string, weights: readonly number[]): number {
  let s = 0
  for (let i = 0; i < weights.length; i++) s += +d[i]! * weights[i]!
  return s
}

/** Remainder of the decimal number `d` divided by `m`, digit by digit (no precision loss). */
export function remainder(d: string, m: number): number {
  let r = 0
  for (const c of d) r = (r * 10 + +c) % m
  return r
}

export const fail = <E extends string>(error: E): { valid: false; error: E } => ({
  valid: false,
  error,
})

/**
 * Shared pipeline: normalize, then `empty` → `not_digits` → `wrong_length` → `check`.
 * `check` returns `true` when valid, `false` for `checksum`, or another error code.
 */
export function validateDigits<E extends string = never>(
  v: string,
  lengths: readonly number[],
  check: (d: string) => boolean | NoInfer<E>,
): ValidationResult<CommonError | E> {
  const d = normalize(v)
  if (!d) return fail('empty')
  if (/\D/.test(d)) return fail('not_digits')
  if (!lengths.includes(d.length)) return fail('wrong_length')
  const r = check(d)
  return r === true ? { valid: true, normalized: d } : fail(r || 'checksum')
}

/**
 * Rosstat check digit (OKPO method) of the digits `d` before it: weights 1, 2, 3… cycling
 * through 1–10, sum mod 11; on remainder 10, weights 3, 4, 5… (cycling, `s = 2`) and mod 11
 * again; still 10 → 0.
 */
export function rosstatKey(d: string, s = 0): number {
  const r = [...d].reduce((a, c, i) => a + +c * (((s + i) % 10) + 1), 0) % 11
  return r < 10 ? r : s ? 0 : rosstatKey(d, 2)
}

/**
 * Luhn check (ISO/IEC 7812-1): every second digit from the right is doubled and replaced by its
 * digit sum; valid when the total ≡ 0 mod 10. Only the total mod 10 matters, so `⌊2.2·c⌋` (2c for
 * c < 5, 2c + 1 ≡ 2c − 9 for c ≥ 5) stands for the digit sum of 2c.
 */
export const luhn = (d: string): boolean =>
  [...d].reduce((s, c, i) => s + ((+c * ((d.length - i) % 2 || 2.2)) | 0), 0) % 10 < 1
