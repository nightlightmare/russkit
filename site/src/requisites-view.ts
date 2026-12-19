// Pure view logic of the requisites page (docs/design/promo.md Q10, Q12), kept apart from the DOM
// so test/site/requisites-view.test.ts can run it: which validator a field runs, when an error
// may show, the status text and the developer block's calls. Nothing here keeps state: the page
// never writes a requisite to the URL or to storage (ADR 0024, ADR 0025).
import {
  formatSnils,
  type RequisitesError,
  validateAccount,
  validateBik,
  validateCorrAccount,
  validateInn,
  validateKpp,
  validateOgrn,
  validateOgrnip,
  validateSnils,
} from '../../src/requisites/index'
import type { Call, EntryId } from './snippets'

/** The page's fields; the bank group has three. */
export type FieldId = 'inn' | 'kpp' | 'ogrn' | 'snils' | 'bik' | 'account' | 'corr'

/** The page's sections, each with an `id` anchor (`#inn`, `#bank`) and a developer snippet. */
export type GroupId = 'inn' | 'kpp' | 'ogrn' | 'snils' | 'bank'

export const GROUPS: Readonly<Record<GroupId, readonly FieldId[]>> = {
  inn: ['inn'],
  kpp: ['kpp'],
  ogrn: ['ogrn'],
  snils: ['snils'],
  bank: ['bik', 'account', 'corr'],
}

/** Every field, in page order. */
export const FIELDS: readonly FieldId[] = Object.values(GROUPS).flat()

/**
 * The lengths of a complete value: at one of them, or past the longest, an error shows while
 * typing; otherwise only after the field loses focus (Q10). Every length the validator accepts
 * is complete, so a pasted 10-digit INN with a typo is reported at once.
 */
export const FULL_LENGTHS: Readonly<Record<FieldId, readonly number[]>> = {
  inn: [10, 12],
  kpp: [9],
  ogrn: [13, 15],
  snils: [11],
  bik: [9],
  account: [20],
  corr: [20],
}

/** Whether a value of `length` characters (separators removed) is complete for the field. */
export const isComplete = (field: FieldId, length: number): boolean =>
  FULL_LENGTHS[field].includes(length) || length > Math.max(...FULL_LENGTHS[field])

/** The README reference values: the developer block shows them while a field is empty. */
export const EXAMPLES: Readonly<Record<FieldId, string>> = {
  inn: '7707083893',
  kpp: '773601001',
  ogrn: '1027700132195',
  snils: '112-233-445 95',
  bik: '044525225',
  account: '40702810078000000000',
  corr: '30101810400000000225',
}

/** The value without the separators the validators drop (whitespace, hyphens and dashes). */
export const compact = (value: string): string => value.replace(/[\s\-‐-―−－]/g, '')

/** OGRN or OGRNIP: one field, told apart by length (15 digits is an OGRNIP). */
export const ogrnEntry = (value: string): 'validateOgrn' | 'validateOgrnip' =>
  compact(value).length === 15 ? 'validateOgrnip' : 'validateOgrn'

/** What a valid value adds to «Верно»: the INN holder's kind, or OGRN against OGRNIP. */
export type Note = 'legal' | 'individual' | 'ogrn' | 'ogrnip'

/** A field's state: the neutral hint, a valid value, or an error. */
export type FieldView =
  | { state: 'hint' }
  | { state: 'valid'; value: string; note?: Note }
  | { state: 'invalid'; error: RequisitesError }

/** What a field is checked with besides its own value. */
export interface FieldContext {
  /** The field has lost focus since it was last empty. */
  blurred: boolean
  /** The BIK field's value, for the two accounts. */
  bik: string
}

type Result = ReturnType<typeof validateInn> | { valid: false; error: RequisitesError }

function validate(field: FieldId, value: string, { bik }: FieldContext): Result {
  switch (field) {
    case 'inn':
      return validateInn(value)
    case 'kpp':
      return validateKpp(value)
    case 'ogrn':
      return (ogrnEntry(value) === 'validateOgrnip' ? validateOgrnip : validateOgrn)(value)
    case 'snils':
      return validateSnils(value)
    case 'bik':
      return validateBik(value)
    case 'account':
      return validateAccount(value, bik)
    case 'corr':
      return validateCorrAccount(value, bik)
  }
}

/**
 * The field's state (Q10): a valid value shows at once; an error only once the value is complete
 * or the field has lost focus; an empty field always shows the hint.
 */
export function fieldView(field: FieldId, value: string, context: FieldContext): FieldView {
  const length = compact(value).length
  if (!length) return { state: 'hint' }
  const r = validate(field, value, context)
  if (r.valid) {
    const note: Note | undefined =
      field === 'inn' ? r.kind : field === 'ogrn' ? (length === 15 ? 'ogrnip' : 'ogrn') : undefined
    const shown = field === 'snils' ? formatSnils(r.normalized) : r.normalized
    return note ? { state: 'valid', value: shown, note } : { state: 'valid', value: shown }
  }
  return context.blurred || isComplete(field, length)
    ? { state: 'invalid', error: r.error }
    : { state: 'hint' }
}

/** The page's texts for the status line, in its language (site/i18n.mjs). */
export interface StatusTexts {
  hints: Readonly<Record<FieldId, string>>
  valid: string
  notes: Readonly<Record<Note, string>>
  /** `messages` on Russian pages, `EN_ERRORS` on English ones (Q20). */
  errors: Readonly<Record<RequisitesError, string>>
}

/** The status line: «Введите 10 или 12 цифр», «✓ Верно: юридическое лицо», «✗ Неверное…». */
export function statusText(field: FieldId, view: FieldView, t: StatusTexts): string {
  if (view.state === 'hint') return t.hints[field]
  if (view.state === 'invalid') return `✗ ${t.errors[view.error]}`
  return `✓ ${t.valid}${view.note ? `: ${t.notes[view.note]}` : ''}`
}

/** A library call of the developer block. */
export interface PageCall {
  id: EntryId
  call: Call
}

const one = (id: EntryId, ...args: string[]): PageCall => ({ id, call: { args } })

/** The developer block's calls for a group, with the visitor's values or the examples. */
export function groupCalls(
  group: GroupId,
  values: Readonly<Partial<Record<FieldId, string>>>,
): PageCall[] {
  const v = (field: FieldId): string => {
    const value = values[field] ?? ''
    return value.trim() ? value : EXAMPLES[field]
  }
  switch (group) {
    case 'inn':
      return [one('validateInn', v('inn'))]
    case 'kpp':
      return [one('validateKpp', v('kpp'))]
    case 'ogrn':
      return [one(ogrnEntry(v('ogrn')), v('ogrn'))]
    case 'snils':
      return [one('validateSnils', v('snils')), one('formatSnils', v('snils'))]
    case 'bank':
      return [
        one('validateBik', v('bik')),
        one('validateAccount', v('account'), v('bik')),
        one('validateCorrAccount', v('corr'), v('bik')),
      ]
  }
}
