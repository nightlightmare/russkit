import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { formatAsYouType, formatPhone, parsePhone } from '../../src/phone/index'
import { deletions, nationalNumber, PARTIAL_MASK } from './helpers'

const prefixes = (s: string): string[] => [...s].map((_, i) => s.slice(0, i + 1))

describe('formatAsYouType', () => {
  it('formats the README example', () => {
    expect(formatAsYouType('+7912345')).toEqual({
      value: '+7 (912) 345',
      digits: '912345',
      complete: false,
    })
  })

  it('builds the mask step by step after +7', () => {
    expect(prefixes('+79123456789').map((s) => formatAsYouType(s).value)).toEqual([
      '+',
      '+7',
      '+7 (9',
      '+7 (91',
      '+7 (912',
      '+7 (912) 3',
      '+7 (912) 34',
      '+7 (912) 345',
      '+7 (912) 345-6',
      '+7 (912) 345-67',
      '+7 (912) 345-67-8',
      '+7 (912) 345-67-89',
    ])
  })

  it('keeps a leading 8 as the national prefix', () => {
    expect(prefixes('89123456789').map((s) => formatAsYouType(s).value)).toEqual([
      '8',
      '8 (9',
      '8 (91',
      '8 (912',
      '8 (912) 3',
      '8 (912) 34',
      '8 (912) 345',
      '8 (912) 345-6',
      '8 (912) 345-67',
      '8 (912) 345-67-8',
      '8 (912) 345-67-89',
    ])
  })

  it('adds +7 when the input starts with the code', () => {
    expect(formatAsYouType('9').value).toBe('+7 (9')
    expect(formatAsYouType('495').value).toBe('+7 (495')
    expect(formatAsYouType('9123456789')).toEqual({
      value: '+7 (912) 345-67-89',
      digits: '9123456789',
      complete: true,
    })
    expect(formatAsYouType('7912').value).toBe('+7 (912')
  })

  it('reports the national digits and completeness', () => {
    expect(formatAsYouType('')).toEqual({ value: '', digits: '', complete: false })
    expect(formatAsYouType('+')).toEqual({ value: '+', digits: '', complete: false })
    expect(formatAsYouType('8')).toEqual({ value: '8', digits: '', complete: false })
    expect(formatAsYouType('+7 (912) 345-67-8')).toEqual({
      value: '+7 (912) 345-67-8',
      digits: '912345678',
      complete: false,
    })
    expect(formatAsYouType('8 912 345 67 89')).toEqual({
      value: '8 (912) 345-67-89',
      digits: '9123456789',
      complete: true,
    })
  })

  it('is not complete for a full mask with a code outside the +7 plan', () => {
    expect(formatAsYouType('+7 012 345 67 89')).toEqual({
      value: '+7 (012) 345-67-89',
      digits: '0123456789',
      complete: false,
    })
  })

  it('drops an extra eight after +7 once the eleventh digit arrives', () => {
    expect(formatAsYouType('+7 8').value).toBe('+7 (8')
    expect(formatAsYouType('+7 8 912 345 67 8').value).toBe('+7 (891) 234-56-78')
    expect(formatAsYouType('+7 8 912 345 67 89')).toEqual({
      value: '+7 (912) 345-67-89',
      digits: '9123456789',
      complete: true,
    })
    expect(formatAsYouType('+7 800 555 35 35').value).toBe('+7 (800) 555-35-35')
  })

  it('ignores digits past a full mask', () => {
    expect(formatAsYouType('+7 (912) 345-67-890')).toEqual({
      value: '+7 (912) 345-67-89',
      digits: '9123456789',
      complete: true,
    })
    expect(formatAsYouType('8 (912) 345-67-8999').value).toBe('8 (912) 345-67-89')
  })

  it('leaves numbers of other countries unformatted', () => {
    expect(formatAsYouType('+380 67 123')).toEqual({
      value: '+38067123',
      digits: '',
      complete: false,
    })
    expect(formatAsYouType('+1').value).toBe('+1')
  })

  it('drops junk characters', () => {
    expect(formatAsYouType('тел +7 abc 912').value).toBe('+7 (912')
    expect(formatAsYouType('abc')).toEqual({ value: '', digits: '', complete: false })
  })

  it('gives a partial mask for every prefix of many inputs', () => {
    for (const input of [
      '+79123456789',
      '89123456789',
      '9123456789',
      '+7 8 912 345 67 89',
      '8 (912) 345-67-89',
      '+7 (912) 345-67-89',
      '+380 67 123 45 67',
      '4951234567',
    ]) {
      const bad = prefixes(input).filter((p) => !PARTIAL_MASK.test(formatAsYouType(p).value))
      expect(bad).toEqual([])
    }
  })

  it('agrees with formatPhone and parsePhone on a complete number', () => {
    fc.assert(
      fc.property(nationalNumber, (n) => {
        const r = formatAsYouType(`+7${n}`)
        expect(r).toEqual({ value: formatPhone(n, 'mask'), digits: n, complete: true })
        expect(formatAsYouType(`8${n}`).value).toBe(parsePhone(n)!.national)
      }),
    )
  })

  it('gives a partial mask for any input, and reformatting it changes nothing', () => {
    fc.assert(
      fc.property(fc.string({ unit: fc.constantFrom(...'+78901234 ()-a') }), (s) => {
        const r = formatAsYouType(s)
        expect(r.value).toMatch(PARTIAL_MASK)
        expect(formatAsYouType(r.value)).toEqual(r)
        expect(r.digits.length).toBeLessThanOrEqual(10)
        expect(r.complete).toBe(r.digits.length === 10 && parsePhone(r.value) !== null)
      }),
    )
  })

  it('keeps a partial mask after deleting any character', () => {
    fc.assert(
      fc.property(nationalNumber, fc.constantFrom('+7', '8', ''), (n, p) => {
        const edited = prefixes(p + n).flatMap((s) => deletions(formatAsYouType(s).value))
        expect(edited.filter((d) => !PARTIAL_MASK.test(formatAsYouType(d).value))).toEqual([])
      }),
    )
  })

  it('removes the last digit on backspace at the end', () => {
    const steps: string[] = []
    let v = formatAsYouType('+79123456789').value
    while (v) {
      v = formatAsYouType(v.slice(0, -1)).value
      steps.push(v)
    }
    expect(steps).toEqual([
      '+7 (912) 345-67-8',
      '+7 (912) 345-67',
      '+7 (912) 345-6',
      '+7 (912) 345',
      '+7 (912) 34',
      '+7 (912) 3',
      '+7 (912',
      '+7 (91',
      '+7 (9',
      '+7',
      '+',
      '',
    ])
  })
})
