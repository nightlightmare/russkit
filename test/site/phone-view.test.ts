// The phone page's view helpers: the parse result, the snippet calls and the as-you-type caret.
import { describe, expect, it } from 'vitest'
import {
  PHONE_EXAMPLE,
  deletionOf,
  phoneUses,
  phoneView,
  typePhone,
} from '../../site/src/phone-view'
import { pySnippets, tsSnippets } from '../../site/src/render'

describe('phoneView', () => {
  // The README examples, through the page.
  it('reproduces the README examples', () => {
    expect(phoneView(PHONE_EXAMPLE)).toEqual({
      e164: '+79123456789',
      type: 'mobile',
      country: 'RU',
      formats: {
        e164: '+79123456789',
        national: '8 (912) 345-67-89',
        international: '+7 912 345-67-89',
        mask: '+7 (912) 345-67-89',
      },
    })
    expect(phoneView('+7 (495) 123-45-67')).toMatchObject({
      type: 'landline',
      region: { code: '77', name: 'г. Москва' },
    })
  })

  it('shows no region row for a mobile number and an unknown region for a shared code', () => {
    expect(phoneView('+7 912 345 67 89')).not.toHaveProperty('region')
    expect(phoneView('8 800 555-35-35')).toMatchObject({ type: 'landline', region: null })
  })

  it('tells Kazakhstan apart', () => {
    expect(phoneView('+7 701 123 45 67')).toMatchObject({ country: 'KZ', type: 'mobile' })
  })

  it('tells an empty field from a number it does not recognize', () => {
    expect(phoneView('  ')).toBe('')
    expect(phoneView('8 912 345')).toBeNull()
    expect(phoneView('+380 44 123 45 67')).toBeNull()
  })
})

describe('phoneUses', () => {
  it('renders the four calls, with the README as-you-type example for an empty field', () => {
    const uses = phoneUses('8 (495) 123-45-67', '')
    expect(tsSnippets(uses)).toMatchInlineSnapshot(`
      "import { parsePhone, formatPhone, phoneRegion, formatAsYouType } from 'russkit/phone'

      parsePhone('8 (495) 123-45-67')
      formatPhone('8 (495) 123-45-67', 'national')
      phoneRegion('8 (495) 123-45-67')
      formatAsYouType('+7912345')"
    `)
    expect(pySnippets(uses)).toMatchInlineSnapshot(`
      "from russkit.phone import parse_phone, format_phone, phone_region, format_as_you_type

      parse_phone("8 (495) 123-45-67")
      format_phone("8 (495) 123-45-67", "national")
      phone_region("8 (495) 123-45-67")
      format_as_you_type("+7912345")"
    `)
    expect(phoneUses('', '8912')[3]!.call.args).toEqual(['8912'])
  })
})

describe('deletionOf', () => {
  it('reads the input type of a deletion', () => {
    expect(deletionOf('deleteContentBackward')).toBe('backward')
    expect(deletionOf('deleteWordBackward')).toBe('backward')
    expect(deletionOf('deleteContentForward')).toBe('forward')
    expect(deletionOf('deleteWordForward')).toBe('forward')
    expect(deletionOf('insertText')).toBeUndefined()
    expect(deletionOf('')).toBeUndefined()
  })
})

/** The field after typing or pasting: `|` marks the caret, before and after formatting. */
function edit(field: string): string {
  const caret = field.indexOf('|')
  const raw = field.replace('|', '')
  const r = typePhone(raw, caret, '', undefined)
  return `${r.value.slice(0, r.caret)}|${r.value.slice(r.caret)}`
}

/** One deletion step from a formatted value with a caret: Backspace or Delete. */
function press(field: string, key: 'Backspace' | 'Delete'): string {
  const caret = field.indexOf('|')
  const value = field.replace('|', '')
  const raw =
    key === 'Backspace'
      ? value.slice(0, caret - 1) + value.slice(caret)
      : value.slice(0, caret) + value.slice(caret + 1)
  const at = key === 'Backspace' ? caret - 1 : caret
  const r = typePhone(raw, at, value, key === 'Backspace' ? 'backward' : 'forward')
  return `${r.value.slice(0, r.caret)}|${r.value.slice(r.caret)}`
}

describe('typePhone', () => {
  it('formats as the visitor types and keeps the caret at the end', () => {
    expect(edit('9|')).toBe('+7 (9|')
    expect(edit('8|')).toBe('8|')
    expect(edit('89|')).toBe('8 (9|')
    expect(edit('+7 (912) 3456|')).toBe('+7 (912) 345-6|')
    expect(edit('+7912345|')).toBe('+7 (912) 345|')
  })

  it('formats a pasted number', () => {
    expect(edit('8 912 345 67 89|')).toBe('8 (912) 345-67-89|')
    expect(edit('|')).toBe('|')
  })

  it('keeps the caret after the same digit when typing in the middle', () => {
    expect(edit('+7 (9124|) 345')).toBe('+7 (912) 4|34-5')
    expect(edit('+7 (91|2) 345')).toBe('+7 (91|2) 345')
    expect(edit('+7|')).toBe('+7|')
  })

  it('deletes digits with Backspace, wherever the caret is', () => {
    expect(press('+7 (912) 345|', 'Backspace')).toBe('+7 (912) 34|')
    expect(press('+7 (912) 3|45', 'Backspace')).toBe('+7 (912|) 45')
    expect(press('+7 (9|', 'Backspace')).toBe('+7|')
  })

  it('deletes the digit before a separator that Backspace removed', () => {
    expect(press('+7 (912) |345', 'Backspace')).toBe('+7 (91|3) 45')
    expect(press('+7 (912)| 345', 'Backspace')).toBe('+7 (91|3) 45')
    expect(press('8 (912) 345-|67', 'Backspace')).toBe('8 (912) 34|6-7')
  })

  it('deletes the digit after a separator that Delete removed', () => {
    expect(press('+7 (912|) 345', 'Delete')).toBe('+7 (912|) 45')
    expect(press('+7 (912) 34|5', 'Delete')).toBe('+7 (912) 34|')
  })

  it('leaves a lone separator deletion alone when there is no digit to delete', () => {
    const r = typePhone('+7 912', 0, '+7 (912', 'backward')
    expect(r.value).toBe('+7 (912')
  })

  it('reports a complete number', () => {
    expect(typePhone('89123456789', 11, '', undefined).complete).toBe(true)
    expect(typePhone('8912345678', 10, '', undefined).complete).toBe(false)
  })

  it('puts the caret at the end when the value before it formats differently', () => {
    // The extra eight is dropped only once the number is longer than ten digits.
    const r = typePhone('+7 8 912 345 67 89', 4, '', undefined)
    expect(r.value).toBe('+7 (912) 345-67-89')
    expect(r.caret).toBe(r.value.length)
  })
})
