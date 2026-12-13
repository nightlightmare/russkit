import { formIndex } from '../plural/rule'
import { type Gender, spellTriad } from './dictionary'
import { scaleGender, SCALES } from './scales'

export type { Gender } from './dictionary'

/** Spells an integer; `gender` applies to the last group only. */
export function spell(n: bigint, gender: Gender): string {
  if (n === 0n) return 'ноль'
  const words: string[] = n < 0n ? ['минус'] : []
  const digits = (n < 0n ? -n : n).toString()
  let group = Math.ceil(digits.length / 3) - 1
  if (group > SCALES.length) throw new RangeError(`Number is too large: ${n}`)
  for (let end = digits.length - group * 3; group >= 0; group--, end += 3) {
    const value = +digits.slice(Math.max(0, end - 3), end)
    if (!value) continue
    const scale = SCALES[group - 1]
    spellTriad(value, scale ? scaleGender(group - 1) : gender, words)
    if (scale) words.push(scale[formIndex(value)])
  }
  return words.join(' ')
}

/**
 * Spells an integer in Russian words. The gender (default `'m'`) applies to the last group and
 * picks один/одна/одно, два/две. Negative numbers get «минус». Integers up to 10^36 − 1.
 *
 * @example numberToWords(2, { gender: 'f' }) // 'две'
 * @example numberToWords(1_000_001n) // 'один миллион один'
 * @throws {RangeError} for fractions, `NaN`, `±Infinity` and |n| ≥ 10^36.
 */
export function numberToWords(n: number | bigint, opts?: { gender?: Gender }): string {
  if (typeof n === 'number' && !Number.isInteger(n)) {
    throw new RangeError(`Not an integer: ${n}`)
  }
  return spell(BigInt(n), opts?.gender ?? 'm')
}
