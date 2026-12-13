import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { formatAsYouType, formatPhone, parsePhone } from '../../src/phone/index'
import phoneJson from '../../fixtures/phone.json' with { type: 'json' }
import { deletions, nationalNumber, PARTIAL_MASK } from './helpers'

const { asYouType } = phoneJson

const prefixes = (s: string): string[] => [...s].map((_, i) => s.slice(0, i + 1))

describe('formatAsYouType', () => {
  it.each(asYouType.typed.map((t) => [t.input, t.values] as const))(
    'builds the mask step by step: %s',
    (input, values) => {
      expect(prefixes(input).map((s) => formatAsYouType(s).value)).toEqual(values)
    },
  )

  it('gives a partial mask for every prefix of many inputs', () => {
    for (const input of asYouType.prefixesStayPartial) {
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
    let v = formatAsYouType(asYouType.backspace.input).value
    while (v) {
      v = formatAsYouType(v.slice(0, -1)).value
      steps.push(v)
    }
    expect(steps).toEqual(asYouType.backspace.values)
  })
})
