import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  type CommonError,
  formatSnils,
  messages,
  type RequisitesError,
  validateAccount,
  validateBik,
  validateCorrAccount,
  validateInn,
  validateKpp,
  validateOgrn,
  validateOgrnip,
  validateSnils,
  type ValidationResult,
} from '../../src/requisites/index'
import {
  accountKeySum,
  innRemainder,
  makeAccount,
  makeInn10,
  makeInn12,
  mutations,
  toFullWidth,
} from './helpers'
import requisitesJson from '../../fixtures/requisites.json' with { type: 'json' }
import { type Case, check, fixture as typed, title } from '../fixtures'

const BIK = '044525225'
const ACCOUNT = '40702810078000000000'

const digitString = (length: number) =>
  fc.string({ unit: fc.constantFrom(...'0123456789'), minLength: length, maxLength: length })

const ok = (normalized: string) => ({ valid: true, normalized })
const err = (error: string) => ({ valid: false, error })

const fixture = typed<{
  references: { values: { call: string; value: string; extraArgs?: string[] }[] }
  collisions: { values: { call: string; note: string; original: string; typo: string }[] }
  messages: Record<string, string>
  cases: Case[]
}>(requisitesJson)

const validators: Record<string, (...args: string[]) => ValidationResult<string>> = {
  validateInn,
  validateKpp,
  validateOgrn,
  validateOgrnip,
  validateSnils,
  validateBik,
  validateAccount,
  validateCorrAccount,
}

// Validators that take a single string, with a reference value each (from the fixture).
const single = fixture.references.values.map(({ call, value, extraArgs = [] }) => {
  const fn = validators[call]!
  return [call, (v: string) => fn(v, ...extraArgs), value] as const
})

describe('shared fixtures', () => {
  it.each(fixture.cases.map((c) => [title(c), c] as const))('%s', (_, c) => {
    check({ ...validators, formatSnils }, c)
  })
})

describe('single-digit mutations', () => {
  it.each(single)('%s: every mutation of the reference value breaks the checksum', (_, fn, v) => {
    // An account starting with 0 is a treasury account, which has no control key.
    for (const m of mutations(v))
      expect([m, fn(m)]).toEqual([m, v === ACCOUNT && m[0] === '0' ? ok(m) : err('checksum')])
  })

  it('every mutation of a valid 10-digit INN breaks it, except mod 11 collisions', () => {
    fc.assert(
      fc.property(digitString(9), (base) => {
        const inn = makeInn10(base)
        for (const m of mutations(inn)) {
          // The check digit is (Σ mod 11) mod 10, so remainders 10 and 0 both give 0.
          const a = innRemainder(inn, 9)
          const b = innRemainder(m, 9)
          const collision = m[9] === inn[9] && a + b === 10 && a * b === 0
          expect(validateInn(m).valid).toBe(collision)
        }
      }),
      { numRuns: 200 },
    )
  })

  it('every mutation of a valid bank account breaks it (weights 7, 1, 3 are coprime with 10)', () => {
    fc.assert(
      fc.property(digitString(19), (free) => {
        const account = makeAccount(BIK.slice(-3), free)
        // Starting with 0 means a treasury account, valid with any digits.
        for (const m of mutations(account)) expect(validateAccount(m, BIK).valid).toBe(m[0] === '0')
      }),
      { numRuns: 100 },
    )
  })
})

describe('known collisions (documented)', () => {
  // A check digit "mod 11 mod 10" maps remainders 10 and 0 to the same digit 0, and
  // "mod 13 mod 10" maps 10/11/12 onto 0/1/2. SNILS maps sums 100 and 101 to 00.
  // A single-digit typo that moves the remainder between such a pair is not detectable.
  it.each(fixture.collisions.values.map((v) => [`${v.call}, ${v.note}`, v] as const))(
    '%s',
    (_, { call, original, typo }) => {
      const fn = validators[call]!
      expect(fn(original).valid).toBe(true)
      expect(fn(typo).valid).toBe(true)
    },
  )
})

describe('normalization', () => {
  it.each(single)('%s: strips spaces, hyphens and NBSP, maps full-width digits', (_, fn, v) => {
    const spaced = `${v.slice(0, 3)} ${v.slice(3, 5)}-${v.slice(5, 7)} ${v.slice(7)}\t`
    expect(fn(spaced)).toMatchObject(ok(v))
    expect(fn(` ${toFullWidth(v)} `)).toMatchObject(ok(v))
    expect(fn(`${v.slice(0, 4)}–${v.slice(4)}`)).toMatchObject(ok(v))
  })

  it('keeps any interleaving of separators valid', () => {
    const sep = fc.constantFrom('', ' ', '-', ' ', '‑', ' ')
    fc.assert(
      fc.property(fc.array(sep, { minLength: 13, maxLength: 13 }), (seps) => {
        const v = '1027700132195'
        const input = [...v].map((c, i) => c + (seps[i] ?? '')).join('')
        expect(validateOgrn(input)).toEqual(ok(v))
      }),
    )
  })
})

describe('error codes', () => {
  it.each(single)('%s: empty, not_digits, wrong_length', (_, fn, v) => {
    expect(fn('')).toEqual(err('empty'))
    expect(fn(' -  ')).toEqual(err('empty'))
    expect(fn(`${v.slice(1)}x`)).toEqual(err('not_digits'))
    expect(fn(`${v.slice(1)}.`)).toEqual(err('not_digits'))
    expect(fn(v.slice(1))).toEqual(err('wrong_length'))
    expect(fn(`${v}0`)).toEqual(err('wrong_length'))
  })

  it('INN does not report kind for invalid values', () => {
    expect(validateInn('7707083890')).not.toHaveProperty('kind')
  })
})

describe('validateAccount / validateCorrAccount', () => {
  it('validates generated settlement accounts for random BIKs', () => {
    fc.assert(
      fc.property(digitString(7), digitString(19), (bikTail, free) => {
        const bik = `04${bikTail}`
        const account = makeAccount(bik.slice(-3), free)
        expect(validateAccount(account, bik)).toEqual(ok(account))
      }),
    )
  })

  it('validates generated correspondent accounts for random BIKs', () => {
    fc.assert(
      fc.property(digitString(7), digitString(19), (bikTail, free) => {
        const bik = `04${bikTail}`
        const corr = makeAccount(`0${bik.slice(4, 6)}`, free)
        expect(validateCorrAccount(corr, bik)).toEqual(ok(corr))
      }),
    )
  })

  it('uses the low digits of the products (same as the sum mod 10)', () => {
    expect(accountKeySum(BIK.slice(-3) + ACCOUNT) % 10).toBe(0)
  })
})

describe('properties', () => {
  it('generated 10-digit INNs are valid and legal', () => {
    fc.assert(
      fc.property(digitString(9), (base) => {
        const inn = makeInn10(base)
        expect(validateInn(inn)).toEqual({ valid: true, normalized: inn, kind: 'legal' })
      }),
    )
  })

  it('generated 12-digit INNs are valid and individual', () => {
    fc.assert(
      fc.property(digitString(10), (base) => {
        const inn = makeInn12(base)
        expect(validateInn(inn)).toEqual({ valid: true, normalized: inn, kind: 'individual' })
      }),
    )
  })

  it('KPP: any reason code but 00 is accepted, 00 is wrong_format', () => {
    const reason = fc.string({
      unit: fc.constantFrom(...'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
      minLength: 2,
      maxLength: 2,
    })
    fc.assert(
      fc.property(digitString(4), reason, digitString(3), (office, r, n) => {
        const kpp = office + r + n
        expect(validateKpp(kpp)).toEqual(r === '00' ? err('wrong_format') : ok(kpp))
        expect(validateKpp(`${office}00${n}`)).toEqual(err('wrong_format'))
      }),
    )
  })

  it('validators never throw and always return a known code', () => {
    const codes = Object.keys(messages)
    fc.assert(
      fc.property(fc.string(), fc.string(), (a, b) => {
        for (const r of [
          validateInn(a),
          validateKpp(a),
          validateOgrn(a),
          validateOgrnip(a),
          validateSnils(a),
          validateBik(a),
          validateAccount(a, b),
          validateCorrAccount(a, b),
        ]) {
          const fine = r.valid ? /^[\dA-Z]+$/.test(r.normalized) : codes.includes(r.error)
          expect([r, fine]).toEqual([r, true])
        }
      }),
    )
  })
})

describe('messages', () => {
  it('equals the fixture: a Russian text for every error code', () => {
    expect(messages).toEqual(fixture.messages)
    for (const text of Object.values(messages)) expect(text).toMatch(/^[А-ЯЁ][а-яёА-ЯЁ ]+$/)
  })
})

describe('types', () => {
  it('matches the spec signatures', () => {
    expectTypeOf<CommonError>().toEqualTypeOf<
      'empty' | 'not_digits' | 'wrong_length' | 'checksum'
    >()
    expectTypeOf<ValidationResult<'x'>>().toEqualTypeOf<
      { valid: true; normalized: string } | { valid: false; error: 'x' }
    >()
    expectTypeOf(validateInn).returns.toEqualTypeOf<
      ValidationResult<CommonError> & { kind?: 'legal' | 'individual' }
    >()
    expectTypeOf(validateKpp).returns.toEqualTypeOf<ValidationResult<'empty' | 'wrong_format'>>()
    expectTypeOf(validateOgrn).returns.toEqualTypeOf<ValidationResult<CommonError>>()
    expectTypeOf(validateOgrnip).returns.toEqualTypeOf<ValidationResult<CommonError>>()
    expectTypeOf(validateSnils).returns.toEqualTypeOf<ValidationResult<CommonError>>()
    expectTypeOf(validateBik).returns.toEqualTypeOf<
      ValidationResult<'empty' | 'not_digits' | 'wrong_length' | 'wrong_prefix'>
    >()
    expectTypeOf(validateAccount).toEqualTypeOf<
      (account: string, bik: string) => ValidationResult<CommonError | 'invalid_bik'>
    >()
    expectTypeOf(validateCorrAccount).toEqualTypeOf<
      (account: string, bik: string) => ValidationResult<CommonError | 'invalid_bik'>
    >()
    expectTypeOf(formatSnils).toEqualTypeOf<(v: string) => string>()
    expectTypeOf(messages).toExtend<Record<string, string>>()
    expectTypeOf<RequisitesError>().toEqualTypeOf<keyof typeof messages>()
  })

  it('narrows on valid and indexes messages without undefined', () => {
    const r = validateAccount(ACCOUNT, BIK)
    if (r.valid) expectTypeOf(r.normalized).toBeString()
    else expectTypeOf(messages[r.error]).toBeString()
    expect(r.valid).toBe(true)
  })
})
