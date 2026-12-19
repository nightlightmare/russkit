// Pure view logic of the full-name page, kept apart from the DOM so test/site/names-view.test.ts
// can run it: the six-case table, the gender line and the developer snippet. Nothing here touches
// the URL or storage: a name is personal data.
import { type Case, type FullName, declineName, detectGender } from '../../src/names'
import type { Use } from './render'
import { catalogue } from './snippets'

/** The cases in the table's order. */
export const CASES: readonly Case[] = [
  'nominative',
  'genitive',
  'dative',
  'accusative',
  'instrumental',
  'prepositional',
]

/** The example in the static page. */
export const NAME_EXAMPLE: Required<FullName> = {
  last: 'Иванов',
  first: 'Иван',
  middle: 'Иванович',
}

/** The gender control: detect it, or a choice. */
export type GenderChoice = 'auto' | 'm' | 'f'

/** The name from the three fields: each part trimmed, empty parts left out. */
export function nameOf(fields: Readonly<FullName>): FullName {
  const name: FullName = {}
  for (const key of ['last', 'first', 'middle'] as const) {
    const part = fields[key]?.trim()
    if (part) name[key] = part
  }
  return name
}

/** The gender select's value, `auto` for anything else. */
export const genderChoice = (value: string): GenderChoice =>
  value === 'm' || value === 'f' ? value : 'auto'

const options = (choice: GenderChoice): { gender?: 'm' | 'f' } =>
  choice === 'auto' ? {} : { gender: choice }

/** The table: each case and the full name in it, parts joined by spaces (`''` for no name). */
export function nameRows(name: FullName, choice: GenderChoice): { case: Case; text: string }[] {
  return CASES.map((c) => {
    const r = declineName(name, c, options(choice))
    return { case: c, text: [r.last, r.first, r.middle].filter(Boolean).join(' ') }
  })
}

/**
 * The gender line: `chosen` for a gender chosen by hand, else the one `detectGender` finds
 * (`null` when it finds none, so the page asks to choose it).
 */
export function genderView(
  name: FullName,
  choice: GenderChoice,
): { auto: true; gender: 'm' | 'f' | null } | { auto: false; gender: 'm' | 'f' } {
  return choice === 'auto'
    ? { auto: true, gender: detectGender(name) }
    : { auto: false, gender: choice }
}

/** The calls of the developer block: the dative, as in the README, and the gender. */
export function nameUses(name: FullName, choice: GenderChoice): Use[] {
  const value = { ...name }
  const gender = options(choice)
  return [
    {
      entry: catalogue.declineName,
      call: gender.gender
        ? { args: [value, 'dative'], options: gender }
        : { args: [value, 'dative'] },
    },
    { entry: catalogue.detectGender, call: { args: [value] } },
  ]
}
