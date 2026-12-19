// Pure view logic of the plurals page, kept apart from the DOM so test/site/plural-view.test.ts
// can run it: number parsing, hash state, presets and the three library calls.
import { type Forms, type Units, plural, pluralize, units } from '../../src/plural'
import type { Use } from './render'
import { catalogue } from './snippets'

/** The plurals page's controls, as strings (the hash form). */
export type PluralState = {
  n: string
  one: string
  few: string
  many: string
}

export const PLURAL_DEFAULTS: PluralState = {
  n: '1234',
  one: 'файл',
  few: 'файла',
  many: 'файлов',
}

/** The presets of the form inputs: the keys of `units`. */
export const PRESETS: readonly (keyof Units)[] = Object.keys(units) as (keyof Units)[]

/** Reads a hash into a full state; missing values fall back to the defaults. */
export function pluralState(values: Readonly<Record<string, string>>): PluralState {
  const pick = (key: keyof PluralState): string => values[key] ?? PLURAL_DEFAULTS[key]
  return { n: pick('n'), one: pick('one'), few: pick('few'), many: pick('many') }
}

// Digits with an optional sign and one decimal separator; at most 15 integer and 6 fraction
// digits, so the number is exact as a double and prints the same in TypeScript and Python.
const NUMBER = /^-?\d{1,15}(?:\.\d{1,6})?$/

/**
 * The number typed in the field, or `null` when it is not a number. Spaces (any kind, as in
 * «1 234») are dropped, a comma is a decimal separator like a dot (`1,5` → 1.5), and the minus
 * sign `−` counts as `-`. `''` stays `''`: an empty field is not an error yet.
 */
export function parseNumber(text: string): number | null | '' {
  const plain = text
    .replace(/[\s   ]/g, '')
    .replace(/[−–]/g, '-')
    .replace(',', '.')
  if (!plain) return ''
  if (!NUMBER.test(plain)) return null
  const n = Number(plain)
  return Object.is(n, -0) ? 0 : n
}

/** The forms of a state. */
export const formsOf = (state: PluralState): Forms => [state.one, state.few, state.many]

/** The `units` key whose forms are `forms`, or `''` for custom forms. */
export function presetOf(forms: Forms): keyof Units | '' {
  return PRESETS.find((key) => units[key].every((form, i) => form === forms[i])) ?? ''
}

/** The page's three calls, in the order the page shows them. */
export function pluralUses(n: number, forms: Forms): Use[] {
  const args = [n, forms]
  return [
    { entry: catalogue.pluralize, call: { args } },
    { entry: catalogue.pluralize, call: { args, options: { format: true } } },
    { entry: catalogue.plural, call: { args } },
  ]
}

/** The results of the three calls, in the order of {@link pluralUses}. */
export const pluralResults = (n: number, forms: Forms): [string, string, string] => [
  pluralize(n, forms),
  pluralize(n, forms, { format: true }),
  plural(n, forms),
]
