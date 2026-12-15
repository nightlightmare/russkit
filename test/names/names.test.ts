import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import * as namesModule from '../../src/names/index'
import { type Case, declineName, detectGender, type FullName } from '../../src/names/index'
import * as rules from '../../src/names/rules'
import namesJson from '../../fixtures/names.json' with { type: 'json' }
import readme from '../../README.md?raw'
import python from '../../python/src/russkit/names.py?raw'
import { type Case as FixtureCase, check, fixture as typed, title } from '../fixtures'

const fixture = typed<{
  declensions: { values: [FullName, 'm' | 'f' | null, string[]][] }
  cases: FixtureCase[]
}>(namesJson)
const CASES: Case[] = [
  'nominative',
  'genitive',
  'dative',
  'accusative',
  'instrumental',
  'prepositional',
]
const join = (n: FullName): string => [n.last, n.first, n.middle].filter((p) => p != null).join(' ')
const rows = fixture.declensions.values
// Letter-case pattern of a part: a run of capitals is A, of lower-case letters a.
const shape = (s: string): string =>
  s
    .replace(/[А-ЯЁ]+/g, 'A')
    .replace(/[а-яё]+/g, 'a')
    .replace(/(\s|-)+/g, '$1')
const upper = (n: FullName): FullName =>
  Object.fromEntries(Object.entries(n).map(([k, v]) => [k, (v as string).toUpperCase()]))

describe('declineName', () => {
  it('has 500+ fixture cases of 80+ names', () => {
    expect(rows.length).toBeGreaterThanOrEqual(80)
    expect(rows.length * CASES.length).toBeGreaterThanOrEqual(500)
  })

  describe.each(rows.map(([name, , forms]) => [join(name), name, forms] as const))(
    '%s',
    (_, name, forms) => {
      it.each(CASES.map((c, i) => [c, forms[i]] as const))('%s → %s', (c, form) => {
        const result = declineName(name, c)
        expect(Object.keys(result)).toStrictEqual(Object.keys(name))
        expect(join(result)).toBe(form)
      })
    },
  )

  it.each(fixture.cases.map((c) => [title(c), c] as const))('%s', (_, c) => {
    check(namesModule, c)
  })

  it('returns a new object and keeps extra keys', () => {
    const name = { last: 'Иванов', id: 7 }
    const result = declineName(name, 'nominative')
    expect(result).not.toBe(name)
    expect(result).toStrictEqual({ last: 'Иванов', id: 7 })
    expect(declineName(name, 'dative')).toStrictEqual({ last: 'Иванову', id: 7 })
  })

  it('returns non-string parts as given', () => {
    const name = { last: 'Иванов', first: undefined, middle: null } as unknown as FullName
    expect(declineName(name, 'dative')).toStrictEqual({
      last: 'Иванову',
      first: undefined,
      middle: null,
    })
  })

  const word = fc.stringMatching(/^[А-ЯЁ]?[а-яё]{1,10}$/)
  const name = fc.record(
    {
      last: fc.oneof(
        word,
        fc.tuple(word, word).map(([a, b]) => `${a}-${b}`),
      ),
      first: word,
      middle: fc.oneof(
        word,
        word.map((w) => `${w} оглы`),
      ),
    },
    { requiredKeys: [] },
  )
  const gender = fc.constantFrom<'m' | 'f' | undefined>('m', 'f', undefined)

  it('is the identity in the nominative', () => {
    fc.assert(
      fc.property(name, gender, (n, g) => {
        expect(declineName(n, 'nominative', g ? { gender: g } : {})).toEqual(n)
      }),
    )
  })

  it('preserves capitalization patterns and separators', () => {
    fc.assert(
      fc.property(name, fc.constantFrom(...CASES), gender, (n, c, g) => {
        const opts = g ? { gender: g } : {}
        const result = declineName(n, c, opts)
        for (const k of Object.keys(n) as (keyof FullName)[]) {
          const before = n[k] as string
          const after = result[k] as string
          // Lower case stays lower case, the first capital stays, no new spaces or hyphens.
          expect(shape(after).replace(/Aa/g, 'A')).toBe(shape(before).replace(/Aa/g, 'A'))
          expect(after.split(/[\s-]/).length).toBe(before.split(/[\s-]/).length)
        }
        expect(declineName(upper(n), c, opts)).toEqual(upper(result))
      }),
    )
  })

  it('is stable when declined twice from the nominative', () => {
    fc.assert(
      fc.property(name, fc.constantFrom(...CASES), (n, c) => {
        expect(declineName(n, c)).toEqual(declineName({ ...n }, c))
      }),
    )
  })

  it('never throws for strings', () => {
    fc.assert(
      fc.property(
        fc.string(),
        fc.string(),
        fc.string(),
        fc.constantFrom(...CASES),
        (l, f, m, c) => {
          const result = declineName({ last: l, first: f, middle: m }, c)
          expect(Object.keys(result)).toStrictEqual(['last', 'first', 'middle'])
        },
      ),
    )
  })

  it('has the declared type', () => {
    expectTypeOf(declineName).parameters.toEqualTypeOf<
      [FullName, Case, ({ gender?: 'm' | 'f' | null } | undefined)?]
    >()
    expectTypeOf(declineName).returns.toEqualTypeOf<FullName>()
    expectTypeOf<FullName>().toEqualTypeOf<{ last?: string; first?: string; middle?: string }>()
  })
})

describe('detectGender', () => {
  it.each(rows.map(([name, g]) => [join(name), name, g] as const))('%s → %s', (_, name, g) => {
    expect(detectGender(name)).toBe(g)
  })

  it('has the declared type', () => {
    expectTypeOf(detectGender).toEqualTypeOf<(name: FullName) => 'm' | 'f' | null>()
  })
})

describe('rules', () => {
  it('are the same strings in the Python port', () => {
    for (const [name, value] of Object.entries(rules)) {
      const literal = new RegExp(`^_${name}\\s*=\\s*\\(?([\\s\\S]*?)\\)?\\n(?=\\S|$)`, 'm')
      const body = literal.exec(python)?.[1] ?? ''
      const strings = [...body.matchAll(/"([^"]*)"/g)].map((m) => m[1]).join('')
      expect({ [name]: strings }).toStrictEqual({ [name]: value })
    }
  })
})

describe('README', () => {
  // Every `call // result` line of the README section runs as a test (a doctest).
  const block = /## Склонение ФИО\n+```ts\n([^`]+)```/.exec(readme)?.[1] ?? ''
  const examples = [...block.matchAll(/^(.+?) \/\/ (.+)$/gm)].map((m) => [m[1], m[2]])

  it('has the examples', () => {
    expect(examples.length).toBeGreaterThanOrEqual(5)
  })

  it.each(examples)('%s', (code, expected) => {
    const run = new Function('declineName', 'detectGender', `return ${code}`) as (
      ...a: unknown[]
    ) => unknown
    expect(run(declineName, detectGender)).toStrictEqual(new Function(`return ${expected}`)())
  })
})
