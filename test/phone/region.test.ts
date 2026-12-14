import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import regionJson from '../../fixtures/phone-region.json' with { type: 'json' }
import data from '../../scripts/data/phone-regions.json' with { type: 'json' }
import readme from '../../README.md?raw'
import { parsePhone, phoneRegion } from '../../src/phone/index'
import { regionName } from '../../src/regions/index'
import { type Case, check, fixture as typed, title } from '../fixtures'
import { nationalNumber } from './helpers'

const fixture = typed<{
  sameNumber: { region: string; inputs: string[] }
  cases: Case[]
}>(regionJson)
const codes: Record<string, string> = data.codes

const digits = (n: number): fc.Arbitrary<string> =>
  fc.string({ unit: fc.constantFrom(...'0123456789'), minLength: n, maxLength: n })

describe('phoneRegion', () => {
  it.each(fixture.cases.map((c) => [title(c), c] as const))('%s', (_, c) => {
    check({ phoneRegion }, c)
  })

  it.each(fixture.sameNumber.inputs)('%s → 77', (input) => {
    expect(phoneRegion(input)).toBe(fixture.sameNumber.region)
  })

  it('maps every ABC code of the generated table, and only those', () => {
    for (let abc = 300; abc < 900; abc++) {
      expect([abc, phoneRegion(`+7 ${abc} 123-45-67`)]).toEqual([abc, codes[abc] ?? null])
    }
  })

  it('gives subject codes that have a name in russkit/regions', () => {
    for (const subject of Object.values(codes)) expect(regionName(subject)).toBeTypeOf('string')
  })

  it('depends only on the ABC code of a valid RU landline number', () => {
    fc.assert(
      fc.property(nationalNumber, (n) => {
        const r = phoneRegion('+7' + n)
        const p = parsePhone('+7' + n)
        expect(r).toBe(codes[n.slice(0, 3)] ?? null)
        expect(r === null || (p?.country === 'RU' && p.type === 'landline')).toBe(true)
      }),
    )
  })

  it('is null for mobile, Kazakh and toll-free numbers', () => {
    fc.assert(
      fc.property(fc.constantFrom('9', '6', '7', '800'), digits(9), (prefix, rest) => {
        expect(phoneRegion('8' + (prefix + rest).slice(0, 10))).toBeNull()
      }),
    )
  })

  it('never throws and returns null or a two-digit code', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const r = phoneRegion(s)
        expect(r === null || /^\d\d$/.test(r)).toBe(true)
        expect(r).toBe(phoneRegion(parsePhone(s)?.e164 ?? ''))
      }),
    )
  })

  it('has the declared type', () => {
    expectTypeOf(phoneRegion).toEqualTypeOf<(input: string) => string | null>()
  })
})

describe('README', () => {
  // Every `call // 'result'` line of the README section runs as a test (a doctest).
  const block = /### Регион стационарного номера\n+```ts\n([^`]+)```/.exec(readme)?.[1] ?? ''
  const examples = [...block.matchAll(/^(.+?) \/\/ (.+)$/gm)].map((m) => [m[1], m[2]])

  it('has the examples', () => {
    expect(examples.length).toBeGreaterThanOrEqual(4)
  })

  it.each(examples)('%s', (code, expected) => {
    const run = new Function('phoneRegion', 'regionName', `return ${code}`) as (
      ...a: unknown[]
    ) => unknown
    expect(run(phoneRegion, regionName)).toStrictEqual(new Function(`return ${expected}`)())
  })
})
