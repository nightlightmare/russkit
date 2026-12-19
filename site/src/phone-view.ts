// Pure view logic of the phone page, kept apart from the DOM so test/site/phone-view.test.ts can
// run it: the parse result as the page shows it, the as-you-type field with its caret, and the
// developer snippet. Nothing here touches the URL or storage: a phone number is personal data.
import {
  type PhoneCountry,
  type PhoneStyle,
  type PhoneType,
  formatAsYouType,
  formatPhone,
  parsePhone,
  phoneRegion,
} from '../../src/phone'
import { regionName } from '../../src/regions'
import type { Use } from './render'
import { catalogue } from './snippets'

/** The parse field's example value in the static page. */
export const PHONE_EXAMPLE = '8 (912) 345-67-89'

/** The as-you-type call the snippet shows while that field is empty (the README example). */
export const TYPED_EXAMPLE = '+7912345'

/** The `formatPhone` styles, in the order the page shows them. */
export const STYLES: readonly PhoneStyle[] = ['e164', 'national', 'international', 'mask']

/** What the page shows for a recognized number. */
export interface PhoneView {
  e164: string
  type: PhoneType
  country: PhoneCountry
  /** `formatPhone` in each style. */
  formats: Record<PhoneStyle, string>
  /**
   * For a landline: its subject code and name, or `null` when `phoneRegion` finds none. Not set
   * for other numbers, which have no region row.
   */
  region?: { code: string; name: string } | null
}

/**
 * The parse field's result: `''` for an empty field, `null` for a number `parsePhone` rejects
 * («Номер не распознан»), else the parsed number, its styles and, for a landline, its region.
 */
export function phoneView(input: string): PhoneView | null | '' {
  if (!input.trim()) return ''
  const parsed = parsePhone(input)
  if (!parsed) return null
  const formats = Object.fromEntries(
    STYLES.map((style) => [style, formatPhone(input, style)!]),
  ) as Record<PhoneStyle, string>
  const view: PhoneView = { e164: parsed.e164, type: parsed.type, country: parsed.country, formats }
  if (parsed.type === 'landline') {
    const code = phoneRegion(input)
    view.region = code ? { code, name: regionName(code) ?? '' } : null
  }
  return view
}

/** The calls of the developer block: the parse field's value and the as-you-type field's. */
export function phoneUses(input: string, typed: string): Use[] {
  return [
    { entry: catalogue.parsePhone, call: { args: [input] } },
    { entry: catalogue.formatPhone, call: { args: [input, 'national'] } },
    { entry: catalogue.phoneRegion, call: { args: [input] } },
    { entry: catalogue.formatAsYouType, call: { args: [typed || TYPED_EXAMPLE] } },
  ]
}

const DIGIT = /[\d０-９]/
const digits = (text: string): string => text.replace(/[^\d０-９]/g, '')

/** How the last edit of the as-you-type field deleted text, from `InputEvent.inputType`. */
export type Deletion = 'backward' | 'forward' | undefined

/** `InputEvent.inputType` as a {@link Deletion}. */
export const deletionOf = (inputType: string): Deletion =>
  inputType.startsWith('deleteContentBackward') || inputType === 'deleteWordBackward'
    ? 'backward'
    : inputType.startsWith('deleteContentForward') || inputType === 'deleteWordForward'
      ? 'forward'
      : undefined

/**
 * The as-you-type field after an edit: `raw` is the field's value with the caret at `caret`,
 * `previous` its formatted value before the edit. Returns the new value, where its caret goes,
 * and whether the number is complete.
 *
 * - The caret stays after the same digit of the national number, wherever the mask moved it.
 * - Deleting only a separator (Backspace right after «) ») deletes the digit before it instead,
 *   as the visitor expects; Delete before a separator deletes the digit after it.
 */
export function typePhone(
  raw: string,
  caret: number,
  previous: string,
  deletion: Deletion,
): { value: string; caret: number; complete: boolean } {
  let text = raw
  let at = caret
  if (deletion && raw !== previous && digits(raw) === digits(previous)) {
    if (deletion === 'backward') {
      let i = at - 1
      while (i >= 0 && !DIGIT.test(text[i]!)) i--
      if (i >= 0) {
        text = text.slice(0, i) + text.slice(i + 1)
        at = i
      }
    } else {
      let i = at
      while (i < text.length && !DIGIT.test(text[i]!)) i++
      if (i < text.length) text = text.slice(0, i) + text.slice(i + 1)
    }
  }
  const { value, complete } = formatAsYouType(text)
  // Formatting the text before the caret gives a prefix of the whole value that ends after the
  // same digit (separators are written only before a digit).
  const before = at ? formatAsYouType(text.slice(0, at)).value : ''
  return { value, caret: value.startsWith(before) ? before.length : value.length, complete }
}
