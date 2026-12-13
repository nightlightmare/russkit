import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { type Gender, numberToWords } from '../../src/words/index'
import { DICTIONARY, wordsToNumber } from './helpers'
import wordsJson from '../../fixtures/words.json' with { type: 'json' }
import { type Case, casesOf, check, fixture as typed, title } from '../fixtures'

interface Reference {
  n: string
  gender?: Gender
  words: string
}
const fixture = typed<{ numbers: { values: Reference[] }; cases: Case[] }>(wordsJson)
const references = fixture.numbers.values.map(({ n, gender, words }) => ({
  n: BigInt(n),
  gender,
  words,
}))

describe('numberToWords', () => {
  it('has 300+ hand-written references', () => {
    expect(references.length).toBeGreaterThanOrEqual(300)
  })

  it.each(references)('$n $gender → $words', ({ n, gender, words }) => {
    expect(numberToWords(n, gender ? { gender } : undefined)).toBe(words)
  })

  const safe = references.filter(
    ({ n }) => n >= -Number.MAX_SAFE_INTEGER && n <= Number.MAX_SAFE_INTEGER,
  )
  it.each(safe)('$n $gender as number → $words', ({ n, gender, words }) => {
    expect(numberToWords(Number(n), gender ? { gender } : {})).toBe(words)
  })

  it.each(casesOf(fixture.cases, 'numberToWords').map((c) => [title(c), c] as const))(
    '%s',
    (_, c) => {
      check({ numberToWords }, c)
    },
  )

  it('defaults to the masculine gender', () => {
    expect(numberToWords(1)).toBe(numberToWords(1, { gender: 'm' }))
  })

  it('spells integer doubles above 2^53 by their exact value', () => {
    expect(numberToWords(2 ** 60)).toBe(numberToWords(2n ** 60n))
  })

  const gender = fc.constantFrom<Gender>('m', 'f', 'n')

  it('round-trips through wordsToNumber for 0..10^12 with dictionary words only', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: 0n, max: 10n ** 12n }), gender, (n, g) => {
        const words = numberToWords(n, { gender: g })
        expect(words).not.toBe('')
        expect(words).not.toMatch(/ {2}|^ | $/)
        for (const word of words.split(' ')) expect(DICTIONARY.has(word)).toBe(true)
        expect(wordsToNumber(words)).toBe(n)
      }),
    )
  })

  it('round-trips for the whole supported range, negatives included', () => {
    const max = 10n ** 21n - 1n
    fc.assert(
      fc.property(fc.bigInt({ min: -max, max }), (n) => {
        expect(wordsToNumber(numberToWords(n))).toBe(n)
      }),
    )
  })

  it('round-trips for safe integers passed as number', () => {
    fc.assert(
      fc.property(fc.maxSafeInteger(), (n) => {
        expect(wordsToNumber(numberToWords(n))).toBe(BigInt(n))
      }),
    )
  })

  it('has the spec signature', () => {
    expectTypeOf(numberToWords).parameter(0).toEqualTypeOf<number | bigint>()
    expectTypeOf(numberToWords).parameter(1).toEqualTypeOf<{ gender?: Gender } | undefined>()
    expectTypeOf(numberToWords).toBeCallableWith(5)
    // @ts-expect-error: the gender is 'm' | 'f' | 'n'
    expectTypeOf(numberToWords).toBeCallableWith(5, { gender: 'x' })
    expectTypeOf(numberToWords).returns.toEqualTypeOf<string>()
    expectTypeOf<Gender>().toEqualTypeOf<'m' | 'f' | 'n'>()
  })
})
