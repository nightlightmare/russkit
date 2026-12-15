import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  innInfo,
  type InnInfo,
  kppInfo,
  type KppInfo,
  ogrnInfo,
  type OgrnInfo,
  validateInn,
  validateKpp,
  validateOgrn,
  validateOgrnip,
} from '../../src/requisites/index'
import infoJson from '../../fixtures/requisites-info.json' with { type: 'json' }
import readme from '../../README.md?raw'
import { type Case, check, fixture as typed, title } from '../fixtures'
import { makeInn10, makeInn12 } from './helpers'

const fixture = typed(infoJson)

const digits = (n: number) =>
  fc.string({ unit: fc.constantFrom(...'0123456789'), minLength: n, maxLength: n })
const reasonCode = fc.string({
  unit: fc.constantFrom(...'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
  minLength: 2,
  maxLength: 2,
})
/** A valid OGRN (13 digits, mod 11) or OGRNIP (15 digits, mod 13) from its leading digits. */
const makeOgrn = (base: string): string =>
  base + ((BigInt(base) % (base.length === 12 ? 11n : 13n)) % 10n).toString()

describe('shared fixture', () => {
  it.each(fixture.cases.map((c: Case) => [title(c), c] as const))('%s', (_, c) => {
    check({ innInfo, ogrnInfo, kppInfo }, c)
  })

  it('covers the reference values of the issue', () => {
    const args = fixture.cases.map((c) => c.args[0])
    for (const v of ['7707083893', '1027700132195', '304500116000157', '9909123454']) {
      expect(args).toContain(v)
    }
    for (const r of ['01', '43', '51', 'AB', '00']) {
      expect(args).toContain(`7736${r}001`)
    }
  })
})

describe('innInfo', () => {
  it('is null exactly when validateInn rejects the input', () => {
    fc.assert(
      fc.property(fc.oneof(fc.string(), digits(10), digits(12)), (v) => {
        expect(innInfo(v) === null).toBe(!validateInn(v).valid)
      }),
    )
  })

  it('reads the region, tax office and kind of any valid INN', () => {
    fc.assert(
      fc.property(fc.oneof(digits(9).map(makeInn10), digits(10).map(makeInn12)), (inn) => {
        expect(innInfo(inn)).toEqual({
          kind: inn.length === 10 ? 'legal' : 'individual',
          region: inn.slice(0, 2),
          taxOffice: inn.slice(0, 4),
          foreign: inn.length === 10 && inn.startsWith('9909'),
        })
      }),
    )
  })

  it('reports foreign for every valid 10-digit INN starting 9909, not for 12 digits', () => {
    fc.assert(
      fc.property(digits(5), digits(6), (a, b) => {
        expect(innInfo(makeInn10(`9909${a}`))?.foreign).toBe(true)
        expect(innInfo(makeInn12(`9909${b}`))?.foreign).toBe(false)
      }),
    )
  })
})

describe('ogrnInfo', () => {
  it('is null whenever both OGRN validators reject the input', () => {
    fc.assert(
      fc.property(fc.oneof(fc.string(), digits(13), digits(15)), (v) => {
        const rejected = !validateOgrn(v).valid && !validateOgrnip(v).valid
        expect(rejected && ogrnInfo(v) !== null).toBe(false)
      }),
    )
  })

  it('reads kind, region and year by the first digit and length', () => {
    fc.assert(
      fc.property(fc.oneof(digits(12), digits(14)), (base) => {
        const v = makeOgrn(base)
        const kind =
          v.length === 13
            ? '15'.includes(v[0]!)
              ? 'legal'
              : null
            : v[0] === '3'
              ? 'individual'
              : null
        expect(ogrnInfo(v)).toEqual(
          kind && { kind, region: v.slice(3, 5), year: 2000 + Number(v.slice(1, 3)) },
        )
      }),
    )
  })
})

describe('kppInfo', () => {
  it('is null exactly when validateKpp rejects the input', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.string(),
          fc.tuple(digits(4), reasonCode, digits(3)).map((p) => p.join('')),
        ),
        (v) => {
          expect(kppInfo(v) === null).toBe(!validateKpp(v).valid)
        },
      ),
    )
  })

  it('reads region, tax office and reason; foreign for numeric reasons 51–99', () => {
    fc.assert(
      fc.property(digits(4), reasonCode, digits(3), (office, reason, n) => {
        fc.pre(reason !== '00')
        const numeric = /^\d\d$/.test(reason)
        expect(kppInfo(office + reason + n)).toEqual({
          region: office.slice(0, 2),
          taxOffice: office,
          reason,
          foreign: numeric && Number(reason) >= 51,
        })
      }),
    )
  })
})

describe('types', () => {
  it('has the declared signatures', () => {
    expectTypeOf(innInfo).returns.toEqualTypeOf<InnInfo | null>()
    expectTypeOf(ogrnInfo).returns.toEqualTypeOf<OgrnInfo | null>()
    expectTypeOf(kppInfo).returns.toEqualTypeOf<KppInfo | null>()
    expectTypeOf<InnInfo>().toEqualTypeOf<{
      kind: 'legal' | 'individual'
      region: string
      taxOffice: string
      foreign: boolean
    }>()
    expectTypeOf<OgrnInfo>().toEqualTypeOf<{
      kind: 'legal' | 'individual'
      region: string
      year: number
    }>()
    expectTypeOf<KppInfo>().toEqualTypeOf<{
      region: string
      taxOffice: string
      reason: string
      foreign: boolean
    }>()
  })
})

describe('README', () => {
  // Every `call // result` line of the README section runs as a test (a doctest).
  const block = /### Регион и тип по ИНН, ОГРН и КПП\n+```ts\n([^`]+)```/.exec(readme)?.[1] ?? ''
  const examples = [...block.matchAll(/^((?:innInfo|ogrnInfo|kppInfo)\(.+?\)) \/\/ (.+)$/gm)].map(
    (m) => [m[1]!, m[2]!],
  )

  it('has the examples', () => {
    expect(examples.length).toBeGreaterThanOrEqual(6)
  })

  it.each(examples)('%s', (code, expected) => {
    const run = new Function('innInfo', 'ogrnInfo', 'kppInfo', `return ${code}`) as (
      ...fns: unknown[]
    ) => unknown
    expect(run(innInfo, ogrnInfo, kppInfo)).toEqual(new Function(`return ${expected}`)())
  })
})
