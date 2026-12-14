import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { type Case, declineNumber, type Gender, numberToWords } from '../../src/words/index'
import casesJson from '../../fixtures/words-cases.json' with { type: 'json' }
import { type Case as FixtureCase, check, fixture as typed, title } from '../fixtures'

interface Reference {
  n: string
  gender?: Gender
  forms: string[]
}
const fixture = typed<{
  numbers: { cases: Case[]; values: Reference[] }
  dictionary: { values: Record<string, number>; scales: Record<string, number> }
  cases: FixtureCase[]
}>(casesJson)
const CASES = fixture.numbers.cases
const { values: VALUES, scales: SCALES } = fixture.dictionary

const references = fixture.numbers.values.flatMap(({ n, gender, forms }) =>
  CASES.map((grammaticalCase, i) => ({ n: BigInt(n), gender, grammaticalCase, words: forms[i] })),
)

/** Reads a declined numeral back with the fixture's case dictionary; throws on unknown words. */
function read(text: string): bigint {
  const words = text.split(' ')
  const negative = words[0] === 'минус'
  if (negative) words.shift()
  let total = 0n
  let group = 0n
  for (const word of words) {
    const value = VALUES[word]
    const scale = SCALES[word]
    if (value !== undefined) group += BigInt(value)
    else if (scale !== undefined && group) {
      total += group * 1000n ** BigInt(scale)
      group = 0n
    } else throw new Error(`unknown or misplaced word: ${word} in ${text}`)
  }
  total += group
  return negative ? -total : total
}

describe('declineNumber', () => {
  it.each(references)(
    '$n $gender $grammaticalCase → $words',
    ({ n, gender, grammaticalCase, words }) => {
      expect(declineNumber(n, grammaticalCase, gender ? { gender } : undefined)).toBe(words)
    },
  )

  const safe = references.filter(({ n }) => n >= -(2n ** 53n) && n <= 2n ** 53n)
  it.each(safe)(
    '$n as number $gender $grammaticalCase',
    ({ n, gender, grammaticalCase, words }) => {
      expect(declineNumber(Number(n), grammaticalCase, gender ? { gender } : {})).toBe(words)
    },
  )

  it.each(fixture.cases.map((c) => [title(c), c] as const))('%s', (_, c) => {
    check({ declineNumber }, c)
  })

  it('covers 0–30 in every case', () => {
    const covered = new Set(references.map(({ n }) => n))
    for (let n = 0n; n <= 30n; n++) expect(covered.has(n)).toBe(true)
  })

  it('has the README examples', () => {
    expect(declineNumber(30, 'genitive')).toBe('тридцати')
    expect(declineNumber(2345, 'instrumental', { gender: 'f' })).toBe(
      'двумя тысячами тремястами сорока пятью',
    )
    expect(declineNumber(5000, 'dative')).toBe('пяти тысячам')
    expect(declineNumber(21n, 'prepositional', { gender: 'f' })).toBe('двадцати одной')
    expect(declineNumber(2, 'accusative', { animate: true })).toBe('двух')
    expect(declineNumber(22, 'accusative', { animate: true })).toBe('двадцать два')
    expect(declineNumber(-3, 'genitive')).toBe('минус трех')
  })

  const gender = fc.constantFrom<Gender>('m', 'f', 'n')
  const grammaticalCase = fc.constantFrom(...CASES)
  const max = 10n ** 21n - 1n

  it('equals numberToWords in the nominative', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: -max, max }), gender, fc.boolean(), (n, g, animate) => {
        expect(declineNumber(n, 'nominative', { gender: g, animate })).toBe(
          numberToWords(n, { gender: g }),
        )
      }),
    )
  })

  it('writes only dictionary words, with single spaces, and reads back as n', () => {
    fc.assert(
      fc.property(
        fc.bigInt({ min: -max, max }),
        grammaticalCase,
        gender,
        fc.boolean(),
        (n, c, g, animate) => {
          const words = declineNumber(n, c, { gender: g, animate })
          expect(words).not.toMatch(/ {2}|^ | $|ё/)
          expect(read(words)).toBe(n)
        },
      ),
    )
  })

  it('declines number and bigint alike', () => {
    fc.assert(
      fc.property(fc.maxSafeInteger(), grammaticalCase, (n, c) => {
        expect(declineNumber(n, c)).toBe(declineNumber(BigInt(n), c))
      }),
    )
  })

  it('only changes 1–4 and a final один in the animate accusative', () => {
    fc.assert(
      fc.property(
        fc.bigInt({ min: 0n, max: 10n ** 9n }).filter((n) => n < 1n || n > 4n),
        gender,
        (n, g) => {
          const inanimate = declineNumber(n, 'accusative', { gender: g })
          expect(declineNumber(n, 'accusative', { gender: g, animate: true })).toBe(
            inanimate.replace(/(^| )один$/, '$1одного'),
          )
        },
      ),
    )
  })

  it('has the spec signature', () => {
    expectTypeOf(declineNumber).parameter(0).toEqualTypeOf<number | bigint>()
    expectTypeOf(declineNumber).parameter(1).toEqualTypeOf<Case>()
    expectTypeOf(declineNumber)
      .parameter(2)
      .toEqualTypeOf<{ gender?: Gender; animate?: boolean } | undefined>()
    // @ts-expect-error: the case is required
    expectTypeOf(declineNumber).toBeCallableWith(5)
    // @ts-expect-error: no vocative
    expectTypeOf(declineNumber).toBeCallableWith(5, 'vocative')
    expectTypeOf(declineNumber).returns.toEqualTypeOf<string>()
    expectTypeOf<Case>().toEqualTypeOf<
      'nominative' | 'genitive' | 'dative' | 'accusative' | 'instrumental' | 'prepositional'
    >()
  })
})
