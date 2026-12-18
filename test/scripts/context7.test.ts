// The Context7 ownership claim (ADR 0026, docs/design/promo.md Q49–Q50): exactly the two fields the
// claim modal generates. The real `public_key` comes from the maintainer's claim modal.
import { describe, expect, it } from 'vitest'
import claim from '../../context7.json' with { type: 'json' }

describe('context7.json', () => {
  it('holds only url and public_key', () => {
    expect(new Set(Object.keys(claim))).toEqual(new Set(['url', 'public_key']))
  })

  it('points at the library page exactly (case-sensitive, no trailing slash)', () => {
    expect(claim.url).toBe('https://context7.com/nightlightmare/russkit')
  })

  it('has a public key', () => {
    expect(claim.public_key).toMatch(/^pk_\w+$/)
  })
})
