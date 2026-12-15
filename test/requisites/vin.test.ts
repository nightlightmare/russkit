import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { messages, validateVin, type ValidationResult } from '../../src/requisites/index'
import vinJson from '../../fixtures/requisites-vin.json' with { type: 'json' }
import readme from '../../README.md?raw'
import { type Case, check, fixture as typed, title } from '../fixtures'

const fixture = typed<{
  check: { transliteration: string; weights: number[]; alphabet: string }
  collisions: { groups: string[]; cases: [string, string][] }
  cases: Case[]
}>(vinJson)
const { transliteration: TABLE, weights: WEIGHTS, alphabet: ALPHABET } = fixture.check

// Independent reference implementation of the check digit, built from the fixture tables.
const value = (c: string): number => TABLE.indexOf(c) % 10
const checkDigit = (vin: string): string =>
  '0123456789X'[[...vin].reduce((s, c, i) => s + value(c) * WEIGHTS[i]!, 0) % 11]!

const char = fc.constantFrom(...ALPHABET)
const chars = (n: number) => fc.string({ unit: char, minLength: n, maxLength: n })
/** Any VIN shape: 17 characters of the alphabet, check digit not enforced. */
const anyVin = chars(17)
/** A North American VIN: WMI starting 1–5, with the check digit at position 9. */
const northAmerican = fc.tuple(fc.constantFrom(...'12345'), chars(7), chars(8)).map(([a, b, c]) => {
  const draft = `${a}${b}0${c}`
  return `${a}${b}${checkDigit(draft)}${c}`
})

const CYRILLIC = 'АВЕКМНОРСТУХ'
const LATIN = 'ABEKMHOPCTYX'

describe('validateVin', () => {
  it.each(fixture.cases.map((c) => [title(c), c] as const))('%s', (_, c) => {
    check({ validateVin }, c)
  })

  it('has transliteration tables matching ISO 3779', () => {
    expect([...ALPHABET].map(value).join('')).toBe('012345678912345678123457923456789')
    expect(WEIGHTS).toEqual([8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2])
    // The groups partition the alphabet.
    const grouped = fixture.collisions.groups.join('')
    expect(grouped.length).toBe(ALPHABET.length)
    expect(new Set(grouped)).toEqual(new Set(ALPHABET))
    for (const g of fixture.collisions.groups) expect(new Set([...g].map(value)).size).toBe(1)
  })

  it('keeps the documented collisions valid', () => {
    for (const [from, to] of fixture.collisions.cases) {
      expect(validateVin(from, { checkDigit: true }).valid).toBe(true)
      expect(validateVin(to, { checkDigit: true }).valid).toBe(true)
    }
  })

  it('accepts every generated North American VIN with checkDigit', () => {
    fc.assert(
      fc.property(northAmerican, (vin) => {
        expect(validateVin(vin, { checkDigit: true })).toEqual({ valid: true, normalized: vin })
      }),
    )
  })

  it('accepts any 17 characters of the alphabet without checkDigit', () => {
    fc.assert(
      fc.property(anyVin, fc.boolean(), (vin, lower) => {
        const input = lower ? vin.toLowerCase() : vin
        expect(validateVin(input)).toEqual({ valid: true, normalized: vin })
        expect(validateVin(input, { checkDigit: false })).toEqual({ valid: true, normalized: vin })
      }),
    )
  })

  it('checks the digit only when asked', () => {
    fc.assert(
      fc.property(anyVin, (vin) => {
        const ok = vin[8] === checkDigit(vin)
        expect(validateVin(vin, { checkDigit: true })).toEqual(
          ok ? { valid: true, normalized: vin } : { valid: false, error: 'checksum' },
        )
      }),
    )
  })

  it('detects every single-character change except the documented collisions', () => {
    fc.assert(
      fc.property(northAmerican, fc.nat(16), char, (vin, at, c) => {
        fc.pre(c !== vin[at])
        const changed = vin.slice(0, at) + c + vin.slice(at + 1)
        const collision = at !== 8 && value(c) === value(vin[at]!)
        const group = fixture.collisions.groups.find((g) => g.includes(c))!
        expect(collision).toBe(at !== 8 && group.includes(vin[at]!))
        expect(validateVin(changed, { checkDigit: true })).toEqual(
          collision ? { valid: true, normalized: changed } : { valid: false, error: 'checksum' },
        )
      }),
    )
  })

  it('maps Cyrillic look-alikes to Latin, in any case', () => {
    fc.assert(
      fc.property(anyVin, fc.array(fc.boolean(), { minLength: 17, maxLength: 17 }), (vin, s) => {
        const input = [...vin]
          .map((ch, i) => {
            const k = LATIN.indexOf(ch)
            const c = k >= 0 && s[i] ? CYRILLIC[k]! : ch
            return i % 2 ? c.toLowerCase() : c
          })
          .join('')
        expect(validateVin(input)).toEqual({ valid: true, normalized: vin })
      }),
    )
  })

  it('ignores whitespace and dashes anywhere', () => {
    fc.assert(
      fc.property(
        anyVin,
        fc.array(fc.constantFrom('', ' ', '-', ' ', ' - ', '\t'), {
          minLength: 18,
          maxLength: 18,
        }),
        (vin, seps) => {
          const input = [...vin].map((ch, i) => seps[i] + ch).join('') + seps[17]
          expect(validateVin(input)).toEqual({ valid: true, normalized: vin })
        },
      ),
    )
  })

  it('rejects I, O, Q, Cyrillic О and other characters as wrong_format', () => {
    fc.assert(
      fc.property(
        anyVin,
        fc.nat(16),
        fc.constantFrom(...'IOQioqОо_.*ДЖЯ'),
        fc.boolean(),
        (vin, at, c, cd) => {
          const input = vin.slice(0, at) + c + vin.slice(at + 1)
          expect(validateVin(input, { checkDigit: cd })).toEqual({
            valid: false,
            error: 'wrong_format',
          })
        },
      ),
    )
  })

  it('rejects other lengths as wrong_format', () => {
    fc.assert(
      fc.property(
        fc.string({ unit: char, minLength: 1, maxLength: 30 }).filter((s) => s.length !== 17),
        fc.boolean(),
        (vin, cd) => {
          expect(validateVin(vin, { checkDigit: cd })).toEqual({
            valid: false,
            error: 'wrong_format',
          })
        },
      ),
    )
  })

  it('has a message for every error code', () => {
    expect(messages.empty).toBeTruthy()
    expect(messages.wrong_format).toBe('Неверный формат')
    expect(messages.checksum).toBe('Неверное контрольное число')
  })

  it('has the declared type', () => {
    expectTypeOf(validateVin).parameter(1).toEqualTypeOf<{ checkDigit?: boolean } | undefined>()
    expectTypeOf(validateVin).returns.toEqualTypeOf<
      ValidationResult<'empty' | 'wrong_format' | 'checksum'>
    >()
  })
})

describe('README', () => {
  // Every `call // result` line of the README section runs as a test (a doctest).
  const block = /### VIN\n+```ts\n([^`]+)```/.exec(readme)?.[1] ?? ''
  const examples = [...block.matchAll(/^(validateVin\(.+?\)) \/\/ (\{.+\})$/gm)].map((m) => [
    m[1]!,
    m[2]!,
  ])

  it('has the examples', () => {
    expect(examples.length).toBeGreaterThanOrEqual(4)
  })

  it.each(examples)('%s', (code, expected) => {
    const run = new Function('validateVin', `return ${code}`) as (fn: unknown) => unknown
    expect(run(validateVin)).toEqual(new Function(`return ${expected}`)())
  })
})
