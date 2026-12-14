import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { type Case, type Gender, numberToWords, ordinalToWords } from '../../src/words/index'
import ordinalsJson from '../../fixtures/words-ordinals.json' with { type: 'json' }
import { type Case as FixtureCase, check, fixture as typed, title } from '../fixtures'

type Kind = 'm' | 'f' | 'n' | 'plural'
interface Paradigm {
  n: string
  forms: Record<Kind, string[]> & { animate: { m: string; plural: string } }
}
const fixture = typed<{
  nominative: { values: [string, string][] }
  paradigms: { cases: Case[]; values: Paradigm[] }
  cases: FixtureCase[]
}>(ordinalsJson)
const CASES = fixture.paradigms.cases
const KINDS: Kind[] = ['m', 'f', 'n', 'plural']
const MAX = 10n ** 21n - 1n

type Opts = NonNullable<Parameters<typeof ordinalToWords>[1]>
const kindOpts = (kind: Kind): Opts => (kind === 'plural' ? { plural: true } : { gender: kind })

const references = fixture.paradigms.values.flatMap(({ n, forms }) => [
  ...KINDS.flatMap((kind) =>
    CASES.map((c, i) => ({
      n: BigInt(n),
      title: `${kind} ${c}`,
      opts: { ...kindOpts(kind), case: c },
      words: forms[kind][i] as string,
    })),
  ),
  ...(['m', 'plural'] as const).map((kind) => ({
    n: BigInt(n),
    title: `${kind} animate accusative`,
    opts: { ...kindOpts(kind), case: 'accusative' as const, animate: true },
    words: forms.animate[kind],
  })),
])

describe('ordinalToWords', () => {
  it.each(fixture.nominative.values)('%s → %s', (n, words) => {
    expect(ordinalToWords(BigInt(n))).toBe(words)
  })

  const safe = fixture.nominative.values.filter(([n]) => BigInt(n) <= 2n ** 53n)
  it.each(safe)('%s as number → %s', (n, words) => {
    expect(ordinalToWords(Number(n))).toBe(words)
  })

  it.each(references)('$n $title → $words', ({ n, opts, words }) => {
    expect(ordinalToWords(n, opts)).toBe(words)
  })

  it.each(fixture.cases.map((c) => [title(c), c] as const))('%s', (_, c) => {
    check({ ordinalToWords }, c)
  })

  it('covers 0–120, round numbers up to 10^18 and третий everywhere', () => {
    const covered = new Set(fixture.nominative.values.map(([n]) => BigInt(n)))
    for (let n = 0n; n <= 120n; n++) expect(covered.has(n)).toBe(true)
    for (let p = 3n; p <= 18n; p += 3n) expect(covered.has(10n ** p)).toBe(true)
    expect(fixture.paradigms.values.map(({ n }) => n)).toContain('3')
  })

  it('has the README examples', () => {
    expect(ordinalToWords(21, { gender: 'n' })).toBe('двадцать первое')
    expect(ordinalToWords(2027, { case: 'genitive' })).toBe('две тысячи двадцать седьмого')
    expect(ordinalToWords(2000, { case: 'genitive' })).toBe('двухтысячного')
    expect(ordinalToWords(21_000)).toBe('двадцатиоднотысячный')
    expect(ordinalToWords(1_500_000n)).toBe('один миллион пятисоттысячный')
    expect(ordinalToWords(3, { gender: 'f', case: 'prepositional' })).toBe('третьей')
    expect(ordinalToWords(1, { plural: true, case: 'accusative', animate: true })).toBe('первых')
    expect(ordinalToWords(0)).toBe('нулевой')
  })

  const gender = fc.constantFrom<Gender>('m', 'f', 'n')
  const grammaticalCase = fc.constantFrom(...CASES)
  const opts = fc.record(
    { gender, plural: fc.boolean(), case: grammaticalCase, animate: fc.boolean() },
    { requiredKeys: [] },
  )

  it('differs from numberToWords only in the last word', () => {
    fc.assert(
      fc.property(
        fc.bigInt({ min: 0n, max: MAX }).filter((n) => n % 1000n !== 0n),
        opts,
        (n, o) => {
          const cardinal = numberToWords(n).split(' ')
          const ordinal = ordinalToWords(n, o).split(' ')
          expect(ordinal.length).toBe(cardinal.length)
          expect(ordinal.slice(0, -1)).toEqual(cardinal.slice(0, -1))
          expect(ordinal.at(-1)).not.toBe(cardinal.at(-1))
        },
      ),
    )
  })

  it('fuses only the last group of a round number', () => {
    fc.assert(
      fc.property(
        fc.bigInt({ min: 1n, max: MAX / 1000n }).filter((n) => n % 1000n !== 0n),
        fc.integer({ min: 1, max: 6 }),
        (m, s) => {
          const n = m * 1000n ** BigInt(s)
          if (n > MAX) return
          const head = n - (m % 1000n) * 1000n ** BigInt(s)
          const words = ordinalToWords(n)
          expect(words).toMatch(/^([а-я]+ )*[а-я]*(тысяч|ион|иард)ный$/)
          expect(words).not.toMatch(/ {2}|ё/)
          expect(words.split(' ').slice(0, -1).join(' ')).toBe(head ? numberToWords(head) : '')
        },
      ),
    )
  })

  it('writes the same ending for every n with the same last word', () => {
    fc.assert(
      fc.property(
        fc.bigInt({ min: 1n, max: 999n }),
        fc.bigInt({ min: 1n, max: 10n ** 17n }),
        opts,
        (k, m, o) => {
          const last = (n: bigint) => ordinalToWords(n, o).split(' ').at(-1)
          expect(last(m * 1000n + k)).toBe(last(k))
        },
      ),
    )
  })

  it('reads number and bigint alike', () => {
    fc.assert(
      fc.property(
        fc.maxSafeInteger().filter((n) => n >= 0),
        opts,
        (n, o) => {
          expect(ordinalToWords(n, o)).toBe(ordinalToWords(BigInt(n), o))
        },
      ),
    )
  })

  it('ignores gender in the plural and animacy outside the masculine and plural accusative', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: 0n, max: MAX }), gender, grammaticalCase, (n, g, c) => {
        expect(ordinalToWords(n, { gender: g, plural: true, case: c })).toBe(
          ordinalToWords(n, { plural: true, case: c }),
        )
      }),
    )
    fc.assert(
      fc.property(
        fc.bigInt({ min: 0n, max: MAX }),
        fc.tuple(gender, grammaticalCase).filter(([g, c]) => c !== 'accusative' || g !== 'm'),
        (n, [g, c]) => {
          expect(ordinalToWords(n, { gender: g, case: c, animate: true })).toBe(
            ordinalToWords(n, { gender: g, case: c }),
          )
        },
      ),
    )
  })

  it('has the spec signature', () => {
    expectTypeOf(ordinalToWords).parameter(0).toEqualTypeOf<number | bigint>()
    expectTypeOf(ordinalToWords)
      .parameter(1)
      .toEqualTypeOf<
        { gender?: Gender; plural?: boolean; case?: Case; animate?: boolean } | undefined
      >()
    // @ts-expect-error: no vocative
    expectTypeOf(ordinalToWords).toBeCallableWith(5, { case: 'vocative' })
    expectTypeOf(ordinalToWords).returns.toEqualTypeOf<string>()
  })
})
