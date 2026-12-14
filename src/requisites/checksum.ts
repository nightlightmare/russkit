import type { CommonError, ValidationResult } from './types'

/**
 * Removes whitespace (including NBSP) and hyphen/dash characters, and maps full-width digits
 * to ASCII.
 */
export function normalize(v: string): string {
  return v
    .replace(/[\s\-‐-―−－]/g, '')
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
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
 * through 1–10, sum mod 11; on remainder 10, weights 3, 4, 5… (cycling) and mod 11 again;
 * still 10 → 0.
 */
export function rosstatKey(d: string): number {
  let r = 10
  for (let start = 0; start < 3 && r === 10; start += 2) {
    r = 0
    for (let i = 0; i < d.length; i++) r += +d[i]! * (((start + i) % 10) + 1)
    r %= 11
  }
  return r % 10
}
