import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { messages, validatePlate, type ValidationResult } from '../../src/requisites/index'
import platesJson from '../../fixtures/requisites-plates.json' with { type: 'json' }
import readme from '../../README.md?raw'
import { type Case, check, fixture as typed, title } from '../fixtures'

const fixture = typed<{ letters: { cyrillic: string; latin: string }; cases: Case[] }>(platesJson)
const { cyrillic: CYRILLIC, latin: LATIN } = fixture.letters

const digit = fc.constantFrom(...'0123456789')
const digits = (n: number) => fc.string({ unit: digit, minLength: n, maxLength: n })
const plateNumber = digits(3).filter((d) => d !== '000')
const regionCode = fc.oneof(
  digits(2),
  fc.tuple(fc.constantFrom(...'123456789'), digits(2)).map((p) => p.join('')),
)
/** Index of a plate letter; the same index gives its Cyrillic and Latin spelling. */
const letter = fc.nat(CYRILLIC.length - 1)
/** How a letter is typed: Cyrillic or Latin, upper or lower case. */
const spelling = fc.record({ latin: fc.boolean(), lower: fc.boolean() })

const typed1 = (i: number, s: { latin: boolean; lower: boolean }): string => {
  const c = (s.latin ? LATIN : CYRILLIC)[i]!
  return s.lower ? c.toLowerCase() : c
}

const plate = fc.record({
  letters: fc.tuple(letter, letter, letter),
  spellings: fc.tuple(spelling, spelling, spelling),
  number: plateNumber,
  region: regionCode,
})

describe('validatePlate', () => {
  it.each(fixture.cases.map((c) => [title(c), c] as const))('%s', (_, c) => {
    check({ validatePlate }, c)
  })

  it('has the alphabet of the spec, with distinct Latin twins', () => {
    expect(CYRILLIC).toBe('АВЕКМНОРСТУХ')
    expect(LATIN).toBe('ABEKMHOPCTYX')
    expect(new Set(LATIN).size).toBe(12)
  })

  it('accepts any type 1 plate in any spelling and normalizes it to Cyrillic capitals', () => {
    fc.assert(
      fc.property(plate, ({ letters: [a, b, c], spellings: [sa, sb, sc], number, region }) => {
        const input = `${typed1(a, sa)}${number}${typed1(b, sb)}${typed1(c, sc)}${region}`
        expect(validatePlate(input)).toEqual({
          valid: true,
          normalized: `${CYRILLIC[a]}${number}${CYRILLIC[b]}${CYRILLIC[c]}${region}`,
          region,
        })
      }),
    )
  })

  it('ignores spaces and the | separator anywhere', () => {
    fc.assert(
      fc.property(
        plate,
        fc.array(fc.constantFrom(' ', '|', ' ', ' | '), { minLength: 10, maxLength: 10 }),
        ({ letters: [a, b, c], number, region }, seps) => {
          const value = `${CYRILLIC[a]}${number}${CYRILLIC[b]}${CYRILLIC[c]}${region}`
          const input = [...value].map((ch, i) => seps[i] + ch).join('')
          expect(validatePlate(input)).toMatchObject({ valid: true, normalized: value })
        },
      ),
    )
  })

  it('rejects any letter outside the plate alphabet', () => {
    const others = [...'БГДЁЖЗИЙЛПФЦЧШЩЪЫЬЭЮЯDFGIJLNQRSUVWZ']
    fc.assert(
      fc.property(plate, fc.constantFrom(...others), fc.nat(2), (p, other, at) => {
        const ls = p.letters.map((i) => CYRILLIC[i]!)
        ls[at] = other
        const input = `${ls[0]}${p.number}${ls[1]}${ls[2]}${p.region}`
        expect(validatePlate(input)).toEqual({ valid: false, error: 'wrong_format' })
        expect(validatePlate(input.toLowerCase())).toEqual({ valid: false, error: 'wrong_format' })
      }),
    )
  })

  it('rejects regions of 1 and 4 digits and 3-digit regions starting with 0', () => {
    fc.assert(
      fc.property(
        plate,
        fc.oneof(
          digits(1),
          digits(4),
          digits(2).map((d) => `0${d}`),
        ),
        ({ letters: [a, b, c], number }, region) => {
          const input = `${CYRILLIC[a]}${number}${CYRILLIC[b]}${CYRILLIC[c]}${region}`
          expect(validatePlate(input)).toEqual({ valid: false, error: 'wrong_format' })
        },
      ),
    )
  })

  it('has a message for every error code', () => {
    expect(messages.empty).toBeTruthy()
    expect(messages.wrong_format).toBe('Неверный формат')
  })

  it('has the declared type', () => {
    expectTypeOf(validatePlate).returns.toEqualTypeOf<
      ValidationResult<'empty' | 'wrong_format'> & { region?: string }
    >()
  })
})

describe('README', () => {
  // Every `call // result` line of the README section runs as a test (a doctest).
  const block = /### Номера автомобилей\n+```ts\n([^`]+)```/.exec(readme)?.[1] ?? ''
  const examples = [...block.matchAll(/^(validatePlate\(.+?\)) \/\/ (\{.+\})$/gm)].map((m) => [
    m[1]!,
    m[2]!,
  ])

  it('has the examples', () => {
    expect(examples.length).toBeGreaterThanOrEqual(4)
  })

  it.each(examples)('%s', (code, expected) => {
    const run = new Function('validatePlate', `return ${code}`) as (fn: unknown) => unknown
    expect(run(validatePlate)).toEqual(new Function(`return ${expected}`)())
  })
})
