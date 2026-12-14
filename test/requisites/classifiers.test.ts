import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  type CommonError,
  messages,
  validateOkato,
  validateOkpo,
  validateOktmo,
  type ValidationResult,
} from '../../src/requisites/index'
import { makeOkpo, mutations, okpoCheckDigit, okpoRemainder, toFullWidth } from './helpers'
import classifiersJson from '../../fixtures/requisites-classifiers.json' with { type: 'json' }
import readme from '../../README.md?raw'
import { type Case, check, fixture as typed, title } from '../fixtures'

const fixture = typed<{
  references: { values: string[] }
  collisions: { values: { note: string; original: string; typo: string }[] }
  cases: Case[]
}>(classifiersJson)

const fns = { validateOkpo, validateOkato, validateOktmo }

const digitString = (min: number, max = min) =>
  fc.string({ unit: fc.constantFrom(...'0123456789'), minLength: min, maxLength: max })

const ok = (normalized: string) => ({ valid: true, normalized })
const err = (error: string) => ({ valid: false, error })

describe('shared fixtures', () => {
  it.each(fixture.cases.map((c) => [title(c), c] as const))('%s', (_, c) => check(fns, c))
})

describe('validateOkpo', () => {
  it('the reference values are valid', () => {
    for (const v of fixture.references.values) expect(validateOkpo(v)).toEqual(ok(v))
  })

  it('the Rosstat reference 47296611 has sum 133, remainder 1', () => {
    expect(okpoRemainder('4729661', 1)).toBe(1)
  })

  it.each(fixture.references.values)(
    '%s: every single-digit mutation breaks the checksum, except the documented collisions',
    (v) => {
      const known = new Set(fixture.collisions.values.map((c) => c.typo))
      for (const m of mutations(v)) {
        expect([m, validateOkpo(m)]).toEqual([m, known.has(m) ? ok(m) : err('checksum')])
      }
    },
  )

  it.each(fixture.collisions.values.map((c) => [c.note, c] as const))(
    'collision: %s',
    (_, { original, typo }) => {
      expect(validateOkpo(original)).toEqual(ok(original))
      expect(validateOkpo(typo)).toEqual(ok(typo))
      // A collision needs remainder 10 on one side: otherwise the check digit is the remainder.
      const r = [original, typo].map((x) => okpoRemainder(x.slice(0, -1), 1))
      expect(r).toContain(10)
    },
  )

  it('generated 8- and 10-digit values are valid', () => {
    fc.assert(
      fc.property(fc.oneof(digitString(7), digitString(9)), (base) => {
        const v = makeOkpo(base)
        expect(validateOkpo(v)).toEqual(ok(v))
      }),
    )
  })

  it('a mutation of a generated value stays valid only through a remainder-10 collision', () => {
    fc.assert(
      fc.property(fc.oneof(digitString(7), digitString(9)), (base) => {
        const v = makeOkpo(base)
        for (const m of mutations(v)) {
          const valid = validateOkpo(m).valid
          expect(valid).toBe(okpoCheckDigit(m.slice(0, -1)) === Number(m.at(-1)))
          // A valid mutation keeps the check digit and has remainder 10 on one side.
          const r = [v, m].map((x) => okpoRemainder(x.slice(0, -1), 1))
          const collision = m.at(-1) === v.at(-1) && r.includes(10)
          expect([m, valid && !collision]).toEqual([m, false])
        }
      }),
      { numRuns: 300 },
    )
  })

  it('a changed check digit is always rejected', () => {
    fc.assert(
      fc.property(
        fc.oneof(digitString(7), digitString(9)),
        fc.integer({ min: 1, max: 9 }),
        (b, k) => {
          const v = makeOkpo(b)
          const wrong = b + ((Number(v.at(-1)) + k) % 10)
          expect(validateOkpo(wrong)).toEqual(err('checksum'))
        },
      ),
    )
  })

  it('accepts any 14 digits (format only)', () => {
    fc.assert(
      fc.property(digitString(14), (v) => {
        expect(validateOkpo(v)).toEqual(ok(v))
      }),
    )
  })

  it('rejects other lengths', () => {
    fc.assert(
      fc.property(
        digitString(1, 20).filter((v) => ![8, 10, 14].includes(v.length)),
        (v) => {
          expect(validateOkpo(v)).toEqual(err('wrong_length'))
        },
      ),
    )
  })
})

describe('validateOkato / validateOktmo', () => {
  it.each([
    ['validateOkato', validateOkato, [2, 5, 8, 11]],
    ['validateOktmo', validateOktmo, [8, 11]],
  ] as const)('%s accepts exactly its lengths, without a check digit', (_, fn, lengths) => {
    fc.assert(
      fc.property(digitString(1, 16), (v) => {
        expect(fn(v)).toEqual(
          (lengths as readonly number[]).includes(v.length) ? ok(v) : err('wrong_length'),
        )
      }),
    )
  })
})

describe('normalization', () => {
  const values = [
    ['validateOkpo', validateOkpo, '47296611'],
    ['validateOkpo', validateOkpo, '1234567890'],
    ['validateOkpo', validateOkpo, '12345678901234'],
    ['validateOkato', validateOkato, '45286560000'],
    ['validateOktmo', validateOktmo, '45382000001'],
  ] as const

  it.each(values)('%s(%s): spaces, dashes, NBSP and full-width digits', (_, fn, v) => {
    expect(fn(`${v.slice(0, 2)} ${v.slice(2, 5)}-${v.slice(5)}`)).toEqual(ok(v))
    expect(fn(`${v.slice(0, 2)} ${v.slice(2, 5)}–${v.slice(5)}\t`)).toEqual(ok(v))
    expect(fn(`−${toFullWidth(v)}　`)).toEqual(ok(v))
  })

  it.each(values)('%s(%s): error precedence empty → not_digits → wrong_length', (_, fn, v) => {
    expect(fn('')).toEqual(err('empty'))
    expect(fn('  - ')).toEqual(err('empty'))
    expect(fn(`${v}x`)).toEqual(err('not_digits'))
    expect(fn(`${v.slice(1)}.`)).toEqual(err('not_digits'))
    expect(fn(`${v}0`)).toEqual(err('wrong_length'))
  })
})

describe('properties', () => {
  it('never throw and always return a known code or digits', () => {
    const codes = Object.keys(messages)
    fc.assert(
      fc.property(fc.string(), (a) => {
        for (const r of [validateOkpo(a), validateOkato(a), validateOktmo(a)]) {
          const fine = r.valid ? /^\d+$/.test(r.normalized) : codes.includes(r.error)
          expect([r, fine]).toEqual([r, true])
        }
      }),
    )
  })
})

describe('types', () => {
  it('matches the spec signatures', () => {
    expectTypeOf(validateOkpo).toEqualTypeOf<(v: string) => ValidationResult<CommonError>>()
    expectTypeOf(validateOkato).toEqualTypeOf<
      (v: string) => ValidationResult<'empty' | 'not_digits' | 'wrong_length'>
    >()
    expectTypeOf(validateOktmo).toEqualTypeOf<
      (v: string) => ValidationResult<'empty' | 'not_digits' | 'wrong_length'>
    >()
  })
})

describe('README', () => {
  // Every `call // result` line of the README section runs as a test (a doctest).
  const block = /### Коды ОКПО, ОКАТО и ОКТМО\n+```ts\n([^`]+)```/.exec(readme)?.[1] ?? ''
  const examples = [...block.matchAll(/^(validate.+?) \/\/ (.+)$/gm)].map((m) => [m[1], m[2]])

  it('has the examples', () => {
    expect(examples.length).toBeGreaterThanOrEqual(5)
  })

  it.each(examples)('%s', (code, expected) => {
    const run = new Function(...Object.keys(fns), `return ${code}`) as (...a: unknown[]) => unknown
    expect(run(...Object.values(fns))).toStrictEqual(new Function(`return (${expected})`)())
  })
})
