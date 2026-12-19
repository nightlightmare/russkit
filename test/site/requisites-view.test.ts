// The requisites page's view helpers: the README reference values, OGRN/OGRNIP dispatch by
// length, error timing (docs/design/promo.md Q10) and the status texts in both languages.
import { describe, expect, it } from 'vitest'
import { EN_ERRORS, STRINGS } from '../../site/i18n.mjs'
import {
  EXAMPLES,
  FIELDS,
  type FieldId,
  type FieldContext,
  type FieldView,
  fieldView,
  GROUPS,
  type GroupId,
  groupCalls,
  type InfoTexts,
  infoRows,
  isComplete,
  ogrnEntry,
  statusText,
  type StatusTexts,
} from '../../site/src/requisites-view'
import { catalogue } from '../../site/src/snippets'
import { messages, type RequisitesError } from '../../src/requisites'

const BIK = '044525225'
const typing = { blurred: false, bik: BIK }
const blurred = { blurred: true, bik: BIK }
const view = (field: FieldId, value: string, context: FieldContext = typing): FieldView =>
  fieldView(field, value, context)

/** `value` with digit `i` changed to the next digit. */
const changed = (value: string, i: number): string =>
  value.slice(0, i) + ((+value[i]! + 1) % 10) + value.slice(i + 1)

const texts = (lang: 'ru' | 'en'): StatusTexts => {
  const r = STRINGS[lang].requisites as unknown as Omit<StatusTexts, 'errors'>
  return {
    hints: r.hints,
    valid: r.valid,
    notes: r.notes,
    errors: (lang === 'ru' ? messages : EN_ERRORS) as Record<RequisitesError, string>,
  }
}

// The README reference values, by field.
const REFERENCE: [FieldId, string, FieldView][] = [
  ['inn', '7707083893', { state: 'valid', value: '7707083893', note: 'legal' }],
  ['inn', '500100732259', { state: 'valid', value: '500100732259', note: 'individual' }],
  ['ogrn', '1027700132195', { state: 'valid', value: '1027700132195', note: 'ogrn' }],
  ['ogrn', '304500116000157', { state: 'valid', value: '304500116000157', note: 'ogrnip' }],
  ['snils', '112-233-445 95', { state: 'valid', value: '112-233-445 95' }],
  ['snils', '11223344595', { state: 'valid', value: '112-233-445 95' }],
  ['kpp', '773601001', { state: 'valid', value: '773601001' }],
  ['bik', '044525225', { state: 'valid', value: '044525225' }],
  ['account', '40702810078000000000', { state: 'valid', value: '40702810078000000000' }],
  ['corr', '30101810400000000225', { state: 'valid', value: '30101810400000000225' }],
]

describe('fieldView', () => {
  it.each(REFERENCE)('accepts the README value %s %s', (field, value, expected) => {
    expect(view(field, value)).toEqual(expected)
  })

  // One wrong digit in each checksummed reference value: the check digit itself and a digit in
  // the middle. A complete value shows the error while typing.
  it.each(REFERENCE.filter(([field]) => field !== 'kpp' && field !== 'bik'))(
    'reports a checksum error for one wrong digit in %s %s',
    (field, value) => {
      const digits = value.replace(/\D/g, '')
      for (const i of [digits.length - 1, 4])
        expect(view(field, changed(digits, i))).toEqual({ state: 'invalid', error: 'checksum' })
    },
  )

  it('normalizes spaces and dashes', () => {
    expect(view('inn', ' 7707 083 893 ')).toEqual(REFERENCE[0]![2])
    expect(view('account', '40702 810 0 7800 0000000')).toEqual({
      state: 'valid',
      value: '40702810078000000000',
    })
  })

  it('checks the accounts against the BIK field', () => {
    const account = EXAMPLES.account
    expect(view('account', account, { blurred: false, bik: '' })).toEqual({
      state: 'invalid',
      error: 'invalid_bik',
    })
    expect(view('account', account, { blurred: false, bik: '044525226' })).toEqual({
      state: 'invalid',
      error: 'checksum',
    })
    expect(view('corr', EXAMPLES.corr, { blurred: false, bik: '044525' })).toEqual({
      state: 'invalid',
      error: 'invalid_bik',
    })
  })

  describe('error timing', () => {
    it('shows the hint for an empty field, even after a blur', () => {
      for (const field of FIELDS) {
        expect(view(field, '')).toEqual({ state: 'hint' })
        expect(view(field, ' - ', blurred)).toEqual({ state: 'hint' })
      }
    })

    it('shows the hint while a value is short, and the error after a blur', () => {
      expect(view('inn', '77070')).toEqual({ state: 'hint' })
      expect(view('inn', '77070', blurred)).toEqual({ state: 'invalid', error: 'wrong_length' })
      expect(view('snils', '112-233', blurred)).toEqual({ state: 'invalid', error: 'wrong_length' })
      expect(view('kpp', '7736', blurred)).toEqual({ state: 'invalid', error: 'wrong_format' })
      expect(view('inn', '77a', blurred)).toEqual({ state: 'invalid', error: 'not_digits' })
    })

    it('treats every accepted length as complete', () => {
      const wrong = changed('7707083893', 9)
      expect(view('inn', wrong)).toEqual({ state: 'invalid', error: 'checksum' })
      expect(view('inn', `${wrong}0`)).toEqual({ state: 'hint' })
      expect(view('inn', `${wrong}0`, blurred)).toEqual({ state: 'invalid', error: 'wrong_length' })
      expect(view('inn', `${wrong}00`)).toEqual({ state: 'invalid', error: 'checksum' })
      expect(view('ogrn', '30450011600015')).toEqual({ state: 'hint' })
      expect(isComplete('ogrn', 13)).toBe(true)
      expect(isComplete('ogrn', 14)).toBe(false)
      expect(isComplete('ogrn', 16)).toBe(true)
    })

    it('shows a valid value at once, before the full length', () => {
      expect(view('inn', '7707083893').state).toBe('valid')
      expect(view('ogrn', '1027700132195').state).toBe('valid')
    })

    it('shows an error for a value longer than the full length', () => {
      expect(view('bik', '0445252250')).toEqual({ state: 'invalid', error: 'wrong_length' })
      expect(view('kpp', '7736010010')).toEqual({ state: 'invalid', error: 'wrong_format' })
    })
  })
})

describe('ogrnEntry', () => {
  it('runs validateOgrnip for 15 digits and validateOgrn otherwise', () => {
    expect(ogrnEntry('304500116000157')).toBe('validateOgrnip')
    expect(ogrnEntry('304 500 116 000 157')).toBe('validateOgrnip')
    expect(ogrnEntry('1027700132195')).toBe('validateOgrn')
    expect(ogrnEntry('30450011600015')).toBe('validateOgrn')
    expect(ogrnEntry('3045001160001570')).toBe('validateOgrn')
  })

  it('reports an OGRNIP checksum error from the OGRNIP rule', () => {
    expect(view('ogrn', changed('304500116000157', 14))).toEqual({
      state: 'invalid',
      error: 'checksum',
    })
    expect(view('ogrn', '30450011600015', blurred)).toEqual({
      state: 'invalid',
      error: 'wrong_length',
    })
  })
})

describe('statusText', () => {
  const ru = texts('ru')
  const en = texts('en')

  it('shows the neutral hint', () => {
    expect(statusText('inn', { state: 'hint' }, ru)).toBe('Введите 10 или 12 цифр')
    expect(statusText('inn', { state: 'hint' }, en)).toBe('Enter 10 or 12 digits')
  })

  it('shows «Верно» with the kind', () => {
    expect(statusText('inn', view('inn', '7707083893'), ru)).toBe('✓ Верно: ИНН юридического лица')
    expect(statusText('ogrn', view('ogrn', '304500116000157'), en)).toBe(
      '✓ Valid: the OGRNIP of a sole proprietor',
    )
    expect(statusText('snils', view('snils', '11223344595'), ru)).toBe('✓ Верно')
  })

  it('shows messages on Russian pages and the English texts on English ones', () => {
    const wrong = view('inn', '7707083894', blurred)
    expect(statusText('inn', wrong, ru)).toBe(`✗ ${messages.checksum}`)
    expect(statusText('inn', wrong, en)).toBe(`✗ ${EN_ERRORS.checksum}`)
  })

  it('has a hint for every field in both languages', () => {
    for (const t of [ru, en]) for (const field of FIELDS) expect(t.hints[field]).toBeTruthy()
  })
})

describe('groupCalls', () => {
  it('shows the README examples for empty fields', () => {
    expect(groupCalls('inn', {})).toEqual([
      { id: 'validateInn', call: { args: [EXAMPLES.inn] } },
      { id: 'innInfo', call: { args: [EXAMPLES.inn] } },
    ])
    expect(groupCalls('bank', { bik: ' ' })).toEqual([
      { id: 'validateBik', call: { args: [BIK] } },
      { id: 'validateAccount', call: { args: [EXAMPLES.account, BIK] } },
      { id: 'validateCorrAccount', call: { args: [EXAMPLES.corr, BIK] } },
    ])
  })

  it('uses the typed values as they are', () => {
    expect(groupCalls('snils', { snils: '112 233' })).toEqual([
      { id: 'validateSnils', call: { args: ['112 233'] } },
      { id: 'formatSnils', call: { args: ['112 233'] } },
    ])
    expect(groupCalls('bank', { bik: '04', account: '1' })[1]).toEqual({
      id: 'validateAccount',
      call: { args: ['1', '04'] },
    })
  })

  it('dispatches the OGRN field by length', () => {
    expect(groupCalls('ogrn', {})[0]!.id).toBe('validateOgrn')
    expect(groupCalls('ogrn', { ogrn: '304500116000157' })[0]!.id).toBe('validateOgrnip')
  })

  it('calls only catalogue entries', () => {
    for (const group of Object.keys(GROUPS) as GroupId[])
      for (const checkDigit of [false, true])
        for (const { id } of groupCalls(group, {}, checkDigit)) expect(catalogue[id]).toBeDefined()
  })

  it('adds the info call after the validator for INN, OGRN and KPP', () => {
    expect(groupCalls('ogrn', { ogrn: '304500116000157' }).map(({ id }) => id)).toEqual([
      'validateOgrnip',
      'ogrnInfo',
    ])
    expect(groupCalls('kpp', { kpp: '773651001' })[1]).toEqual({
      id: 'kppInfo',
      call: { args: ['773651001'] },
    })
  })

  it('passes checkDigit to validateVin only when the box is checked', () => {
    expect(groupCalls('vin', { vin: 'xta' })).toEqual([
      { id: 'validateVin', call: { args: ['xta'] } },
    ])
    expect(groupCalls('vin', {}, true)).toEqual([
      { id: 'validateVin', call: { args: [EXAMPLES.vin], options: { checkDigit: true } } },
    ])
  })

  it('never puts the typed card number into the snippet', () => {
    expect(groupCalls('card', { card: '5555 5555 5555 4444' })).toEqual([
      { id: 'validateCard', call: { args: [EXAMPLES.card] } },
    ])
  })
})

// Issue #54: OMS policy, card, VIN and the info blocks, with the README examples.
describe('OMS policy, card and VIN', () => {
  it('accepts the README values and rejects one changed digit', () => {
    expect(view('oms', '7700 0000 0000 0008')).toEqual({
      state: 'valid',
      value: '7700000000000008',
    })
    expect(view('oms', '7700000000000009')).toEqual({ state: 'invalid', error: 'checksum' })
    expect(view('card', '4111 1111 1111 1111')).toEqual({
      state: 'valid',
      value: '4111111111111111',
    })
    expect(view('card', '4111 1111 1111 1112')).toEqual({ state: 'invalid', error: 'checksum' })
    expect(view('card', '3782 822463 10005')).toEqual({ state: 'valid', value: '378282246310005' })
  })

  it('waits for 16 card digits, or a blur, before an error', () => {
    expect(view('card', '4111 1111 1111 1')).toEqual({ state: 'hint' })
    expect(view('card', '4111 1111 1111 1', blurred)).toEqual({
      state: 'invalid',
      error: 'checksum',
    })
    expect(isComplete('card', 16)).toBe(true)
    expect(isComplete('card', 17)).toBe(false)
    expect(isComplete('card', 20)).toBe(true)
  })

  it('checks the VIN check digit only when asked', () => {
    const russian = 'XTA21099043583142'
    expect(view('vin', 'xta 21099-043583142')).toEqual({ state: 'valid', value: russian })
    expect(view('vin', 'ХТА21099043583142')).toEqual({ state: 'valid', value: russian })
    expect(view('vin', russian, { ...typing, checkDigit: true })).toEqual({
      state: 'invalid',
      error: 'checksum',
    })
    expect(view('vin', '1M8GDM9AXKP042788', { ...typing, checkDigit: true })).toEqual({
      state: 'valid',
      value: '1M8GDM9AXKP042788',
    })
    expect(view('vin', 'XTA21099O43583142')).toEqual({ state: 'invalid', error: 'wrong_format' })
    expect(view('vin', 'XTA2109904358314')).toEqual({ state: 'hint' })
    expect(view('vin', 'XTA2109904358314', blurred)).toEqual({
      state: 'invalid',
      error: 'wrong_format',
    })
  })
})

const info = (lang: 'ru' | 'en'): InfoTexts =>
  (STRINGS[lang].requisites as unknown as { info: InfoTexts }).info

describe('infoRows', () => {
  it('reads innInfo: legal, region 77 «г. Москва», tax office 7707', () => {
    expect(infoRows('inn', '7707083893', info('ru'))).toEqual([
      ['Тип', 'юридическое лицо'],
      ['Регион', '77 — г. Москва'],
      ['Код налоговой инспекции', '7707'],
      ['Иностранная организация', 'нет'],
    ])
    expect(infoRows('inn', '9909123454', info('en'))).toEqual([
      ['Kind', 'legal entity'],
      ['Region', '99 — not a federal subject code'],
      ['Tax office code', '9909'],
      ['Foreign organization', 'yes'],
    ])
  })

  it('reads ogrnInfo: the kind, the year and the region', () => {
    expect(infoRows('ogrn', '1027700132195', info('ru'))).toEqual([
      ['Тип', 'юридическое лицо'],
      ['Год регистрации', '2002'],
      ['Регион', '77 — г. Москва'],
    ])
    expect(infoRows('ogrn', '304500116000157', info('en'))).toEqual([
      ['Kind', 'sole proprietor'],
      ['Registration year', '2004'],
      ['Region', '50 — Московская область'],
    ])
    expect(infoRows('ogrn', '2107700123452', info('ru'))).toEqual([])
  })

  it('reads kppInfo: region, tax office, reason and foreign', () => {
    expect(infoRows('kpp', '773651001', info('ru'))).toEqual([
      ['Регион', '77 — г. Москва'],
      ['Код налоговой инспекции', '7736'],
      ['Причина постановки на учёт', '51'],
      ['Иностранная организация', 'да'],
    ])
  })

  it('has nothing for invalid values and for the other fields', () => {
    expect(infoRows('inn', '7707083894', info('ru'))).toEqual([])
    expect(infoRows('kpp', '773600001', info('ru'))).toEqual([])
    expect(infoRows('snils', EXAMPLES.snils, info('ru'))).toEqual([])
  })
})
