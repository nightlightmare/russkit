// GitHub's heading anchors (ADR 0026, docs/design/promo.md Q31), Unicode-aware so that Cyrillic
// headings keep their letters. Shared by scripts/llms.mjs and the docs site.
//
// The rule matches github-slugger: lower-case, keep letters, digits, `-`, `_` and spaces (drop
// everything else, including backticks and emoji), turn each space into `-`, and suffix repeated
// slugs with `-1`, `-2`, … in document order.

/**
 * The slug of one heading's text, without duplicate handling.
 *
 * @param {string} text
 * @returns {string}
 */
export function slug(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\-_ ]/gu, '')
    .replace(/ /g, '-')
}

/**
 * A stateful slugger for one document: repeated headings get `-1`, `-2`, … like on GitHub.
 *
 * @returns {(text: string) => string}
 */
export function createSlugger() {
  /** @type {Map<string, number>} */
  const seen = new Map()
  return (text) => {
    const base = slug(text)
    let result = base
    while (seen.has(result)) {
      const n = (seen.get(base) ?? 0) + 1
      seen.set(base, n)
      result = `${base}-${n}`
    }
    seen.set(result, 0)
    return result
  }
}
