// The full-name page's view helpers: the six-case table, the gender line and the snippet.
import { describe, expect, it } from 'vitest'
import {
  CASES,
  NAME_EXAMPLE,
  genderChoice,
  genderView,
  nameOf,
  nameRows,
  nameUses,
} from '../../site/src/names-view'
import { pySnippets, tsSnippets } from '../../site/src/render'

describe('nameOf', () => {
  it('trims the parts and leaves out the empty ones', () => {
    expect(nameOf({ last: ' Иванов ', first: '', middle: '  ' })).toEqual({ last: 'Иванов' })
    expect(nameOf({})).toEqual({})
  })
})

describe('genderChoice', () => {
  it('reads the select, auto for anything else', () => {
    expect(genderChoice('m')).toBe('m')
    expect(genderChoice('f')).toBe('f')
    expect(genderChoice('auto')).toBe('auto')
    expect(genderChoice('x')).toBe('auto')
  })
})

describe('nameRows', () => {
  // The README example, through the page.
  it('reproduces the README example', () => {
    const rows = nameRows(NAME_EXAMPLE, 'auto')
    expect(rows.map((row) => row.case)).toEqual(CASES)
    expect(rows[0]).toEqual({ case: 'nominative', text: 'Иванов Иван Иванович' })
    expect(rows[2]).toEqual({ case: 'dative', text: 'Иванову Ивану Ивановичу' })
    expect(rows[5]).toEqual({ case: 'prepositional', text: 'Иванове Иване Ивановиче' })
  })

  it('uses a gender chosen by hand', () => {
    expect(nameRows({ last: 'Шмидт' }, 'auto')[1]!.text).toBe('Шмидт')
    expect(nameRows({ last: 'Шмидт' }, 'm')[1]!.text).toBe('Шмидта')
    expect(nameRows({ last: 'Шмидт', first: 'Анна' }, 'f')[2]!.text).toBe('Шмидт Анне')
  })

  it('leaves out missing parts and gives an empty text for no name', () => {
    expect(nameRows({ first: 'Мария', middle: 'Ивановна' }, 'auto')[4]!.text).toBe(
      'Марией Ивановной',
    )
    expect(nameRows({}, 'auto').every((row) => row.text === '')).toBe(true)
  })
})

describe('genderView', () => {
  it('shows the detected gender, or none', () => {
    expect(genderView(NAME_EXAMPLE, 'auto')).toEqual({ auto: true, gender: 'm' })
    expect(genderView({ last: 'Иванова' }, 'auto')).toEqual({ auto: true, gender: 'f' })
    // The README example: «Женя» tells no gender.
    expect(genderView({ first: 'Женя' }, 'auto')).toEqual({ auto: true, gender: null })
  })

  it('shows a gender chosen by hand as such', () => {
    expect(genderView({ first: 'Женя' }, 'f')).toEqual({ auto: false, gender: 'f' })
  })
})

describe('nameUses', () => {
  it('renders declineName and detectGender, a dict in Python', () => {
    const uses = nameUses(NAME_EXAMPLE, 'auto')
    expect(tsSnippets(uses)).toMatchInlineSnapshot(`
      "import { declineName, detectGender } from 'russkit/names'

      declineName({ last: 'Иванов', first: 'Иван', middle: 'Иванович' }, 'dative')
      detectGender({ last: 'Иванов', first: 'Иван', middle: 'Иванович' })"
    `)
    expect(pySnippets(uses)).toMatchInlineSnapshot(`
      "from russkit.names import decline_name, detect_gender

      decline_name({"last": "Иванов", "first": "Иван", "middle": "Иванович"}, "dative")
      detect_gender({"last": "Иванов", "first": "Иван", "middle": "Иванович"})"
    `)
  })

  it('passes a chosen gender', () => {
    expect(tsSnippets(nameUses({ last: 'Шмидт' }, 'm'))).toContain(
      "declineName({ last: 'Шмидт' }, 'dative', { gender: 'm' })",
    )
    expect(pySnippets(nameUses({ last: 'Шмидт' }, 'm'))).toContain(
      'decline_name({"last": "Шмидт"}, "dative", gender="m")',
    )
  })
})
