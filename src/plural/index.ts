import { type Forms, formIndex } from './rule'

export type { Forms } from './rule'
export { type Units, units } from './units'

/** Options of {@link pluralize}. */
export interface PluralizeOptions {
  /**
   * `true` formats the number with `Intl.NumberFormat('ru-RU')` (thousands separated by a
   * non-breaking space: «1 234 файла»); an options object is passed to `Intl.NumberFormat`.
   * By default the number is printed as is, with a decimal comma. When formatting, the form
   * agrees with the displayed number: `{ minimumFractionDigits: 1 }` gives «1,0 файла».
   */
  format?: boolean | Intl.NumberFormatOptions
  /** Return only the word, without the number. */
  hideNumber?: boolean
}

/**
 * Returns the form of the word that agrees with `n`.
 *
 * @example plural(5, ['файл', 'файла', 'файлов']) // 'файлов'
 */
export function plural(n: number | bigint, forms: Forms): string {
  return forms[formIndex(n)]
}

/**
 * Returns `n` followed by the agreeing form of the word.
 *
 * @example pluralize(1.5, ['файл', 'файла', 'файлов']) // '1,5 файла'
 */
export function pluralize(n: number | bigint, forms: Forms, opts?: PluralizeOptions): string {
  const format = opts?.format
  let num = String(n).replace('.', ',')
  let index = formIndex(n)
  if (format) {
    num = new Intl.NumberFormat('ru-RU', format === true ? undefined : format).format(n)
    // The form agrees with the displayed number: «1,0 файла», «5 тыс. файлов». Only its digits and
    // the decimal comma matter; a fraction takes "few", an integer its last two digits.
    const shown = num.replace(/[^\d,]/g, '')
    index = shown.includes(',') ? 1 : formIndex(+shown.slice(-2))
  }
  return opts?.hideNumber ? forms[index] : `${num} ${forms[index]}`
}

/**
 * Binds `forms` once for a frequently used word.
 *
 * @example const files = createPlural(['файл', 'файла', 'файлов']); files(3) // '3 файла'
 */
export function createPlural(
  forms: Forms,
): (n: number | bigint, opts?: Parameters<typeof pluralize>[2]) => string {
  return (n, opts) => pluralize(n, forms, opts)
}
