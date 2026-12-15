import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  formatPassport,
  messages,
  validateDriverLicense,
  validatePassport,
  validatePts,
  validateSts,
  type ValidationResult,
} from '../../src/requisites/index'
import documentsJson from '../../fixtures/requisites-documents.json' with { type: 'json' }
import readme from '../../README.md?raw'
import { type Case, check, fixture as typed, title } from '../fixtures'

const fixture = typed<{ letters: { cyrillic: string; latin: string }; cases: Case[] }>(
  documentsJson,
)
const { cyrillic: CYRILLIC, latin: LATIN } = fixture.letters

const fns = {
  validatePassport,
  formatPassport,
  validateDriverLicense,
  validateSts,
  validatePts,
}

const digits = (min: number, max = min) =>
  fc.string({ unit: fc.constantFrom(...'0123456789'), minLength: min, maxLength: max })
/** Index of a plate letter; the same index gives its Cyrillic and Latin spelling. */
const letter = fc.nat(CYRILLIC.length - 1)
/** How a letter is typed: Cyrillic or Latin, upper or lower case. */
const spelling = fc.record({ latin: fc.boolean(), lower: fc.boolean() })
const typedLetter = (i: number, s: { latin: boolean; lower: boolean }): string => {
  const c = (s.latin ? LATIN : CYRILLIC)[i]!
  return s.lower ? c.toLowerCase() : c
}
/** A letter series as typed (`input`) and as normalized (`value`). */
const letterSeries = fc.tuple(letter, letter, spelling, spelling).map(([a, b, sa, sb]) => ({
  input: typedLetter(a, sa) + typedLetter(b, sb),
  value: CYRILLIC[a]! + CYRILLIC[b]!,
}))
const OTHERS = [...'БГДЁЖЗИЙЛПФЦЧШЩЪЫЬЭЮЯDFGIJLNQRSUVWZ']
const other = fc.constantFrom(...OTHERS, ...OTHERS.map((c) => c.toLowerCase()))

const ok = (normalized: string) => ({ valid: true, normalized })
const wrongFormat = { valid: false, error: 'wrong_format' }

describe('shared fixtures', () => {
  it.each(fixture.cases.map((c) => [title(c), c] as const))('%s', (_, c) => {
    check(fns, c)
  })

  it('has the plate alphabet and its Latin twins', () => {
    expect(CYRILLIC).toBe('АВЕКМНОРСТУХ')
    expect(LATIN).toBe('ABEKMHOPCTYX')
  })

  it('covers every function with valid and invalid values', () => {
    const counts = Object.keys(fns).map((name) => {
      const cases = fixture.cases.filter((c) => c.call === name)
      return [name, cases.length >= 8] as const
    })
    expect(counts).toEqual(Object.keys(fns).map((name) => [name, true]))
  })
})

describe('validatePassport', () => {
  it('accepts any 10 digits, with spaces or dashes', () => {
    fc.assert(
      fc.property(digits(10), fc.constantFrom('', ' ', '-'), (d, sep) => {
        const input = `${d.slice(0, 2)}${sep}${d.slice(2, 4)}${sep}${d.slice(4)}`
        expect(validatePassport(input)).toEqual(ok(d))
      }),
    )
  })

  it('rejects other lengths', () => {
    fc.assert(
      fc.property(
        digits(1, 20).filter((d) => d.length !== 10),
        (d) => {
          expect(validatePassport(d)).toEqual({ valid: false, error: 'wrong_length' })
        },
      ),
    )
  })

  it('has the declared type', () => {
    expectTypeOf(validatePassport).returns.toEqualTypeOf<
      ValidationResult<'empty' | 'not_digits' | 'wrong_length'>
    >()
  })
})

describe('formatPassport', () => {
  it('prints series and number for any 10 digits, and round-trips through validatePassport', () => {
    fc.assert(
      fc.property(digits(10), (d) => {
        const f = formatPassport(d)
        expect(f).toBe(`${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4)}`)
        expect(formatPassport(f)).toBe(f)
        expect(validatePassport(f)).toEqual(ok(d))
      }),
    )
  })

  it('returns partial or invalid input unchanged', () => {
    fc.assert(
      fc.property(
        fc.string().filter((s) => !validatePassport(s).valid),
        (s) => {
          expect(formatPassport(s)).toBe(s)
        },
      ),
    )
  })
})

describe.each([
  ['validateDriverLicense', validateDriverLicense],
  ['validateSts', validateSts],
] as const)('%s', (_, validate) => {
  it('accepts a digit series in any separators', () => {
    fc.assert(
      fc.property(digits(4), digits(6), fc.constantFrom('', ' ', '-'), (s, n, sep) => {
        const input = `${s.slice(0, 2)}${sep}${s.slice(2)}${sep}${n}`
        expect(validate(input)).toEqual(ok(s + n))
      }),
    )
  })

  it('accepts a letter series in any spelling and normalizes it to Cyrillic capitals', () => {
    fc.assert(
      fc.property(digits(2), letterSeries, digits(6), (r, l, n) => {
        expect(validate(`${r} ${l.input} ${n}`)).toEqual(ok(r + l.value + n))
      }),
    )
  })

  it('rejects letters outside the plate alphabet', () => {
    fc.assert(
      fc.property(digits(2), letterSeries, other, fc.nat(1), digits(6), (r, l, o, at, n) => {
        const series = at ? l.value[0] + o : o + l.value[1]
        expect(validate(r + series + n)).toEqual(wrongFormat)
      }),
    )
  })

  it('rejects a series of one digit and one letter', () => {
    fc.assert(
      fc.property(digits(3), letter, fc.boolean(), digits(6), (d, i, first, n) => {
        const series = first ? CYRILLIC[i] + d[2]! : d[2]! + CYRILLIC[i]
        expect(validate(d.slice(0, 2) + series + n)).toEqual(wrongFormat)
      }),
    )
  })

  it('rejects a number of other than 6 digits', () => {
    fc.assert(
      fc.property(
        digits(2),
        letterSeries,
        digits(0, 12).filter((n) => n.length !== 6),
        (r, l, n) => {
          expect(validate(r + l.value + n)).toEqual(wrongFormat)
        },
      ),
    )
  })

  it('is one function for both documents (ADR 0019)', () => {
    expect(validateSts).toBe(validateDriverLicense)
  })

  it('has the declared type', () => {
    expectTypeOf(validate).returns.toEqualTypeOf<ValidationResult<'empty' | 'wrong_format'>>()
  })
})

describe('validatePts', () => {
  it('accepts a paper PTS in any spelling', () => {
    fc.assert(
      fc.property(digits(2), letterSeries, digits(6), (r, l, n) => {
        expect(validatePts(`${r} ${l.input} ${n}`)).toEqual({
          ...ok(r + l.value + n),
          kind: 'paper',
        })
      }),
    )
  })

  it('accepts any 15 digits as an electronic PTS', () => {
    fc.assert(
      fc.property(digits(15), (d) => {
        expect(validatePts(`${d.slice(0, 5)} ${d.slice(5)}`)).toEqual({
          ...ok(d),
          kind: 'electronic',
        })
      }),
    )
  })

  it('rejects a digit series (not used on paper PTS) and other digit lengths', () => {
    fc.assert(
      fc.property(
        digits(1, 20).filter((d) => d.length !== 15),
        (d) => {
          expect(validatePts(d)).toEqual(wrongFormat)
        },
      ),
    )
  })

  it('rejects letters outside the plate alphabet', () => {
    fc.assert(
      fc.property(digits(2), letterSeries, other, digits(6), (r, l, o, n) => {
        expect(validatePts(r + l.value[0] + o + n)).toEqual(wrongFormat)
      }),
    )
  })

  it('has the declared type', () => {
    expectTypeOf(validatePts).returns.toEqualTypeOf<
      ValidationResult<'empty' | 'wrong_format'> & { kind?: 'paper' | 'electronic' }
    >()
  })
})

describe('messages', () => {
  it('has a text for every error code of the document validators', () => {
    for (const code of ['empty', 'not_digits', 'wrong_length', 'wrong_format'] as const) {
      expect(messages[code]).toBeTruthy()
    }
  })
})

describe('README', () => {
  // Every `call // result` line of the README section runs as a test (a doctest).
  const block = /### Паспорт, водительское удостоверение, СТС и ПТС\n+```ts\n([^`]+)```/.exec(
    readme,
  )?.[1]
  const examples = [...(block ?? '').matchAll(/^(\w+\(.+?\)) \/\/ (.+)$/gm)].map((m) => [
    m[1]!,
    m[2]!,
  ])

  it('has the examples', () => {
    expect(examples.length).toBeGreaterThanOrEqual(8)
  })

  it.each(examples)('%s', (code, expected) => {
    const names = Object.keys(fns)
    const run = new Function(...names, `return ${code}`) as (...f: unknown[]) => unknown
    expect(run(...Object.values(fns))).toEqual(new Function(`return ${expected}`)())
  })
})
