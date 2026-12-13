import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  createPlural,
  type Forms,
  plural,
  pluralize,
  type PluralizeOptions,
  type Units,
  units,
} from '../../src/plural/index'
import pluralJson from '../../fixtures/plural.json' with { type: 'json' }
import { type Case, check, fixture as typed, title } from '../fixtures'

const FILE: Forms = ['файл', 'файла', 'файлов']
const NBSP = ' '

// Independent oracle: for integers the CLDR categories one/few/many map onto our three forms.
const oracle = new Intl.PluralRules('ru')
const index = { one: 0, few: 1, many: 2 } as const
const expected = (n: number): string =>
  FILE[index[oracle.select(n) as keyof typeof index]] ?? 'unreachable'

const fixture = typed<{
  forms: Forms
  integerCategories: { categories: (keyof typeof index)[] }
  units: Record<keyof Units, Forms>
  cases: Case[]
}>(pluralJson)

describe('shared fixtures', () => {
  it.each(fixture.cases.map((c) => [title(c), c] as const))('%s', (_, c) => {
    check({ plural, pluralize }, c)
  })

  it('uses the same forms as this suite', () => {
    expect(fixture.forms).toEqual(FILE)
  })

  it('has integer categories that match Intl.PluralRules("ru")', () => {
    expect(fixture.integerCategories.categories).toEqual(
      fixture.integerCategories.categories.map((_, n) => oracle.select(n)),
    )
  })
})

describe('plural', () => {
  it('matches the fixture categories for 0..200', () => {
    fixture.integerCategories.categories.forEach((category, n) => {
      expect([n, plural(n, FILE)]).toEqual([n, FILE[index[category]]])
      expect([n, plural(BigInt(n), FILE)]).toEqual([n, FILE[index[category]]])
    })
  })

  it('matches Intl.PluralRules("ru") for any safe integer', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: Number.MAX_SAFE_INTEGER }), (n) => {
        expect(plural(n, FILE)).toBe(expected(n))
      }),
    )
  })

  it('agrees for number and bigint on the same integer', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: -(2n ** 53n) + 1n, max: 2n ** 53n - 1n }), (n) => {
        expect(plural(n, FILE)).toBe(plural(Number(n), FILE))
      }),
    )
  })
})

describe('pluralize', () => {
  it('passes Intl.NumberFormatOptions through (TypeScript only)', () => {
    // The display is the formatted number: 5000 in compact notation is «5 тыс.».
    expect(pluralize(5000, FILE, { format: { notation: 'compact' } })).toBe(`5${NBSP}тыс. файлов`)
    expect(pluralize(0.5, FILE, { format: { style: 'percent' } })).toBe(`50${NBSP}% файлов`)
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
  it('equals the fixture', () => {
    expect(units).toEqual(fixture.units)
  })

  it('has three forms per unit that agree with the rule', () => {
    for (const forms of Object.values(units)) {
      expect(pluralize(1, forms)).toBe(`1 ${forms[0]}`)
      expect(pluralize(2, forms)).toBe(`2 ${forms[1]}`)
      expect(pluralize(5, forms)).toBe(`5 ${forms[2]}`)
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
