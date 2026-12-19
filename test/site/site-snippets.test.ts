// scripts/site-snippets.mjs: TypeScript results serialized as the Python dataclasses read.
import { describe, expect, it } from 'vitest'
import { serialize } from '../../scripts/site-snippets.mjs'

describe('serialize', () => {
  it('writes object keys in snake_case, recursively', () => {
    expect(serialize({ taxOffice: '7707', nested: [{ isForeign: false }] })).toEqual({
      tax_office: '7707',
      nested: [{ is_foreign: false }],
    })
  })

  it('leaves out undefined fields and writes bigint as a string', () => {
    expect(serialize({ a: undefined, b: 5n, c: null })).toEqual({ b: '5', c: null })
    expect(serialize([undefined])).toEqual([null])
    expect(serialize('text')).toBe('text')
  })
})
