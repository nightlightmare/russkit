import { fail, normalize } from './checksum'
import { PLATE_LETTERS, toPlateLetters } from './plate-letters'
import type { ValidationResult } from './types'

const L = `[${PLATE_LETTERS}]`
// Letter, 3 digits other than 000, 2 letters; region: 2 digits, or 3 digits starting with 1–9.
const PLATE = /* @__PURE__ */ new RegExp(`^${L}(?!000)\\d{3}${L}{2}(\\d\\d|[1-9]\\d\\d)$`)

/**
 * Validates a type 1 licence plate of GOST R 50577 (private cars): `А123ВС77`, `А123ВС777`.
 * Latin twins of the plate letters are mapped to Cyrillic, lower case is upper-cased, and
 * spaces, dashes and the `|` separator are removed. A valid result carries the plate `region`
 * code as written (`'77'`, `'777'`), not a subject code.
 */
export function validatePlate(
  v: string,
): ValidationResult<'empty' | 'wrong_format'> & { region?: string } {
  const d = toPlateLetters(normalize(v).replace(/\|/g, ''))
  const m = PLATE.exec(d)
  return !d
    ? fail('empty')
    : m
      ? { valid: true, normalized: d, region: m[1]! }
      : fail('wrong_format')
}
