import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import * as regionsModule from '../../src/regions/index'
import { regionName, regions } from '../../src/regions/index'
import regionsJson from '../../fixtures/regions.json' with { type: 'json' }
import readme from '../../README.md?raw'
import { type Case, check, fixture as typed, title } from '../fixtures'

const fixture = typed<{
  regions: { values: [string, string][] }
  unnamed: { values: string[] }
  cases: Case[]
}>(regionsJson)
const table = new Map(fixture.regions.values)

describe('regions', () => {
  it('lists exactly the fixture codes and names', () => {
    // Integer-like keys (10–95) enumerate before 01–09, so compare in code order.
    const entries = Object.entries(regions).sort(([a], [b]) => (a < b ? -1 : 1))
    expect(entries).toStrictEqual(fixture.regions.values)
  })

  it('has the 89 subjects of Article 65 with unique, non-empty, trimmed names', () => {
    const names = Object.values(regions)
    expect(names).toHaveLength(89)
    expect(new Set(names).size).toBe(names.length)
    for (const name of names) expect(name).toMatch(/^\S(.*\S)?$/)
  })

  it('uses two-digit codes 01–79, 83, 86, 87, 89 and 90–95', () => {
    for (const code of Object.keys(regions))
      expect(code).toMatch(/^(0[1-9]|[1-7]\d|8[3679]|9[0-5])$/)
  })

  it('is read-only', () => {
    expect(Object.isFrozen(regions)).toBe(true)
    expect(() => {
      ;(regions as Record<string, string>)['77'] = 'Москва'
    }).toThrow(TypeError)
    expectTypeOf(regions).toEqualTypeOf<Readonly<Record<string, string>>>()
  })
})

describe('regionName', () => {
  it.each(fixture.regions.values)('%s → %s', (code, name) => {
    expect(regionName(code)).toBe(name)
  })

  it.each(fixture.unnamed.values)('%j → undefined', (code) => {
    expect(regionName(code)).toBeUndefined()
  })

  it.each(fixture.cases.map((c) => [title(c), c] as const))('%s', (_, c) => {
    check(regionsModule, c)
  })

  it('names only the table codes', () => {
    fc.assert(
      fc.property(fc.oneof(fc.string(), fc.stringMatching(/^\d{1,3}$/)), (s) => {
        expect(regionName(s)).toBe(table.get(s))
      }),
    )
  })

  it('has the declared type', () => {
    expectTypeOf(regionName).toEqualTypeOf<(code: string) => string | undefined>()
  })
})

describe('README', () => {
  // Every `call // 'result'` line of the README section runs as a test (a doctest).
  const block = /## Регионы\n+```ts\n([^`]+)```/.exec(readme)?.[1] ?? ''
  const examples = [...block.matchAll(/^(.+?) \/\/ (.+)$/gm)].map((m) => [m[1], m[2]])

  it('has the examples', () => {
    expect(examples.length).toBeGreaterThanOrEqual(4)
  })

  it.each(examples)('%s', (code, expected) => {
    const run = new Function('regions', 'regionName', `return ${code}`) as (
      ...a: unknown[]
    ) => unknown
    expect(run(regions, regionName)).toStrictEqual(new Function(`return ${expected}`)())
  })
})
