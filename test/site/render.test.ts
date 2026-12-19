// The snippet renderers: TypeScript and Python calls from a catalogue entry (docs/design/promo.md Q23).
import { describe, expect, it } from 'vitest'
import {
  pyCall,
  pyCode,
  pySnippet,
  pyString,
  tsCall,
  tsCode,
  tsSnippet,
  tsString,
} from '../../site/src/render'
import { catalogue, type Entry } from '../../site/src/snippets'

const NBSP = String.fromCharCode(0xa0)
const LINE_SEPARATOR = String.fromCharCode(0x2028)

describe('string literals', () => {
  it('escapes quotes and backslashes', () => {
    expect(tsString(`it's "x" \\ y`)).toMatchInlineSnapshot(`"'it\\'s "x" \\\\ y'"`)
    expect(pyString(`it's "x" \\ y`)).toMatchInlineSnapshot(`""it's \\"x\\" \\\\ y""`)
  })

  it('keeps Cyrillic as it is', () => {
    expect(tsString('Сто рублей')).toBe("'Сто рублей'")
    expect(pyString('Сто рублей')).toBe('"Сто рублей"')
  })

  it('writes control and invisible characters as escapes', () => {
    const text = `1${NBSP}000\n\t${LINE_SEPARATOR}`
    expect(tsString(text)).toMatchInlineSnapshot(`"'1\\u00a0000\\n\\t\\u2028'"`)
    expect(pyString(text)).toMatchInlineSnapshot(`""1\\u00a0000\\n\\t\\u2028""`)
    expect(pyString(String.fromCharCode(1))).toMatchInlineSnapshot(`""\\u0001""`)
  })

  it('round-trips through JavaScript', () => {
    for (const text of [`a'b"c\\d`, `1${NBSP}234,56`, 'Ёж\n', `${LINE_SEPARATOR}x`])
      // oxlint-disable-next-line no-new-func -- evaluating the literal is the point of the test
      expect(new Function(`return ${tsString(text)}`)()).toBe(text)
  })
})

describe('calls', () => {
  it('renders positional arguments and options', () => {
    const entry = catalogue.amountWithVat
    const call = { args: ['12200'], options: { rate: 22, vat: 'added', zeroMinor: false } }
    expect(tsCall(entry, call)).toMatchInlineSnapshot(
      `"amountWithVat('12200', { rate: 22, vat: 'added', zeroMinor: false })"`,
    )
    expect(pyCall(entry, call)).toMatchInlineSnapshot(
      `"amount_with_vat("12200", rate=22, vat="added", zero_minor=False)"`,
    )
  })

  it('writes null and true in each language', () => {
    const entry = catalogue.amountWithVat
    const call = { args: ['100'], options: { rate: null, capitalize: true } }
    expect(tsCall(entry, call)).toMatchInlineSnapshot(
      `"amountWithVat('100', { rate: null, capitalize: true })"`,
    )
    expect(pyCall(entry, call)).toMatchInlineSnapshot(
      `"amount_with_vat("100", rate=None, capitalize=True)"`,
    )
  })

  it('omits the options object when there are none', () => {
    expect(tsCall(catalogue.amountInWords, { args: ['1 000'] })).toBe("amountInWords('1 000')")
    expect(pyCall(catalogue.amountInWords, { args: ['1 000'], options: {} })).toBe(
      'amount_in_words("1 000")',
    )
  })

  it('renders whole snippets with the import line', () => {
    const call = { args: ['1 000 000,00'], options: { minor: 'words' } }
    expect(tsSnippet(catalogue.amountInWords, call)).toMatchInlineSnapshot(`
      "import { amountInWords } from 'russkit/words'

      amountInWords('1 000 000,00', { minor: 'words' })"
    `)
    expect(pySnippet(catalogue.amountInWords, call)).toMatchInlineSnapshot(`
      "from russkit.words import amount_in_words

      amount_in_words("1 000 000,00", minor="words")"
    `)
  })

  it('writes arrays as Python tuples and objects as dicts', () => {
    const entry = catalogue.pluralize
    const call = { args: [2, ['a', 'b'], ['x'], [], { last: 'Ёж', n: 1 }, {}] }
    expect(tsCall(entry, call)).toMatchInlineSnapshot(
      `"pluralize(2, ['a', 'b'], ['x'], [], { last: 'Ёж', n: 1 }, {})"`,
    )
    expect(pyCall(entry, call)).toMatchInlineSnapshot(
      `"pluralize(2, ("a", "b"), ("x",), (), {"last": "Ёж", "n": 1}, {})"`,
    )
  })

  it('groups the imports of several calls by module', () => {
    const uses = [
      { entry: catalogue.amountInWords, call: { args: ['1'] } },
      { entry: catalogue.plural, call: { args: [1, ['a', 'b', 'c']] } },
      { entry: catalogue.amountWithVat, call: { args: ['2'], options: { rate: 22 } } },
      { entry: catalogue.amountInWords, call: { args: ['3'] } },
    ]
    expect(tsCode(uses)).toMatchInlineSnapshot(`
      "import { amountInWords, amountWithVat } from 'russkit/words'
      import { plural } from 'russkit/plural'

      amountInWords('1')
      plural(1, ['a', 'b', 'c'])
      amountWithVat('2', { rate: 22 })
      amountInWords('3')"
    `)
    expect(pyCode(uses)).toMatchInlineSnapshot(`
      "from russkit.words import amount_in_words, amount_with_vat
      from russkit.plural import plural

      amount_in_words("1")
      plural(1, ("a", "b", "c"))
      amount_with_vat("2", rate=22)
      amount_in_words("3")"
    `)
  })

  it('rejects an option without a Python name', () => {
    const entry: Entry = { ...catalogue.amountInWords, options: {} }
    expect(() => pyCall(entry, { args: ['1'], options: { minor: 'words' } })).toThrow(
      'no Python name for the option minor',
    )
  })
})

describe('several calls', () => {
  it('imports each function once, by module, and writes one call per line', () => {
    const uses = [
      { entry: catalogue.validateSnils, call: { args: ['112 233 445 95'] } },
      { entry: catalogue.formatSnils, call: { args: ['11223344595'] } },
      { entry: catalogue.validateSnils, call: { args: ['1'] } },
      { entry: catalogue.amountInWords, call: { args: ['5'] } },
    ]
    expect(tsCode(uses)).toBe(
      [
        "import { validateSnils, formatSnils } from 'russkit/requisites'",
        "import { amountInWords } from 'russkit/words'",
        '',
        "validateSnils('112 233 445 95')",
        "formatSnils('11223344595')",
        "validateSnils('1')",
        "amountInWords('5')",
      ].join('\n'),
    )
    expect(pyCode(uses)).toBe(
      [
        'from russkit.requisites import validate_snils, format_snils',
        'from russkit.words import amount_in_words',
        '',
        'validate_snils("112 233 445 95")',
        'format_snils("11223344595")',
        'validate_snils("1")',
        'amount_in_words("5")',
      ].join('\n'),
    )
  })

  it('renders a single call as tsSnippet and pySnippet do', () => {
    const call = { args: ['7707083893'] }
    expect(tsCode([{ entry: catalogue.validateInn, call }])).toBe(
      tsSnippet(catalogue.validateInn, call),
    )
    expect(pyCode([{ entry: catalogue.validateInn, call }])).toBe(
      pySnippet(catalogue.validateInn, call),
    )
  })
})
