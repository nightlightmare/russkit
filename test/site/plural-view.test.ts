// The plurals page's view helpers: number parsing, hash state, presets and the three calls.
import { describe, expect, it } from 'vitest'
import { units } from '../../src/plural'
import {
  PLURAL_DEFAULTS,
  PRESETS,
  formsOf,
  parseNumber,
  pluralResults,
  pluralState,
  pluralUses,
  presetOf,
} from '../../site/src/plural-view'
import { pySnippets, tsSnippets } from '../../site/src/render'

const NBSP = String.fromCharCode(0xa0)
const FILE = ['файл', 'файла', 'файлов'] as const

describe('parseNumber', () => {
  it('reads integers, negatives and fractions with a comma or a dot', () => {
    expect(parseNumber('12')).toBe(12)
    expect(parseNumber('1,5')).toBe(1.5)
    expect(parseNumber('1.5')).toBe(1.5)
    expect(parseNumber('-2')).toBe(-2)
    expect(parseNumber('−0,25')).toBe(-0.25)
  })

  it('drops spaces of any kind', () => {
    expect(parseNumber(' 1 234 ')).toBe(1234)
    expect(parseNumber(`1${NBSP}234,5`)).toBe(1234.5)
  })

  it('reads -0 as 0', () => {
    expect(Object.is(parseNumber('-0'), 0)).toBe(true)
  })

  it('tells an empty field from a bad number', () => {
    expect(parseNumber('')).toBe('')
    expect(parseNumber('   ')).toBe('')
    for (const bad of ['abc', '1,2,3', '1.', ',5', '--1', '1e3', '1234567890123456', '0.1234567'])
      expect(parseNumber(bad)).toBeNull()
  })
})

describe('pluralState', () => {
  it('fills in the defaults and keeps given values', () => {
    expect(pluralState({})).toEqual(PLURAL_DEFAULTS)
    expect(pluralState({ n: '3', one: 'день' })).toEqual({
      ...PLURAL_DEFAULTS,
      n: '3',
      one: 'день',
    })
  })
})

describe('presets', () => {
  it('lists every unit', () => {
    expect(PRESETS).toEqual(Object.keys(units))
  })

  it('finds the preset of the forms, or none', () => {
    expect(presetOf(units.day)).toBe('day')
    expect(presetOf(formsOf(PLURAL_DEFAULTS))).toBe('')
  })
})

describe('pluralResults', () => {
  // The README examples, through the page's parser.
  it('reproduces the README examples', () => {
    const plain = (text: string, forms: readonly [string, string, string] = FILE): string =>
      pluralResults(parseNumber(text) as number, forms)[0]
    expect(plain('1')).toBe('1 файл')
    expect(plain('12')).toBe('12 файлов')
    expect(plain('1,5')).toBe('1,5 файла')
    expect(plain('3', units.day)).toBe('3 дня')
    expect(pluralResults(1234, FILE)).toEqual(['1234 файла', `1${NBSP}234 файла`, 'файла'])
  })
})

describe('pluralUses', () => {
  it('renders the three calls in TypeScript and Python', () => {
    const uses = pluralUses(1.5, FILE)
    expect(tsSnippets(uses)).toMatchInlineSnapshot(`
      "import { pluralize, plural } from 'russkit/plural'

      pluralize(1.5, ['файл', 'файла', 'файлов'])
      pluralize(1.5, ['файл', 'файла', 'файлов'], { format: true })
      plural(1.5, ['файл', 'файла', 'файлов'])"
    `)
    expect(pySnippets(uses)).toMatchInlineSnapshot(`
      "from russkit.plural import pluralize, plural

      pluralize(1.5, ("файл", "файла", "файлов"))
      pluralize(1.5, ("файл", "файла", "файлов"), format=True)
      plural(1.5, ("файл", "файла", "файлов"))"
    `)
  })
})
