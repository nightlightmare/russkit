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

const BIK = '044525225'
const ACCOUNT = '40702810078000000000'
const CORR = '30101810400000000225'

const digitString = (length: number) =>
  fc.string({ unit: fc.constantFrom(...'0123456789'), minLength: length, maxLength: length })

const ok = (normalized: string) => ({ valid: true, normalized })
const err = (error: string) => ({ valid: false, error })

// Validators that take a single string, with a reference value each.
const single = [
  ['validateInn (10)', validateInn, '7707083893'],
  ['validateInn (12)', validateInn, '500100732259'],
  ['validateOgrn', validateOgrn, '1027700132195'],
  ['validateOgrnip', validateOgrnip, '304500116000157'],
  ['validateSnils', validateSnils, '11223344595'],
  ['validateAccount', (v: string) => validateAccount(v, BIK), ACCOUNT],
  ['validateCorrAccount', (v: string) => validateCorrAccount(v, BIK), CORR],
] as const

describe('reference values from the spec', () => {
  it('validates INN 7707083893 as legal', () => {
    expect(validateInn('7707083893')).toEqual({
      valid: true,
      normalized: '7707083893',
      kind: 'legal',
    })
  })

  it('validates INN 500100732259 as individual', () => {
    expect(validateInn('500100732259')).toEqual({
      valid: true,
      normalized: '500100732259',
      kind: 'individual',
    })
  })

  it('validates OGRN, OGRNIP, SNILS, BIK and both accounts', () => {
    expect(validateOgrn('1027700132195')).toEqual(ok('1027700132195'))
    expect(validateOgrnip('304500116000157')).toEqual(ok('304500116000157'))
    expect(validateSnils('112-233-445 95')).toEqual(ok('11223344595'))
    expect(validateBik(BIK)).toEqual(ok(BIK))
    expect(validateAccount(ACCOUNT, BIK)).toEqual(ok(ACCOUNT))
    expect(validateCorrAccount(CORR, BIK)).toEqual(ok(CORR))
  })

  it('rejects the README example account with a checksum error', () => {
    expect(validateAccount('40702810078000000001', BIK)).toEqual(err('checksum'))
  })

  it('does not accept a settlement account as the correspondent one and vice versa', () => {
    expect(validateCorrAccount(ACCOUNT, BIK)).toEqual(err('checksum'))
    expect(validateAccount(CORR, BIK)).toEqual(err('checksum'))
  })
})

describe('single-digit mutations', () => {
  it.each(single)('%s: every mutation of the reference value breaks the checksum', (_, fn, v) => {
    for (const m of mutations(v)) expect([m, fn(m)]).toEqual([m, err('checksum')])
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

  it('every mutation of a valid account breaks it (weights 7, 1, 3 are coprime with 10)', () => {
    fc.assert(
      fc.property(digitString(19), (free) => {
        const account = makeAccount(BIK.slice(-3), free)
        for (const m of mutations(account)) expect(validateAccount(m, BIK).valid).toBe(false)
      }),
      { numRuns: 100 },
    )
  })
})

describe('known collisions (documented)', () => {
  // A check digit "mod 11 mod 10" maps remainders 10 and 0 to the same digit 0, and
  // "mod 13 mod 10" maps 10/11/12 onto 0/1/2. SNILS maps sums 100 and 101 to 00.
  // A single-digit typo that moves the remainder between such a pair is not detectable.
  it.each([
    ['INN, remainder 10 → 0', validateInn, '3449786900', '9449786900'],
    ['OGRN, remainder 10 → 0', validateOgrn, '1184011070430', '0184011070430'],
    ['OGRNIP, remainder 0 → 10', validateOgrnip, '347577104656340', '447577104656340'],
    ['SNILS, sum 100 → 101', validateSnils, '14100840800', '14100840900'],
  ] as const)('%s', (_, fn, original, typo) => {
    expect(fn(original).valid).toBe(true)
    expect(fn(typo).valid).toBe(true)
  })
})

describe('normalization', () => {
  it.each(single)('%s: strips spaces, hyphens and NBSP, maps full-width digits', (_, fn, v) => {
    const spaced = `${v.slice(0, 3)} ${v.slice(3, 5)}-${v.slice(5, 7)} ${v.slice(7)}\t`
    expect(fn(spaced)).toMatchObject(ok(v))
    expect(fn(` ${toFullWidth(v)} `)).toMatchObject(ok(v))
    expect(fn(`${v.slice(0, 4)}–${v.slice(4)}`)).toMatchObject(ok(v))
  })

  it('normalizes BIK and accepts a full-width BIK in account checks', () => {
    expect(validateBik(' 04-45-25-225 ')).toEqual(ok(BIK))
    expect(validateAccount(ACCOUNT, toFullWidth(BIK))).toEqual(ok(ACCOUNT))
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

  it('INN accepts exactly 10 or 12 digits', () => {
    expect(validateInn('77070838931')).toEqual(err('wrong_length'))
    expect(validateInn('7707083890')).toEqual(err('checksum'))
    expect(validateInn('500100732250')).toEqual(err('checksum'))
    // Both INN-12 control digits are checked.
    expect(validateInn('500100732209')).toEqual(err('checksum'))
  })

  it('INN does not report kind for invalid values', () => {
    expect(validateInn('7707083890')).not.toHaveProperty('kind')
  })

  it('rejects Cyrillic look-alikes of digits', () => {
    expect(validateInn('77О7083893')).toEqual(err('not_digits'))
  })
})

describe('validateKpp', () => {
  it('accepts 9 characters: 4 digits, 2 digits or Latin capitals, 3 digits', () => {
    expect(validateKpp('773601001')).toEqual(ok('773601001'))
    expect(validateKpp('7736AB001')).toEqual(ok('7736AB001'))
    expect(validateKpp(' 7736-01-001 ')).toEqual(ok('773601001'))
    expect(validateKpp(toFullWidth('773601001'))).toEqual(ok('773601001'))
  })

  it('upper-cases the reason code', () => {
    expect(validateKpp('7736ab001')).toEqual(ok('7736AB001'))
  })

  it('reports empty and wrong_format', () => {
    expect(validateKpp('')).toEqual(err('empty'))
    expect(validateKpp('   ')).toEqual(err('empty'))
    for (const v of [
      '77360100',
      '7736010011',
      'A73601001',
      '773601A01',
      '7736АБ001',
      '7736_1001',
    ]) {
      expect([v, validateKpp(v)]).toEqual([v, err('wrong_format')])
    }
  })
})

describe('validateSnils', () => {
  // Control number: Σ dᵢ·(9..1); < 100 → sum; 100, 101 → 00; > 101 → mod 101, and 100 → 00.
  it.each([
    ['sum 99', '00132667899'],
    ['sum 100', '00150881500'],
    ['sum 101', '00143754400'],
    ['sum 102', '00131875901'],
  ])('%s', (_, v) => {
    expect(validateSnils(v)).toEqual(ok(v))
    const next = String((Number(v.slice(9)) + 1) % 100).padStart(2, '0')
    expect(validateSnils(v.slice(0, 9) + next)).toEqual(err('checksum'))
  })

  it('maps a remainder of 100 (sum 201) to 00', () => {
    expect(validateSnils('944-620-062 00')).toEqual(ok('94462006200'))
    expect(validateSnils('944-620-062 99')).toEqual(err('checksum'))
  })

  it('skips the checksum for numbers up to 001-001-998', () => {
    expect(validateSnils('001-001-998 00')).toEqual(ok('00100199800'))
    expect(validateSnils('001-001-998 42')).toEqual(ok('00100199842'))
    expect(validateSnils('000-000-001 99')).toEqual(ok('00000000199'))
    expect(validateSnils('001-001-999 00')).toEqual(err('checksum'))
  })
})

describe('validateBik', () => {
  it('accepts 9 digits starting with 00–04', () => {
    for (const v of [BIK, '044030653', '004525988', '024501901', '017003983']) {
      expect(validateBik(v)).toEqual(ok(v))
    }
  })

  it('reports wrong_prefix for other leading digits', () => {
    for (const v of ['054525225', '144525225', '944525225']) {
      expect(validateBik(v)).toEqual(err('wrong_prefix'))
    }
  })

  it('reports empty, not_digits and wrong_length', () => {
    expect(validateBik('')).toEqual(err('empty'))
    expect(validateBik('04452522x')).toEqual(err('not_digits'))
    expect(validateBik('04452522')).toEqual(err('wrong_length'))
  })
})

describe('validateAccount / validateCorrAccount', () => {
  it('reports invalid_bik when the account looks fine but the BIK does not', () => {
    for (const bik of ['', '04452522', '14452522x', '944525225']) {
      expect(validateAccount(ACCOUNT, bik)).toEqual(err('invalid_bik'))
      expect(validateCorrAccount(CORR, bik)).toEqual(err('invalid_bik'))
    }
  })

  it('reports account format errors before looking at the BIK', () => {
    expect(validateAccount('', 'bad')).toEqual(err('empty'))
    expect(validateAccount('4070281007800000000x', 'bad')).toEqual(err('not_digits'))
    expect(validateCorrAccount('3010181040000000022', 'bad')).toEqual(err('wrong_length'))
  })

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

describe('formatSnils', () => {
  it('formats 11 digits as XXX-XXX-XXX YY', () => {
    expect(formatSnils('11223344595')).toBe('112-233-445 95')
    expect(formatSnils(' 112 233 445-95 ')).toBe('112-233-445 95')
    expect(formatSnils(toFullWidth('11223344595'))).toBe('112-233-445 95')
  })

  it('does not check the control number', () => {
    expect(formatSnils('11223344500')).toBe('112-233-445 00')
  })

  it('returns anything else unchanged', () => {
    for (const v of ['', '1122334459', '112233445951', 'abc', '112-233-445 9x']) {
      expect(formatSnils(v)).toBe(v)
    }
  })
})

describe('messages', () => {
  it('has a Russian text for every error code', () => {
    expect(new Set(Object.keys(messages))).toEqual(
      new Set([
        'checksum',
        'empty',
        'invalid_bik',
        'not_digits',
        'wrong_format',
        'wrong_length',
        'wrong_prefix',
      ]),
    )
    for (const text of Object.values(messages)) expect(text).toMatch(/^[А-ЯЁ][а-яёА-ЯЁ ]+$/)
    expect(messages.checksum).toBe('Неверное контрольное число')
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
