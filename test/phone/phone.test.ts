import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import phoneJson from '../../fixtures/phone.json' with { type: 'json' }
import {
  formatAsYouType,
  formatPhone,
  isValidPhone,
  type ParsedPhone,
  parsePhone,
  type PhoneStyle,
} from '../../src/phone/index'
import { type Case, check, fixture as typed, title } from '../fixtures'
import { nationalNumber } from './helpers'

const fixture = typed<{
  sameNumber: { e164: string; inputs: string[]; prefixes: string[]; bodies: string[] }
  kazakhstan: { mobile: string[]; landline: string[]; unknown: string[] }
  cases: Case[]
}>(phoneJson)

/** `{ [input]: f(input) }`, so that a failed `toEqual` names the inputs that differ. */
const table = <T>(inputs: Iterable<string>, f: (v: string) => T): Record<string, T> =>
  Object.fromEntries([...inputs].map((v) => [v, f(v)]))

/** `'KZ mobile'` and the like, or `null`. */
const kind = (v: string): string | null => {
  const p = parsePhone(v)
  return p && `${p.country} ${p.type}`
}

/** Asserts that `f` gives `expected` for every input. */
const expectEach = <T>(inputs: Iterable<string>, f: (v: string) => T, expected: T): void =>
  expect(table(inputs, f)).toEqual(table(inputs, () => expected))

describe('shared fixtures', () => {
  it.each(fixture.cases.map((c) => [title(c), c] as const))('%s', (_, c) => {
    check({ parsePhone, formatPhone, isValidPhone, formatAsYouType }, c)
  })
})

describe('parsePhone', () => {
  const { e164: E164, inputs, prefixes, bodies } = fixture.sameNumber

  it('accepts the formats from the spec and drops junk', () => {
    expectEach(inputs, (v) => parsePhone(v)?.e164, E164)
  })

  it('gives one e164 for 100+ formats of the same number', () => {
    const all = new Set(prefixes.flatMap((p) => bodies.map((b) => p + b)))
    expect(all.size).toBeGreaterThanOrEqual(100)
    expectEach(all, (v) => parsePhone(v)?.e164, E164)
  })

  it('classifies Kazakhstan numbers', () => {
    for (const type of ['mobile', 'landline', 'unknown'] as const) {
      const codes = fixture.kazakhstan[type]
      expectEach(
        codes.flatMap((code) => [`+7 ${code} 123 45 67`, `8 (${code}) 123-45-67`]),
        kind,
        `KZ ${type}`,
      )
    }
  })

  it('round-trips every style for any valid national number', () => {
    fc.assert(
      fc.property(nationalNumber, (n) => {
        const e164 = `+7${n}`
        const p = parsePhone(e164)!
        expect(p.e164).toBe(e164)
        for (const v of [p.national, p.international, formatPhone(e164, 'mask')!, n, `8${n}`]) {
          expect(parsePhone(v)).toEqual(p)
        }
      }),
    )
  })

  it('never throws on arbitrary input', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const p = parsePhone(s)
        expect(p === null || /^\+7[346789]\d{9}$/.test(p.e164)).toBe(true)
      }),
    )
  })
})

describe('types', () => {
  it('match the spec signatures', () => {
    expectTypeOf(parsePhone).toEqualTypeOf<(input: string) => ParsedPhone | null>()
    expectTypeOf(formatPhone).toEqualTypeOf<
      (input: string, style?: 'e164' | 'national' | 'international' | 'mask') => string | null
    >()
    expectTypeOf<PhoneStyle>().toEqualTypeOf<'e164' | 'national' | 'international' | 'mask'>()
    expectTypeOf(isValidPhone).toEqualTypeOf<
      (input: string, opts?: { country?: 'RU' | 'KZ' | 'any'; type?: 'mobile' | 'any' }) => boolean
    >()
    expectTypeOf(formatAsYouType).toEqualTypeOf<
      (partial: string) => { value: string; digits: string; complete: boolean }
    >()
    expectTypeOf<ParsedPhone>().toEqualTypeOf<{
      e164: string
      national: string
      international: string
      type: 'mobile' | 'landline' | 'unknown'
      country: 'RU' | 'KZ'
    }>()
  })
})
