// The snippet catalogue: every function exists in src/<module>, the Python names follow ADR 0015,
// and every sample runs in TypeScript (the Python side is checked by
// python/scripts/check_site_snippets.py in CI).
import { describe, expect, it } from 'vitest'
import { catalogue, type Entry } from '../../site/src/snippets'

const modules: Record<Entry['module'], () => Promise<Record<string, unknown>>> = {
  plural: () => import('../../src/plural'),
  words: () => import('../../src/words'),
  requisites: () => import('../../src/requisites'),
  phone: () => import('../../src/phone'),
  regions: () => import('../../src/regions'),
  names: () => import('../../src/names'),
}

const snake = (name: string): string => name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
const VERSION = /^\d+\.\d+\.\d+$/

describe.each(Object.entries(catalogue) as [string, Entry][])('%s', (_id, entry) => {
  it('exists in its module', async () => {
    expect(typeof (await modules[entry.module]())[entry.ts]).toBe('function')
  })

  it('has the snake_case Python names', () => {
    expect(entry.py).toBe(snake(entry.ts))
    for (const [ts, py] of Object.entries(entry.options)) expect(py).toBe(snake(ts))
  })

  it('has release versions and 2–3 samples using known options', () => {
    expect(entry.since.npm).toMatch(VERSION)
    expect(entry.since.pypi).toMatch(VERSION)
    expect(entry.samples.length).toBeGreaterThanOrEqual(2)
    expect(entry.samples.length).toBeLessThanOrEqual(3)
    for (const call of entry.samples)
      for (const option of Object.keys(call.options ?? {}))
        expect(entry.options).toHaveProperty(option)
  })

  it('runs every sample', async () => {
    const fn = (await modules[entry.module]())[entry.ts] as (...args: unknown[]) => unknown
    // Some samples show a `null` result (an unknown gender, a number that does not parse).
    for (const call of entry.samples)
      expect(fn(...call.args, ...(call.options ? [call.options] : []))).not.toBeUndefined()
  })
})
