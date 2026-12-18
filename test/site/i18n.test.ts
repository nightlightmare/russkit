// site/i18n.mjs: both languages have the same strings, none empty, and the English error texts
// cover exactly the library's error codes (docs/design/promo.md Q20, Q26).
import { describe, expect, it } from 'vitest'
import { EN_ERRORS, LANGS, PAGES, STRINGS, TOOLS, type StringTree } from '../../site/i18n.mjs'
import { messages } from '../../src/requisites'

/** Every leaf path of a string tree, with the empty or non-string leaves marked. */
function leaves(tree: StringTree, path = ''): string[] {
  if (typeof tree === 'string') return [tree.trim() ? path : `${path} (empty)`]
  if (Array.isArray(tree))
    return tree.flatMap((item, i) => leaves(item as StringTree, `${path}[${i}]`))
  if (tree && typeof tree === 'object')
    return Object.entries(tree).flatMap(([key, value]) =>
      leaves(value as StringTree, `${path}.${key}`),
    )
  return [`${path} (not a string)`]
}

describe('STRINGS', () => {
  it('has both languages', () => {
    expect(new Set(Object.keys(STRINGS))).toEqual(new Set(LANGS))
  })

  it('has the same key tree in every language, with no empty strings', () => {
    const [first, ...rest] = LANGS.map((lang) => leaves(STRINGS[lang]))
    expect(first!.filter((path) => path.includes('('))).toEqual([])
    for (const other of rest) expect(other).toEqual(first)
  })

  it('has a title, description, h1 and lead for every page, and a tab for every tool', () => {
    for (const lang of LANGS) {
      const t = STRINGS[lang] as Record<string, Record<string, Record<string, string>>>
      for (const page of Object.keys(PAGES))
        expect(new Set(Object.keys(t.pages![page]!))).toEqual(
          new Set(['description', 'h1', 'lead', 'title']),
        )
      for (const tool of TOOLS) expect(t.tabs![tool]).toBeTruthy()
    }
  })
})

describe('EN_ERRORS', () => {
  it('has exactly the keys of messages', () => {
    expect(new Set(Object.keys(EN_ERRORS))).toEqual(new Set(Object.keys(messages)))
  })

  it('has no empty texts', () => {
    for (const text of Object.values(EN_ERRORS)) expect(text.trim()).not.toBe('')
  })
})
