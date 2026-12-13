import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import type { Forms } from '../../src/plural/index'
import {
  type AmountOptions,
  amountInWords,
  amountInWordsFromMinor,
  type CurrencyCode,
  type CurrencyDef,
  currencies,
  type Gender,
} from '../../src/words/index'
import wordsJson from '../../fixtures/words.json' with { type: 'json' }
import { type Case, check, fixture as typed, title } from '../fixtures'
import { wordsToNumber } from './helpers'

const fixture = typed<{ currencies: Record<CurrencyCode, CurrencyDef>; cases: Case[] }>(wordsJson)
const amountCases = fixture.cases.filter((c) => c.call !== 'numberToWords')

describe('shared fixtures', () => {
  it.each(amountCases.map((c) => [title(c), c] as const))('%s', (_, c) => {
    check({ amountInWords, amountInWordsFromMinor }, c)
  })
})

describe('amountInWords', () => {
  it('reads the integer part back with wordsToNumber', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: 0n, max: 10n ** 14n }), (kopecks) => {
        const text = amountInWordsFromMinor(kopecks, { minor: 'words', capitalize: false })
        const match = /^(.+) рубл(?:ь|я|ей) (.+) копе(?:йка|йки|ек)$/.exec(text)
        expect(match).not.toBeNull()
        expect(wordsToNumber(match?.[1] ?? '')).toBe(kopecks / 100n)
        expect(wordsToNumber(match?.[2] ?? '')).toBe(kopecks % 100n)
        expect(text).not.toMatch(/ {2}/)
      }),
    )
  })

  it('gives the same result for a string and its kopecks via amountInWordsFromMinor', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: -(10n ** 23n) + 1n, max: 10n ** 23n - 1n }), (kopecks) => {
        const abs = kopecks < 0n ? -kopecks : kopecks
        const s = `${kopecks < 0n ? '-' : ''}${abs / 100n},${String(abs % 100n).padStart(2, '0')}`
        expect(amountInWords(s)).toBe(amountInWordsFromMinor(kopecks))
      }),
    )
  })

  it('gives the same result for a bigint and its number', () => {
    fc.assert(
      fc.property(fc.maxSafeInteger(), (n) => {
        expect(amountInWords(BigInt(n))).toBe(amountInWords(n))
        expect(amountInWords(BigInt(n))).toBe(amountInWordsFromMinor(BigInt(n) * 100n))
      }),
    )
  })

  it('has the spec signature', () => {
    expectTypeOf(amountInWords).parameter(0).toEqualTypeOf<number | string | bigint>()
    expectTypeOf(amountInWords).parameter(1).toEqualTypeOf<AmountOptions | undefined>()
    expectTypeOf<AmountOptions['currency']>().toEqualTypeOf<
      keyof typeof currencies | CurrencyDef | undefined
    >()
    expectTypeOf<AmountOptions['minor']>().toEqualTypeOf<'digits' | 'words' | 'none' | undefined>()
    expectTypeOf(amountInWords).returns.toEqualTypeOf<string>()
    // @ts-expect-error: unknown currency code
    expectTypeOf(amountInWords).toBeCallableWith(1, { currency: 'GBP' })
  })
})

describe('amountInWordsFromMinor', () => {
  it('has the decided signature', () => {
    expectTypeOf(amountInWordsFromMinor).parameter(0).toEqualTypeOf<bigint | number | string>()
    expectTypeOf(amountInWordsFromMinor).parameter(1).toEqualTypeOf<AmountOptions | undefined>()
    expectTypeOf(amountInWordsFromMinor).returns.toEqualTypeOf<string>()
  })
})

describe('currencies', () => {
  it('equals the fixture: the six spec currencies, each with 2 minor digits', () => {
    expect(currencies).toEqual(fixture.currencies)
    for (const def of Object.values(currencies)) expect(def.minorUnits).toBe(2)
  })

  it('has the spec types', () => {
    expectTypeOf(currencies).toEqualTypeOf<Record<CurrencyCode, CurrencyDef>>()
    expectTypeOf<CurrencyCode>().toEqualTypeOf<'RUB' | 'USD' | 'EUR' | 'CNY' | 'KZT' | 'BYN'>()
    expectTypeOf<CurrencyDef>().toEqualTypeOf<{
      major: { forms: Forms; gender: Gender }
      minor: { forms: Forms; gender: Gender }
      minorUnits: number
    }>()
  })
})
