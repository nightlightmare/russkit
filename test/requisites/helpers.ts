// Independent reference implementations used by the tests to build valid values.
// They deliberately do not import anything from src; the weights come from the shared fixture.
import requisites from '../../fixtures/requisites.json' with { type: 'json' }
import classifiers from '../../fixtures/requisites-classifiers.json' with { type: 'json' }

export const INN_WEIGHTS: readonly number[] = requisites.weights.inn
const ACCOUNT_WEIGHTS: readonly number[] = requisites.weights.account

/** Remainder `Σ dᵢ·wᵢ mod 11` with the last `n` INN weights. */
export function innRemainder(digits: string, n: number): number {
  const w = INN_WEIGHTS.slice(11 - n)
  let s = 0
  for (let i = 0; i < n; i++) s += Number(digits[i]) * (w[i] ?? 0)
  return s % 11
}

export function makeInn10(base9: string): string {
  return base9 + (innRemainder(base9, 9) % 10)
}

export function makeInn12(base10: string): string {
  const d11 = base10 + (innRemainder(base10, 10) % 10)
  return d11 + (innRemainder(d11, 11) % 10)
}

/** Weighted sum of the 23-digit key with the cyclic 7,1,3 weights. */
export function accountKeySum(key: string): number {
  let s = 0
  for (let i = 0; i < key.length; i++) s += Number(key[i]) * (ACCOUNT_WEIGHTS[i % 3] ?? 0)
  return s
}

/**
 * Builds a valid 20-digit account from 19 free digits by computing the control digit at
 * position 9 (index 8), as banks do. `prefix` is the 3-digit BIK part of the key.
 */
export function makeAccount(prefix: string, free19: string): string {
  const draft = `${free19.slice(0, 8)}0${free19.slice(8)}`
  // Position 9 of the account is index 11 of the key: weight 3, and 3·7 ≡ 1 (mod 10).
  const x = (((10 - (accountKeySum(prefix + draft) % 10)) % 10) * 7) % 10
  return `${draft.slice(0, 8)}${x}${draft.slice(9)}`
}

/** Every value that differs from `v` in exactly one digit. */
export function mutations(v: string): string[] {
  const out: string[] = []
  for (let i = 0; i < v.length; i++) {
    for (let d = 0; d <= 9; d++) {
      if (String(d) !== v[i]) out.push(v.slice(0, i) + d + v.slice(i + 1))
    }
  }
  return out
}

export function toFullWidth(s: string): string {
  return s.replace(/\d/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0xfee0))
}

const OKPO = classifiers.weights

/** First-pass (`start = 1`) or second-pass (`start = 3`) OKPO remainder over `digits`. */
export function okpoRemainder(digits: string, start: number): number {
  let s = 0
  for (let i = 0; i < digits.length; i++) {
    s += Number(digits[i]) * (((start - 1 + i) % OKPO.cycle) + 1)
  }
  return s % OKPO.modulus
}

/** The OKPO check digit of the digits before it (Rosstat method). */
export function okpoCheckDigit(digits: string): number {
  const r = okpoRemainder(digits, OKPO.first)
  return (r === 10 ? okpoRemainder(digits, OKPO.second) : r) % 10
}

export const makeOkpo = (base: string): string => base + okpoCheckDigit(base)

/** Luhn sum of `digits` mod 10: doubles every second digit from the right (0 for a valid value). */
export function luhnRemainder(digits: string): number {
  let s = 0
  for (let i = 0; i < digits.length; i++) {
    const d = Number(digits[digits.length - 1 - i])
    s += i % 2 ? (d * 2 > 9 ? d * 2 - 9 : d * 2) : d
  }
  return s % 10
}

/** Appends the Luhn check digit to `base`. */
export const makeLuhn = (base: string): string => base + ((10 - luhnRemainder(`${base}0`)) % 10)

/** Every value obtained by swapping two different adjacent digits of `v`. */
export function transpositions(v: string): { value: string; pair: string }[] {
  const out: { value: string; pair: string }[] = []
  for (let i = 0; i + 1 < v.length; i++) {
    const a = v[i]!
    const b = v[i + 1]!
    if (a !== b) out.push({ value: v.slice(0, i) + b + a + v.slice(i + 2), pair: a + b })
  }
  return out
}
