/**
 * The plate alphabet: the 12 Cyrillic letters that have Latin look-alikes (GOST R 50577). Also
 * used by document series (driver's licence, STS, PTS).
 */
export const PLATE_LETTERS = 'АВЕКМНОРСТУХ'

/** Upper-cases `v` and maps the Latin twins A B E K M H O P C T Y X to the Cyrillic letters. */
export const toPlateLetters = (v: string): string =>
  v.toUpperCase().replace(/[ABEKMHOPCTYX]/g, (c) => PLATE_LETTERS['ABEKMHOPCTYX'.indexOf(c)]!)

/**
 * Compiles a whole-string pattern in which `L` stands for one plate letter. Call it with a
 * string literal and `@__PURE__`: unlike `new RegExp(`…${x}…`)`, such a call has no arguments
 * with possible side effects, so bundlers drop it from imports that do not use the pattern.
 */
export const plateRegExp = (src: string): RegExp =>
  new RegExp(`^${src.replace(/L/g, `[${PLATE_LETTERS}]`)}$`)
