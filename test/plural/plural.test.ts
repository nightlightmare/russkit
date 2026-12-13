import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  createPlural,
  type Forms,
  plural,
  pluralize,
  type PluralizeOptions,
  units,
} from '../../src/plural/index'

const FILE: Forms = ['файл', 'файла', 'файлов']
const NBSP = ' '

// Independent oracle: for integers the CLDR categories one/few/many map onto our three forms.
const oracle = new Intl.PluralRules('ru')
const index = { one: 0, few: 1, many: 2 } as const
const expected = (n: number): string =>
  FILE[index[oracle.select(n) as keyof typeof index]] ?? 'unreachable'

describe('plural', () => {
  it('matches Intl.PluralRules("ru") for 0..200', () => {
    for (let n = 0; n <= 200; n++) {
      expect([n, plural(n, FILE)]).toEqual([n, expected(n)])
    }
  })

  it('matches Intl.PluralRules("ru") for any safe integer', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: Number.MAX_SAFE_INTEGER }), (n) => {
        expect(plural(n, FILE)).toBe(expected(n))
      }),
    )
  })

  it('gives "many" for 11..14 in every hundred', () => {
    for (const n of [11, 12, 13, 14, 111, 112, 213, 1014, 1_000_011]) {
      expect(plural(n, FILE)).toBe('файлов')
    }
  })

  it('uses the "few" form for fractions', () => {
    expect(plural(0.5, FILE)).toBe('файла')
    expect(plural(1.5, FILE)).toBe('файла')
    expect(plural(2.25, FILE)).toBe('файла')
    expect(plural(11.5, FILE)).toBe('файла')
    expect(plural(-0.1, FILE)).toBe('файла')
  })

  it('takes the absolute value of negatives', () => {
    expect(plural(-1, FILE)).toBe('файл')
    expect(plural(-2, FILE)).toBe('файла')
    expect(plural(-5, FILE)).toBe('файлов')
    expect(plural(-11, FILE)).toBe('файлов')
    expect(plural(-21n, FILE)).toBe('файл')
    expect(plural(-0, FILE)).toBe('файлов')
  })

  it('handles bigint beyond 2^53 without precision loss', () => {
    // 10^17 + 1 is not representable as a number: Number() would round it to 10^17 ("many").
    const big = 10n ** 17n + 1n
    expect(Number(big) === 1e17).toBe(true)
    expect(plural(big, FILE)).toBe('файл')
    expect(plural(10n ** 30n + 1n, FILE)).toBe('файл')
    expect(plural(10n ** 30n + 3n, FILE)).toBe('файла')
    expect(plural(10n ** 30n + 11n, FILE)).toBe('файлов')
    expect(plural(0n, FILE)).toBe('файлов')
  })

  it('agrees for number and bigint on the same integer', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: -(2n ** 53n) + 1n, max: 2n ** 53n - 1n }), (n) => {
        expect(plural(n, FILE)).toBe(plural(Number(n), FILE))
      }),
    )
  })

  it('gives "many" for NaN and ±Infinity (documented)', () => {
    expect(plural(Number.NaN, FILE)).toBe('файлов')
    expect(plural(Number.POSITIVE_INFINITY, FILE)).toBe('файлов')
    expect(plural(Number.NEGATIVE_INFINITY, FILE)).toBe('файлов')
  })
})

describe('pluralize', () => {
  it('prefixes the number with a regular space', () => {
    expect(pluralize(1, FILE)).toBe('1 файл')
    expect(pluralize(12, FILE)).toBe('12 файлов')
    expect(pluralize(3, units.day)).toBe('3 дня')
    expect(pluralize(-2, FILE)).toBe('-2 файла')
    expect(pluralize(21n, FILE)).toBe('21 файл')
  })

  it('writes fractions with a decimal comma', () => {
    expect(pluralize(1.5, FILE)).toBe('1,5 файла')
    expect(pluralize(0.5, FILE)).toBe('0,5 файла')
    expect(pluralize(-2.25, FILE)).toBe('-2,25 файла')
  })

  it('does not group digits unless asked', () => {
    expect(pluralize(1234, FILE)).toBe('1234 файла')
    expect(pluralize(2n ** 64n, FILE)).toBe('18446744073709551616 файлов')
  })

  it('groups thousands with a non-breaking space when format is true', () => {
    expect(pluralize(1234, FILE, { format: true })).toBe(`1${NBSP}234 файла`)
    expect(pluralize(1_000_000, FILE, { format: true })).toBe(`1${NBSP}000${NBSP}000 файлов`)
    expect(pluralize(1234.5, FILE, { format: true })).toBe(`1${NBSP}234,5 файла`)
    expect(pluralize(2n ** 64n, FILE, { format: true })).toBe(
      `18${NBSP}446${NBSP}744${NBSP}073${NBSP}709${NBSP}551${NBSP}616 файлов`,
    )
  })

  it('passes Intl.NumberFormatOptions through', () => {
    expect(pluralize(1.5, FILE, { format: { minimumFractionDigits: 2 } })).toBe('1,50 файла')
    expect(pluralize(12345, FILE, { format: { useGrouping: false } })).toBe('12345 файлов')
  })

  it('chooses the form from the displayed number when formatting (ADR 0003)', () => {
    expect(pluralize(1, FILE, { format: { minimumFractionDigits: 1 } })).toBe('1,0 файла')
    expect(pluralize(1n, FILE, { format: { minimumFractionDigits: 1 } })).toBe('1,0 файла')
    expect(pluralize(21, FILE, { format: { minimumFractionDigits: 2 } })).toBe('21,00 файла')
    // Rounded away: 1.0004 prints as «1» (3 fraction digits by default), 1.5 as «2».
    expect(pluralize(1.0004, FILE, { format: true })).toBe('1 файл')
    expect(pluralize(1.5, FILE, { format: { maximumFractionDigits: 0 } })).toBe('2 файла')
    expect(pluralize(4.6, FILE, { format: { maximumFractionDigits: 0 } })).toBe('5 файлов')
    expect(pluralize(-1, FILE, { format: true })).toBe('-1 файл')
    expect(pluralize(Number.NaN, FILE, { format: true })).toMatch(/ файлов$/)
    // The displayed number, not the value: 5000 in compact notation is «5 тыс.».
    expect(pluralize(5000, FILE, { format: { notation: 'compact' } })).toBe(`5${NBSP}тыс. файлов`)
  })

  it('agrees with Intl.PluralRules given the same fraction digit options', () => {
    const digits = fc.record({
      minimumFractionDigits: fc.integer({ min: 0, max: 3 }),
      maximumFractionDigits: fc.integer({ min: 3, max: 5 }),
    })
    fc.assert(
      fc.property(fc.double({ min: -1e6, max: 1e6, noNaN: true }), digits, (n, format) => {
        const rules = new Intl.PluralRules('ru', format)
        const category = rules.select(n) as keyof typeof index | 'other'
        const word = FILE[category === 'other' ? 1 : index[category]]
        expect(pluralize(n, FILE, { format, hideNumber: true })).toBe(word)
      }),
    )
  })

  it('treats format: false like no option', () => {
    expect(pluralize(1234, FILE, { format: false })).toBe('1234 файла')
  })

  it('returns only the word with hideNumber', () => {
    expect(pluralize(5, FILE, { hideNumber: true })).toBe('файлов')
    expect(pluralize(1, FILE, { hideNumber: true, format: true })).toBe('файл')
    // The form still follows the formatted number, so it matches a number printed separately.
    expect(pluralize(1, FILE, { hideNumber: true, format: { minimumFractionDigits: 1 } })).toBe(
      'файла',
    )
  })

  it('prints NaN and Infinity as-is', () => {
    expect(pluralize(Number.NaN, FILE)).toBe('NaN файлов')
    expect(pluralize(Number.POSITIVE_INFINITY, FILE)).toBe('Infinity файлов')
  })
})

describe('createPlural', () => {
  it('binds the forms', () => {
    const files = createPlural(FILE)
    expect(files(2)).toBe('2 файла')
    expect(files(2n)).toBe('2 файла')
    expect(files(1234, { format: true })).toBe(`1${NBSP}234 файла`)
    expect(files(7, { hideNumber: true })).toBe('файлов')
  })
})

describe('units', () => {
  it('has three forms per unit that agree with the rule', () => {
    const cases: Record<keyof typeof units, [string, string, string]> = {
      second: ['1 секунда', '2 секунды', '5 секунд'],
      minute: ['1 минута', '2 минуты', '5 минут'],
      hour: ['1 час', '2 часа', '5 часов'],
      day: ['1 день', '2 дня', '5 дней'],
      week: ['1 неделя', '2 недели', '5 недель'],
      month: ['1 месяц', '2 месяца', '5 месяцев'],
      year: ['1 год', '2 года', '5 лет'],
      ruble: ['1 рубль', '2 рубля', '5 рублей'],
      kopeck: ['1 копейка', '2 копейки', '5 копеек'],
      item: ['1 штука', '2 штуки', '5 штук'],
      person: ['1 человек', '2 человека', '5 человек'],
    }
    expect(new Set(Object.keys(units))).toEqual(new Set(Object.keys(cases)))
    for (const [key, [one, few, many]] of Object.entries(cases)) {
      const forms = units[key as keyof typeof units]
      expect(pluralize(1, forms)).toBe(one)
      expect(pluralize(2, forms)).toBe(few)
      expect(pluralize(5, forms)).toBe(many)
    }
  })
})

describe('types', () => {
  it('matches the spec signatures', () => {
    expectTypeOf<Forms>().toEqualTypeOf<readonly [one: string, few: string, many: string]>()
    expectTypeOf(plural).toEqualTypeOf<(n: number | bigint, forms: Forms) => string>()
    expectTypeOf(pluralize).parameter(2).toEqualTypeOf<PluralizeOptions | undefined>()
    expectTypeOf<PluralizeOptions>().toEqualTypeOf<{
      format?: boolean | Intl.NumberFormatOptions
      hideNumber?: boolean
    }>()
    expectTypeOf(createPlural(FILE)).toEqualTypeOf<
      (n: number | bigint, opts?: Parameters<typeof pluralize>[2]) => string
    >()
    expectTypeOf(units.day).toEqualTypeOf<Forms>()
    // @ts-expect-error two forms are not enough
    expectTypeOf(plural).toBeCallableWith(1, ['файл', 'файла'])
  })
})
