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

const tsValue = (value: Value): string =>
  typeof value === 'string' ? tsString(value) : String(value)

const pyValue = (value: Value): string =>
  typeof value === 'string'
    ? pyString(value)
    : value === null
      ? 'None'
      : typeof value === 'boolean'
        ? value
          ? 'True'
          : 'False'
        : String(value)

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

/** The whole TypeScript snippet: the import, a blank line and the call. */
export const tsSnippet = (entry: Entry, call: Call): string =>
  `${tsImport(entry)}\n\n${tsCall(entry, call)}`

/** The whole Python snippet: the import, a blank line and the call. */
export const pySnippet = (entry: Entry, call: Call): string =>
  `${pyImport(entry)}\n\n${pyCall(entry, call)}`
