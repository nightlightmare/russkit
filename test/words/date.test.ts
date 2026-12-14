import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { type Case, dateToWords, ordinalToWords } from '../../src/words/index'
import datesJson from '../../fixtures/words-dates.json' with { type: 'json' }
import readme from '../../README.md?raw'
import { type Case as FixtureCase, check, fixture as typed, title } from '../fixtures'

const fixture = typed<{
  days: { values: string[] }
  months: { values: string[] }
  years: { values: [string, string][] }
  paradigms: { cases: Case[]; values: { day: string; forms: string[] }[] }
  cases: FixtureCase[]
}>(datesJson)
const DAYS = fixture.days.values
const MONTHS = fixture.months.values
const CASES = fixture.paradigms.cases

const pad = (n: number, width = 2): string => String(n).padStart(width, '0')
const iso = (y: number, m: number, d: number): string => `${pad(y, 4)}-${pad(m)}-${pad(d)}`
/** A local `Date` for any year 1–9999: the two-digit years of the constructor are 1900–1999. */
const local = (y: number, m: number, d: number): Date => {
  const date = new Date(2000, m - 1, d, 12)
  date.setFullYear(y, m - 1, d)
  return date
}
const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

describe('dateToWords', () => {
  it.each(fixture.cases.map((c) => [title(c), c] as const))('%s', (_, c) => {
    check({ dateToWords }, c)
  })

  it.each([
    [2024, 'две тысячи двадцать четвертого года', 29],
    [2027, 'две тысячи двадцать седьмого года', 28],
  ])('writes every day of %i', (y, year, february) => {
    const days = LENGTHS.flatMap((length, i) =>
      Array.from({ length: 31 }, (_, d) => ({
        m: i + 1,
        d: d + 1,
        exists: d < (i === 1 ? february : length),
      })),
    )
    const existing = days.filter((x) => x.exists)
    expect(existing).toHaveLength(337 + february)
    for (const { m, d } of existing) {
      const words = `${DAYS[d - 1]} ${MONTHS[m - 1]} ${year}`
      expect(dateToWords(iso(y, m, d))).toBe(words)
      expect(dateToWords(local(y, m, d))).toBe(words)
      expect(dateToWords(iso(y, m, d), { day: 'digits', year: 'digits' })).toBe(
        `${d} ${MONTHS[m - 1]} ${y} года`,
      )
    }
    for (const { m, d } of days.filter((x) => !x.exists)) {
      expect(() => dateToWords(iso(y, m, d))).toThrow(RangeError)
    }
  })

  it.each(fixture.years.values)('year %s → %s года', (y, words) => {
    const s = iso(Number(y), 1, 1)
    expect(dateToWords(s)).toBe(`первое января ${words} года`)
    expect(dateToWords(local(Number(y), 1, 1))).toBe(`первое января ${words} года`)
  })

  it.each(fixture.paradigms.values)('day $day in every case', ({ day, forms }) => {
    for (const [i, c] of CASES.entries()) {
      expect(dateToWords(`2027-05-${pad(Number(day))}`, { case: c })).toBe(
        `${forms[i]} мая две тысячи двадцать седьмого года`,
      )
      expect(dateToWords(`2027-05-${pad(Number(day))}`, { case: c, day: 'digits' })).toBe(
        `${day} мая две тысячи двадцать седьмого года`,
      )
    }
  })

  it('validates 29 February by the proleptic Gregorian calendar', () => {
    for (const y of [4, 400, 1200, 1600, 2000, 2024, 2400, 9996]) {
      expect(dateToWords(iso(y, 2, 29), { year: 'digits' })).toBe(
        `двадцать девятое февраля ${y} года`,
      )
    }
    for (const y of [1, 100, 1000, 1500, 1700, 1900, 2027, 2100, 9999]) {
      expect(() => dateToWords(iso(y, 2, 29))).toThrow(RangeError)
    }
  })

  it('rejects invalid Dates and years outside 1–9999', () => {
    expect(() => dateToWords(new Date(Number.NaN))).toThrow(RangeError)
    expect(() => dateToWords(new Date('not a date'))).toThrow(RangeError)
    expect(() => dateToWords(20270101 as unknown as string)).toThrow(TypeError)
    expect(() => dateToWords(local(10_000, 1, 1))).toThrow(RangeError)
    expect(() => dateToWords(local(0, 12, 31))).toThrow(RangeError)
    expect(() => dateToWords(local(-1, 1, 1))).toThrow(RangeError)
    expect(dateToWords(local(1, 1, 1))).toBe('первое января первого года')
    expect(dateToWords(local(9999, 12, 31), { year: 'digits' })).toBe(
      'тридцать первое декабря 9999 года',
    )
  })

  it('reads a Date with local getters', () => {
    const date = new Date(2027, 0, 1, 0, 0, 0)
    expect(dateToWords(date)).toBe('первое января две тысячи двадцать седьмого года')
    const late = new Date(2026, 11, 31, 23, 59, 59, 999)
    expect(dateToWords(late, { year: 'digits' })).toBe('тридцать первое декабря 2026 года')
  })

  it('has the error message of the words module', () => {
    expect(() => dateToWords('2027-02-30')).toThrow('Invalid date: 2027-02-30')
    expect(() => dateToWords('2027-01-01', { case: 'vocative' as Case })).toThrow(
      'Invalid case: vocative',
    )
  })

  const dates = fc
    .date({ min: local(1, 1, 1), max: local(9999, 12, 31), noInvalidDate: true })
    .map((d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()] as const)
  const opts = fc.record(
    {
      day: fc.constantFrom('words' as const, 'digits' as const),
      year: fc.constantFrom('words' as const, 'digits' as const),
      case: fc.constantFrom(...CASES),
    },
    { requiredKeys: [] },
  )

  it('reads a Date and its YYYY-MM-DD string alike', () => {
    fc.assert(
      fc.property(dates, opts, ([y, m, d], o) => {
        expect(dateToWords(local(y, m, d), o)).toBe(dateToWords(iso(y, m, d), o))
      }),
    )
  })

  it('is the day ordinal, the genitive month and the genitive year ordinal', () => {
    fc.assert(
      fc.property(dates, opts, ([y, m, d], o) => {
        const day =
          o.day === 'digits'
            ? String(d)
            : ordinalToWords(d, { gender: 'n', case: o.case ?? 'nominative' })
        const year = o.year === 'digits' ? String(y) : ordinalToWords(y, { case: 'genitive' })
        expect(dateToWords(iso(y, m, d), o)).toBe(`${day} ${MONTHS[m - 1]} ${year} года`)
      }),
    )
  })
})

describe('README', () => {
  // Every `call // 'result'` line of the README section runs as a test (a doctest).
  const block = /### Даты прописью\n+```ts\n([^`]+)```/.exec(readme)?.[1] ?? ''
  const examples = [...block.matchAll(/^(.+?) \/\/ '(.+?)'/gm)].map((m) => [m[1], m[2]])

  it('has the examples', () => {
    expect(examples.length).toBeGreaterThanOrEqual(7)
  })

  it.each(examples)('%s', (code, expected) => {
    const run = new Function('dateToWords', `return ${code}`) as (fn: unknown) => unknown
    expect(run(dateToWords)).toBe(expected)
  })
})
