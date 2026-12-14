import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import type { Forms } from '../../src/plural/index'
import {
  amountInWords,
  decimalToWords,
  type Gender,
  numberToWords,
  percentToWords,
} from '../../src/words/index'
import { formIndex } from '../../src/plural/rule'
import readme from '../../README.md?raw'
import decimalsJson from '../../fixtures/words-decimals.json' with { type: 'json' }
import { check, fixture, title } from '../fixtures'
import { wordsToNumber } from './helpers'

const { cases } = fixture(decimalsJson)
const TON = { forms: ['тонна', 'тонны', 'тонн'], gender: 'f' } as const
const DENOMINATORS = ['десят', 'сот', 'тысячн', 'десятитысячн', 'стотысячн', 'миллионн']

describe('shared fixtures', () => {
  it.each(cases.map((c) => [title(c), c] as const))('%s', (_, c) => {
    check({ decimalToWords, percentToWords }, c)
  })
})

/** The result, or `'RangeError'` when the call throws. */
const read = (n: number): string => {
  try {
    return decimalToWords(n)
  } catch {
    return 'RangeError'
  }
}

const gender = fc.constantFrom<Gender>('m', 'f', 'n')
const forms = fc.tuple(fc.string(), fc.string(), fc.string())

describe('decimalToWords', () => {
  it('spells integers as numberToWords in the unit gender, followed by the plural form', () => {
    fc.assert(
      fc.property(
        fc.bigInt({ min: -(10n ** 21n) + 1n, max: 10n ** 21n - 1n }),
        gender,
        forms,
        (n, g, f) => {
          const words = numberToWords(n, { gender: g })
          expect(decimalToWords(n, { unit: { forms: f, gender: g } })).toBe(
            `${words} ${f[formIndex(n)]}`,
          )
          expect(decimalToWords(String(n), { unit: { forms: f, gender: g } })).toBe(
            `${words} ${f[formIndex(n)]}`,
          )
        },
      ),
    )
  })

  it('spells both parts as written and reads them back', () => {
    fc.assert(
      fc.property(
        fc.bigInt({ min: 0n, max: 10n ** 21n - 1n }),
        fc.stringMatching(/^\d{1,6}$/),
        fc.boolean(),
        (whole, digits, negative) => {
          const text = decimalToWords(`${negative ? '-' : ''}${whole}.${digits}`, { unit: TON })
          const match = /^(минус )?(.+) цел(?:ая|ых) (.+) ([а-я]+)(?:ая|ых) тонны$/.exec(text)
          expect(match).not.toBeNull()
          const [, minus, int = '', fraction = '', denominator] = match ?? []
          expect(!!minus).toBe(negative && /[1-9]/.test(`${whole}${digits}`))
          expect(wordsToNumber(int)).toBe(whole)
          expect(wordsToNumber(fraction)).toBe(BigInt(digits))
          expect(denominator).toBe(DENOMINATORS[digits.length - 1])
          expect(text).toContain(formIndex(whole) ? 'целых' : 'целая')
          expect(text).not.toMatch(/ {2}/)
        },
      ),
    )
  })

  it('spells an integer without a unit in the masculine', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: -(10n ** 21n) + 1n, max: 10n ** 21n - 1n }), (n) => {
        expect(decimalToWords(n)).toBe(numberToWords(n))
      }),
    )
  })

  it('reads a number as String(n)', () => {
    fc.assert(
      fc.property(fc.double({ min: -1e15, max: 1e15, noNaN: true }), (n) => {
        const s = String(n)
        expect(read(n)).toBe(/e|\.\d{7}/.test(s) ? 'RangeError' : decimalToWords(s))
      }),
    )
  })

  it('names the invalid input in the error', () => {
    expect(() => decimalToWords('1.1234567')).toThrow('Invalid number: 1.1234567')
    expect(() => decimalToWords('x')).toThrow('Invalid number: x')
  })

  it('leaves amountInWords rounding unchanged', () => {
    expect(amountInWords('1.125')).toBe('Один рубль 13 копеек')
    expect(() => amountInWords('1.5x')).toThrow('Invalid amount: 1.5x')
  })

  it('has the spec signature', () => {
    expectTypeOf(decimalToWords).parameter(0).toEqualTypeOf<number | string | bigint>()
    expectTypeOf(decimalToWords)
      .parameter(1)
      .toEqualTypeOf<{ unit?: { forms: Forms; gender: Gender } } | undefined>()
    expectTypeOf(decimalToWords).returns.toEqualTypeOf<string>()
    expectTypeOf(percentToWords).parameters.toEqualTypeOf<[value: number | string | bigint]>()
  })
})

describe('percentToWords', () => {
  it('is decimalToWords with the unit процент', () => {
    const unit = { forms: ['процент', 'процента', 'процентов'] as const, gender: 'm' as const }
    fc.assert(
      fc.property(fc.stringMatching(/^-?\d{1,21}(\.\d{1,6})?$/), (s) => {
        expect(percentToWords(s)).toBe(decimalToWords(s, { unit }))
      }),
    )
  })
})

describe('README', () => {
  // Every `call // 'result'` line of the README section runs as a test (a doctest).
  const block = /### Дроби и проценты прописью\n+```ts\n([^`]+)```/.exec(readme)?.[1] ?? ''
  const examples = [...block.matchAll(/^(.+?) \/\/ '(.+?)'/gm)].map((m) => [m[1], m[2]])

  it('has the examples', () => {
    expect(examples.length).toBeGreaterThanOrEqual(6)
  })

  it.each(examples)('%s', (code, expected) => {
    const run = new Function(
      'decimalToWords',
      'percentToWords',
      `const ton = { forms: ['тонна', 'тонны', 'тонн'], gender: 'f' }; return ${code}`,
    ) as (...fns: unknown[]) => unknown
    expect(run(decimalToWords, percentToWords)).toBe(expected)
  })
})
