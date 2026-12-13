// Loads the shared reference cases from `fixtures/*.json` (format: fixtures/README.md). The same
// files are read by the Python suite in `python/tests/`.
import { expect } from 'vitest'

/** A JSON value with the `$int` (bigint) and `$num` (special number) tags. */
export type Encoded = unknown

/** One call of a public function and its expected outcome. */
export interface Case {
  call: string
  args: Encoded[]
  opts?: Record<string, Encoded>
  /** Deep equality with the result. */
  returns?: Encoded
  /** For an object result: these properties; for a string result: a regular expression. */
  matches?: Encoded
  /** The error the call throws (`RangeError`). */
  throws?: string
}

/** Types a fixture imported with `import … from '../../fixtures/<name>.json'`. */
export const fixture = <T = { cases: Case[] }>(json: unknown): T => json as T

/** Replaces `{ $int: '…' }` with a bigint and `{ $num: '…' }` with a number, recursively. */
export function decode(value: Encoded): unknown {
  if (Array.isArray(value)) return value.map(decode)
  if (value && typeof value === 'object') {
    const v = value as Record<string, Encoded>
    if (typeof v.$int === 'string') return BigInt(v.$int)
    if (typeof v.$num === 'string') return Number(v.$num)
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, decode(x)]))
  }
  return value
}

const show = (v: Encoded): string => {
  const d = decode(v)
  return typeof d === 'bigint'
    ? `${d}n`
    : typeof d === 'number'
      ? String(d)
      : (JSON.stringify(d) ?? String(d))
}

/** A readable test title for a case. */
export function title(c: Case): string {
  const args = [...c.args, ...(c.opts ? [c.opts] : [])].map(show).join(', ')
  return `${c.call}(${args})`
}

/** Runs a case against `fns` (the module's exports) and checks its outcome. */
export function check(fns: Record<string, unknown>, c: Case): void {
  const fn = fns[c.call]
  if (typeof fn !== 'function') throw new Error(`unknown function in fixture: ${c.call}`)
  const args = decode(c.args) as unknown[]
  if (c.opts) args.push(decode(c.opts))
  const run = (): unknown => (fn as (...a: unknown[]) => unknown)(...args)
  if (c.throws) {
    expect(run).toThrow(c.throws === 'RangeError' ? RangeError : Error)
    return
  }
  const result = run()
  if ('returns' in c) expect(result).toEqual(decode(c.returns))
  if ('matches' in c) {
    if (typeof c.matches === 'string') expect(result).toMatch(new RegExp(c.matches))
    else expect(result).toMatchObject(decode(c.matches) as object)
  }
}

/** The cases of a fixture that call `name`. */
export const casesOf = (cases: readonly Case[], name: string): Case[] =>
  cases.filter((c) => c.call === name)
