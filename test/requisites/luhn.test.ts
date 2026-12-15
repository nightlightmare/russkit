import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  type CommonError,
  messages,
  validateCard,
  validateKio,
  validateOmsPolicy,
  type ValidationResult,
} from '../../src/requisites/index'
import { luhnRemainder, makeLuhn, mutations, toFullWidth, transpositions } from './helpers'
import luhnJson from '../../fixtures/requisites-luhn.json' with { type: 'json' }
import readme from '../../README.md?raw'
import { type Case, check, fixture as typed, title } from '../fixtures'

const fixture = typed<{
  references: { omsPolicy: string[]; card: string[] }
  transpositions: { values: { note: string; original: string; typo: string }[] }
  cases: Case[]
}>(luhnJson)

const fns = { validateOmsPolicy, validateCard, validateKio }

const digitString = (min: number, max = min) =>
  fc.string({ unit: fc.constantFrom(...'0123456789'), minLength: min, maxLength: max })

const ok = (normalized: string) => ({ valid: true, normalized })
const err = (error: string) => ({ valid: false, error })

/** The 0 ↔ 9 swap is the only adjacent transposition Luhn cannot detect. */
const undetectable = (pair: string) => pair === '09' || pair === '90'

const references = [
  ...fixture.references.omsPolicy.map((v) => ['validateOmsPolicy', validateOmsPolicy, v] as const),
  ...fixture.references.card.map((v) => ['validateCard', validateCard, v] as const),
]

describe('shared fixtures', () => {
  it.each(fixture.cases.map((c) => [title(c), c] as const))('%s', (_, c) => check(fns, c))
})

describe('Luhn references', () => {
  it.each(references)('%s(%s) is valid', (_, fn, v) => {
    expect(luhnRemainder(v)).toBe(0)
    expect(fn(v)).toEqual(ok(v))
  })

  it('the public test card 4111 1111 1111 1111 is valid', () => {
    expect(validateCard('4111 1111 1111 1111')).toEqual(ok('4111111111111111'))
  })

  it.each(references)('%s(%s): every single-digit change breaks the checksum', (_, fn, v) => {
    for (const m of mutations(v)) expect([m, fn(m)]).toEqual([m, err('checksum')])
  })

  it.each(references)(
    '%s(%s): every adjacent transposition breaks the checksum, except 09 ↔ 90',
    (_, fn, v) => {
      for (const { value, pair } of transpositions(v)) {
        expect([value, fn(value)]).toEqual([
          value,
          undetectable(pair) ? ok(value) : err('checksum'),
        ])
      }
    },
  )

  it.each(fixture.transpositions.values.map((c) => [c.note, c] as const))(
    'undetected transposition: %s',
    (_, { original, typo }) => {
      const fn = original.length === 16 ? validateOmsPolicy : validateCard
      expect(fn(original)).toEqual(ok(original))
      expect(fn(typo)).toEqual(ok(typo))
      expect(transpositions(original).find((t) => t.value === typo)?.pair).toMatch(/^(09|90)$/)
    },
  )
})

describe('generators', () => {
  it('generated OMS policy numbers are valid', () => {
    fc.assert(
      fc.property(digitString(15), (base) => {
        const v = makeLuhn(base)
        expect(validateOmsPolicy(v)).toEqual(ok(v))
      }),
    )
  })

  it('generated card numbers of 13–19 digits are valid', () => {
    fc.assert(
      fc.property(digitString(12, 18), (base) => {
        const v = makeLuhn(base)
        expect(validateCard(v)).toEqual(ok(v))
      }),
    )
  })

  it('a single-digit change or a non-0/9 adjacent swap of a generated value is rejected', () => {
    fc.assert(
      fc.property(digitString(12, 18), (base) => {
        const v = makeLuhn(base)
        for (const m of mutations(v)) expect([m, validateCard(m).valid]).toEqual([m, false])
        for (const { value, pair } of transpositions(v)) {
          expect([value, validateCard(value).valid]).toEqual([value, undetectable(pair)])
        }
      }),
      { numRuns: 200 },
    )
  })

  it('a value is valid exactly when its Luhn sum is 0 mod 10', () => {
    fc.assert(
      fc.property(digitString(13, 19), (v) => {
        expect(validateCard(v)).toEqual(luhnRemainder(v) ? err('checksum') : ok(v))
      }),
    )
  })

  it('the OMS policy has exactly 16 digits, the card 13–19', () => {
    fc.assert(
      fc.property(digitString(1, 24), (v) => {
        const r = luhnRemainder(v) ? err('checksum') : ok(v)
        expect(validateOmsPolicy(v)).toEqual(v.length === 16 ? r : err('wrong_length'))
        expect(validateCard(v)).toEqual(v.length > 12 && v.length < 20 ? r : err('wrong_length'))
      }),
    )
  })
})

describe('validateKio', () => {
  it('accepts any 5 digits and rejects other lengths', () => {
    fc.assert(
      fc.property(digitString(1, 10), (v) => {
        expect(validateKio(v)).toEqual(v.length === 5 ? ok(v) : err('wrong_length'))
      }),
    )
  })
})

describe('normalization', () => {
  const values = [
    ['validateOmsPolicy', validateOmsPolicy, '7700000000000008'],
    ['validateCard', validateCard, '4111111111111111'],
    ['validateCard', validateCard, '2200123456789012341'],
    ['validateKio', validateKio, '12345'],
  ] as const

  it.each(values)('%s(%s): spaces, dashes, NBSP and full-width digits', (_, fn, v) => {
    expect(fn(`${v.slice(0, 2)} ${v.slice(2, 4)}-${v.slice(4)}`)).toEqual(ok(v))
    expect(fn(`${v.slice(0, 2)} ${v.slice(2, 4)}–${v.slice(4)}\t`)).toEqual(ok(v))
    expect(fn(`−${toFullWidth(v)}　`)).toEqual(ok(v))
  })

  it.each(values)('%s(%s): error precedence empty → not_digits → wrong_length', (_, fn, v) => {
    expect(fn('')).toEqual(err('empty'))
    expect(fn('  - ')).toEqual(err('empty'))
    expect(fn(`${v}x`)).toEqual(err('not_digits'))
    expect(fn(`${v.slice(1)}.`)).toEqual(err('not_digits'))
    expect(fn(`${v}0000`)).toEqual(err('wrong_length'))
  })
})

describe('properties', () => {
  it('never throw and always return a known code or digits', () => {
    const codes = Object.keys(messages)
    fc.assert(
      fc.property(fc.string(), (a) => {
        for (const r of [validateOmsPolicy(a), validateCard(a), validateKio(a)]) {
          const fine = r.valid ? /^\d+$/.test(r.normalized) : codes.includes(r.error)
          expect([r, fine]).toEqual([r, true])
        }
      }),
    )
  })
})

describe('types', () => {
  it('matches the spec signatures', () => {
    expectTypeOf(validateOmsPolicy).toEqualTypeOf<(v: string) => ValidationResult<CommonError>>()
    expectTypeOf(validateCard).toEqualTypeOf<(v: string) => ValidationResult<CommonError>>()
    expectTypeOf(validateKio).toEqualTypeOf<
      (v: string) => ValidationResult<'empty' | 'not_digits' | 'wrong_length'>
    >()
  })
})

describe('README', () => {
  // Every `call // result` line of the README section runs as a test (a doctest).
  const block = /### Полис ОМС, банковская карта и КИО\n+```ts\n([^`]+)```/.exec(readme)?.[1] ?? ''
  const examples = [...block.matchAll(/^(validate.+?) \/\/ (.+)$/gm)].map((m) => [m[1], m[2]])

  it('has the examples', () => {
    expect(examples.length).toBeGreaterThanOrEqual(5)
  })

  it.each(examples)('%s', (code, expected) => {
    const run = new Function(...Object.keys(fns), `return ${code}`) as (...a: unknown[]) => unknown
    expect(run(...Object.values(fns))).toStrictEqual(new Function(`return (${expected})`)())
  })
})
