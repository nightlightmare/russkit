import { fail } from './dictionary'

// Sign, integer digits, optional fraction after a dot or a comma. U+2212 is the minus sign.
const AMOUNT = /^(?:\+|([-\u2212]))?(\d+)(?:[.,](\d+))?$/

/**
 * Scales a decimal amount by 10^`minorUnits` into an exact count of minor units (e.g. kopecks),
 * without floats.
 *
 * Every input is read from its decimal text. A string may contain whitespace (thousands
 * separators, NBSP) and a decimal dot or comma. A number is read from its shortest decimal text
 * (`String(0.1 + 0.2)` is `'0.30000000000000004'`), so `NaN`, `±Infinity` and numbers printed in
 * exponent form (|n| ≥ 1e21 or < 1e-6) are rejected. Extra fraction digits are rounded half up,
 * away from zero. With `integer`, any fraction is rejected instead.
 */
export function toMinorUnits(
  amount: number | string | bigint,
  minorUnits: number,
  integer?: boolean,
): bigint {
  const match = AMOUNT.exec(String(amount).replace(/\s/g, ''))
  const [, sign, int = '', fraction = ''] =
    (match?.[3] && integer ? 0 : match) || fail('amount', amount)
  let total = BigInt(int + fraction.slice(0, minorUnits).padEnd(minorUnits, '0'))
  if (+(fraction[minorUnits] ?? 0) > 4) total++
  return sign ? -total : total
}
