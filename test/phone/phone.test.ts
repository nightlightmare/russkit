import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  formatAsYouType,
  formatPhone,
  isValidPhone,
  type ParsedPhone,
  parsePhone,
  type PhoneStyle,
} from '../../src/phone/index'
import { nationalNumber } from './helpers'

const E164 = '+79123456789'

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

describe('parsePhone', () => {
  it('parses the README example', () => {
    expect(parsePhone('8 (912) 345-67-89')).toEqual({
      e164: '+79123456789',
      national: '8 (912) 345-67-89',
      international: '+7 912 345-67-89',
      type: 'mobile',
      country: 'RU',
    })
  })

  it('accepts the formats from the spec', () => {
    expectEach(
      [
        '8 912 345 67 89',
        '+7(912)3456789',
        '79123456789',
        '9123456789',
        '+7 8 912 345 67 89',
        '+7 (8 912) 345-67-89',
        '7 8 912 345 67 89',
      ],
      (v) => parsePhone(v)?.e164,
      E164,
    )
  })

  it('drops letters and other junk', () => {
    expectEach(
      [
        'тел.: +7 912 345-67-89',
        'Phone: 8-912-345-67-89 (mobile)',
        '+7 912 345 67 89',
        '+7\t912\n345.67.89',
        '＋７ ９１２ ３４５ ６７ ８９',
        '8_912_345_67_89;',
        '«+7 912 345 67 89»',
      ],
      (v) => parsePhone(v)?.e164,
      E164,
    )
  })

  it('gives one e164 for 100+ formats of the same number', () => {
    const prefixes = ['+7', '+7 ', '8', '8 ', '7', '7 ', '', '+7 8 ', '+7-8-', '8-']
    const bodies = [
      '9123456789',
      '912 345 67 89',
      '(912) 345-67-89',
      '(912)345-67-89',
      '912-345-67-89',
      '912 3456789',
      '912.345.67.89',
      '912 345-6789',
      '(912) 34 56 789',
      '9 1 2 3 4 5 6 7 8 9',
      ' 912 / 345 67 89 ',
    ]
    const inputs = new Set(prefixes.flatMap((p) => bodies.map((b) => p + b)))
    expect(inputs.size).toBeGreaterThanOrEqual(100)
    expectEach(inputs, (v) => parsePhone(v)?.e164, E164)
  })

  it('classifies Russian mobile and landline numbers', () => {
    expect(parsePhone('+7 495 123-45-67')).toMatchObject({ type: 'landline', country: 'RU' })
    expect(parsePhone('8 (812) 123-45-67')).toMatchObject({ type: 'landline', country: 'RU' })
    expect(parsePhone('8 800 555-35-35')).toMatchObject({
      e164: '+78005553535',
      type: 'landline',
      country: 'RU',
    })
    expect(parsePhone('+7 (3812) 12-34-56')).toMatchObject({ type: 'landline', country: 'RU' })
    expect(parsePhone('+7 999 000-00-00')).toMatchObject({ type: 'mobile', country: 'RU' })
  })

  it('classifies Kazakhstan numbers', () => {
    const mobile = ['700', '701', '705', '707', '708', '747', '771', '775', '777', '778']
    expectEach(
      mobile.map((code) => `+7 ${code} 123 45 67`),
      kind,
      'KZ mobile',
    )
    const landline = ['717', '727', '712', '721', '725']
    expectEach(
      landline.map((code) => `8 (${code}) 123-45-67`),
      kind,
      'KZ landline',
    )
    const unknown = ['600', '650', '699', '730', '760', '799']
    expectEach(
      unknown.map((code) => `+7 ${code} 123 45 67`),
      kind,
      'KZ unknown',
    )
  })

  it('formats Kazakhstan numbers like Russian ones', () => {
    expect(parsePhone('+77011234567')).toEqual({
      e164: '+77011234567',
      national: '8 (701) 123-45-67',
      international: '+7 701 123-45-67',
      type: 'mobile',
      country: 'KZ',
    })
  })

  it('rejects codes outside the +7 plan', () => {
    const firsts = [...'0125']
    expectEach(
      firsts.flatMap((first) => [`+7 ${first}12 345 67 89`, `${first}123456789`]),
      parsePhone,
      null,
    )
  })

  it('returns null for incomplete numbers', () => {
    expectEach(
      ['', ' ', '+', '8', '+7', '+7 912', '8 912 345', '912 345 67 8', '+7 912 345 67 8', 'abc'],
      parsePhone,
      null,
    )
  })

  it('reads 10 digits without a prefix as a national number', () => {
    // A trunk-8 number with its last digit missing is indistinguishable from 8xx (ADR 0010).
    expect(parsePhone('8 912 345 67 8')?.e164).toBe('+78912345678')
    // Likewise an extra eight with a digit missing reads as +7 8xx.
    expect(parsePhone('+7 8 912 345 67 8')?.e164).toBe('+78912345678')
  })

  it('returns null for extra digits', () => {
    expectEach(
      [
        '+7 912 345 67 890',
        '8 912 345 67 89 0',
        '89123456789 доб. 123',
        '79123456789 7',
        '+7 7 912 345 67 89',
        '8 8 912 345 67 89',
      ],
      parsePhone,
      null,
    )
  })

  it('returns null for numbers of other countries', () => {
    const foreign = [
      '+380 67 123 45 67',
      '+1 202 555 0123',
      '+44 20 7946 0958',
      '+49 30 123456',
      '+375 29 123-45-67',
      '+86 138 0013 8000',
      '+8 912 345 67 89',
      '+9123456789',
      '380671234567',
      '12025550123',
      '00 7 912 345 67 89',
    ]
    expectEach(foreign, parsePhone, null)
  })

  it('treats a plus only before the first digit as the international prefix', () => {
    expect(parsePhone('8 912 345 67 89 +')?.e164).toBe(E164)
    expect(parsePhone('9+123456789')?.e164).toBe(E164)
    expect(parsePhone('тел. +8 912 345 67 89')).toBeNull()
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

describe('formatPhone', () => {
  it('formats every style', () => {
    expect(formatPhone('79123456789', 'e164')).toBe('+79123456789')
    expect(formatPhone('79123456789', 'national')).toBe('8 (912) 345-67-89')
    expect(formatPhone('79123456789', 'international')).toBe('+7 912 345-67-89')
    expect(formatPhone('79123456789', 'mask')).toBe('+7 (912) 345-67-89')
  })

  it('defaults to e164', () => {
    expect(formatPhone('8 (912) 345-67-89')).toBe('+79123456789')
  })

  it('returns null for an invalid number', () => {
    for (const style of ['e164', 'national', 'international', 'mask'] as const) {
      expect(formatPhone('+7 912 345', style)).toBeNull()
      expect(formatPhone('+380 67 123 45 67', style)).toBeNull()
    }
  })
})

describe('isValidPhone', () => {
  const ru = '+7 912 345-67-89'
  const ruLandline = '+7 495 123-45-67'
  const kz = '+7 701 123 45 67'
  const kzLandline = '+7 727 123 45 67'

  it('accepts any +7 number by default', () => {
    const all = [ru, ruLandline, kz, kzLandline, '+7 600 123 45 67']
    expect(all.filter((v) => isValidPhone(v))).toEqual(all)
    expect(all.filter((v) => isValidPhone(v, {}))).toEqual(all)
    expect(all.filter((v) => isValidPhone(v, { country: 'any', type: 'any' }))).toEqual(all)
  })

  it('filters by country', () => {
    expect(isValidPhone(ru, { country: 'RU' })).toBe(true)
    expect(isValidPhone(ruLandline, { country: 'RU' })).toBe(true)
    expect(isValidPhone(kz, { country: 'RU' })).toBe(false)
    expect(isValidPhone(kz, { country: 'KZ' })).toBe(true)
    expect(isValidPhone(ru, { country: 'KZ' })).toBe(false)
  })

  it('filters by type', () => {
    expect(isValidPhone(ru, { type: 'mobile' })).toBe(true)
    expect(isValidPhone(kz, { type: 'mobile' })).toBe(true)
    expect(isValidPhone(ruLandline, { type: 'mobile' })).toBe(false)
    expect(isValidPhone(kzLandline, { type: 'mobile' })).toBe(false)
    expect(isValidPhone('+7 600 123 45 67', { type: 'mobile' })).toBe(false)
    expect(isValidPhone(ru, { country: 'RU', type: 'mobile' })).toBe(true)
    expect(isValidPhone(kz, { country: 'RU', type: 'mobile' })).toBe(false)
  })

  it('rejects foreign and incomplete numbers whatever the options', () => {
    const invalid = ['+380 67 123 45 67', '+1 202 555 0123', '+7 912 345', '']
    expect(invalid.filter((v) => isValidPhone(v))).toEqual([])
    expect(invalid.filter((v) => isValidPhone(v, { country: 'RU' }))).toEqual([])
    expect(invalid.filter((v) => isValidPhone(v, { country: 'any', type: 'any' }))).toEqual([])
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
