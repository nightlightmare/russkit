/** Word forms after a number: `[one, few, many]`, e.g. `['файл', 'файла', 'файлов']`. */
export type Forms = readonly [one: string, few: string, many: string]

/**
 * Picks the form index for `n`: 0 = one, 1 = few, 2 = many.
 *
 * The absolute value is used. Fractions take "few" (1,5 файла). Integers ending in 11–14 take
 * "many". `NaN` and `±Infinity` take "many". `bigint` is handled exactly, at any size.
 */
export function formIndex(n: number | bigint): 0 | 1 | 2 {
  if (typeof n === 'number') {
    if (!Number.isFinite(n)) return 2
    if (!Number.isInteger(n)) return 1
  }
  // `%` keeps the sign, so normalise the two-digit tail to 0..99. Exact for bigint and doubles.
  let tail = typeof n === 'bigint' ? Number(n % 100n) : n % 100
  if (tail < 0) tail = -tail
  const last = tail % 10
  return tail > 10 && tail < 15 ? 2 : last === 1 ? 0 : last > 1 && last < 5 ? 1 : 2
}
