// Turns a catalogue entry and a call into TypeScript and Python code. Python options are keyword
// arguments with the snake_case names of the catalogue (ADR 0015).
import type { Call, Entry, Value } from './snippets'

// Characters that are invisible or break a line on screen: written as \uXXXX in both languages,
// so a pasted no-break space stays visible in the snippet.
const INVISIBLE =
  // oxlint-disable-next-line no-control-regex -- control characters are what it finds
  /[\u0000-\u001f\u007f-\u009f\u00a0\u00ad\u2000-\u200f\u2028-\u202f\u205f\u3000\ufeff]/g
const hex = (c: string): string => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`
const SHORT: Record<string, string> = { '\n': '\\n', '\r': '\\r', '\t': '\\t' }

/** A single-quoted TypeScript string literal (the escapes of `JSON.stringify`). */
export function tsString(text: string): string {
  const body = JSON.stringify(text).slice(1, -1).replace(/\\"/g, '"').replace(/'/g, "\\'")
  return `'${body.replace(INVISIBLE, (c) => SHORT[c] ?? hex(c))}'`
}

/** A double-quoted Python string literal. */
export function pyString(text: string): string {
  const body = text.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  return `"${body.replace(INVISIBLE, (c) => SHORT[c] ?? hex(c))}"`
}

/** A TypeScript value: arrays as `['a', 'b']`, objects as `{ key: 'a' }`. */
function tsValue(value: Value): string {
  if (typeof value === 'string') return tsString(value)
  if (Array.isArray(value)) return `[${value.map(tsValue).join(', ')}]`
  if (value && typeof value === 'object') {
    const fields = Object.entries(value).map(([key, v]) => `${key}: ${tsValue(v)}`)
    return fields.length ? `{ ${fields.join(', ')} }` : '{}'
  }
  return String(value)
}

/** A Python value: arrays as tuples (`("a", "b")`, as `Forms` is typed), objects as dicts. */
function pyValue(value: Value): string {
  if (typeof value === 'string') return pyString(value)
  if (value === null) return 'None'
  if (typeof value === 'boolean') return value ? 'True' : 'False'
  if (Array.isArray(value))
    return `(${value.map(pyValue).join(', ')}${value.length === 1 ? ',' : ''})`
  if (typeof value === 'object')
    return `{${Object.entries(value)
      .map(([key, v]) => `${pyString(key)}: ${pyValue(v)}`)
      .join(', ')}}`
  return String(value)
}

const defined = (options: Call['options']): [string, Value][] =>
  Object.entries(options ?? {}).filter((entry): entry is [string, Value] => entry[1] !== undefined)

/** The TypeScript call: `amountInWords('100', { minor: 'words' })`. */
export function tsCall(entry: Entry, call: Call): string {
  const args = call.args.map(tsValue)
  const options = defined(call.options)
  if (options.length)
    args.push(`{ ${options.map(([name, value]) => `${name}: ${tsValue(value)}`).join(', ')} }`)
  return `${entry.ts}(${args.join(', ')})`
}

/** The Python call: `amount_in_words("100", minor="words")`. */
export function pyCall(entry: Entry, call: Call): string {
  const args = call.args.map(pyValue)
  for (const [name, value] of defined(call.options)) {
    const keyword = entry.options[name]
    if (!keyword) throw new Error(`${entry.ts}: no Python name for the option ${name}`)
    args.push(`${keyword}=${pyValue(value)}`)
  }
  return `${entry.py}(${args.join(', ')})`
}

/** The TypeScript import line. */
export const tsImport = (entry: Entry): string =>
  `import { ${entry.ts} } from 'russkit/${entry.module}'`

/** The Python import line. */
export const pyImport = (entry: Entry): string => `from russkit.${entry.module} import ${entry.py}`

/** A catalogue entry and the call a page shows for it. */
export interface Use {
  entry: Entry
  call: Call
}

/** The functions of `uses` by module, in order of first use, each function once. */
function modules(uses: readonly Use[], name: 'ts' | 'py'): Map<string, string[]> {
  const byModule = new Map<string, string[]>()
  for (const { entry } of uses) {
    const names = byModule.get(entry.module) ?? []
    if (!names.includes(entry[name])) names.push(entry[name])
    byModule.set(entry.module, names)
  }
  return byModule
}

/** A TypeScript snippet with several calls: one import line per module, a blank line, the calls. */
export function tsSnippets(uses: readonly Use[]): string {
  const imports = [...modules(uses, 'ts')].map(
    ([module, names]) => `import { ${names.join(', ')} } from 'russkit/${module}'`,
  )
  return `${imports.join('\n')}\n\n${uses.map(({ entry, call }) => tsCall(entry, call)).join('\n')}`
}

/** A Python snippet with several calls: one import line per module, a blank line, the calls. */
export function pySnippets(uses: readonly Use[]): string {
  const imports = [...modules(uses, 'py')].map(
    ([module, names]) => `from russkit.${module} import ${names.join(', ')}`,
  )
  return `${imports.join('\n')}\n\n${uses.map(({ entry, call }) => pyCall(entry, call)).join('\n')}`
}

/** The whole TypeScript snippet: the import, a blank line and the call. */
export const tsSnippet = (entry: Entry, call: Call): string => tsSnippets([{ entry, call }])

/** The whole Python snippet: the import, a blank line and the call. */
export const pySnippet = (entry: Entry, call: Call): string => pySnippets([{ entry, call }])
