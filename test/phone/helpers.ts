import * as fc from 'fast-check'

/** A 10-digit national number with a code from the +7 plan (3, 4, 8, 9 RU; 6, 7 KZ). */
export const nationalNumber: fc.Arbitrary<string> = fc
  .tuple(
    fc.constantFrom(...'346789'),
    fc.string({ unit: fc.constantFrom(...'0123456789'), minLength: 9, maxLength: 9 }),
  )
  .map(([a, b]) => a + b)

/**
 * A partial mask: empty, a lone `+`, a `+7` or `8` prefix followed by the
 * `(XXX) XXX-XX-XX` groups filled from the left, or `+` and digits for a foreign number.
 * It never ends with a separator.
 */
export const PARTIAL_MASK: RegExp =
  /^(?:|\+|(?:\+7|8)(?: \(\d{1,3}(?:\) \d{1,3}(?:-\d{1,2}(?:-\d{1,2})?)?)?)?|\+[0-689]\d*)$/

/** Every string obtained from `s` by deleting one character. */
export const deletions = (s: string): string[] =>
  [...s].map((_, i) => s.slice(0, i) + s.slice(i + 1))
