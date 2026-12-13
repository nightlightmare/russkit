// Sign, integer digits, optional fraction after a dot or a comma. U+2212 is the minus sign.
const AMOUNT = /^([+\-−]?)(\d+)(?:[.,](\d+))?$/

/**
 * Converts an amount into an exact count of minor units (e.g. kopecks), without floats.
 *
 * A `bigint` is already in minor units. A string may contain whitespace (thousands separators,
 * NBSP) and a decimal dot or comma. A number is read from its shortest decimal text
 * (`String(0.1 + 0.2)` is `'0.30000000000000004'`). Extra fraction digits are rounded half up,
 * away from zero.
 */
export function toMinorUnits(amount: number | string | bigint, minorUnits: number): bigint {
  if (typeof amount === 'bigint') return amount
  let text: string
  if (typeof amount === 'number') {
    if (!Number.isFinite(amount)) throw new RangeError(`Invalid amount: ${amount}`)
    // Integers may print in exponent form from 1e21; tiny fractions from 1e-7.
    text = Number.isInteger(amount)
      ? BigInt(amount).toString()
      : String(amount).includes('e')
        ? amount.toFixed(20)
        : String(amount)
  } else {
    text = amount.replace(/\s/g, '')
  }
  const match = AMOUNT.exec(text)
  if (!match) throw new RangeError(`Invalid amount: ${String(amount)}`)
  const [, sign, int = '', fraction = ''] = match
  let total = BigInt(int + fraction.slice(0, minorUnits).padEnd(minorUnits, '0'))
  if ((fraction[minorUnits] ?? '') >= '5') total++
  return sign && sign !== '+' ? -total : total
}
