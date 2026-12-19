// Writes site/.snippets.json: every catalogue entry's sample calls rendered as Python, with the
// result of the same call in TypeScript. python/scripts/check_site_snippets.py runs the Python
// code against python/src and compares (docs/design/promo.md Q24). Result objects are serialized
// with snake_case keys, as the Python dataclasses have them.
//
//   pnpm site:snippets
//   uv run --project python --locked python python/scripts/check_site_snippets.py site/.snippets.json
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'

const here = (path) => fileURLToPath(new URL(path, import.meta.url))
// Vite's module runner reads the TypeScript sources (extensionless imports included).
const load = async (path) => (await runnerImport(here(path))).module

/**
 * A TypeScript result as JSON with snake_case keys. `undefined` fields are left out, as the
 * Python side leaves out dataclass fields that are `None` (an invalid `validate_inn` result has
 * `kind=None`, the TypeScript one has no `kind`).
 */
export function serialize(value) {
  if (Array.isArray(value)) return value.map(serialize)
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, v]) => v !== undefined)
        .map(([key, v]) => [key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`), serialize(v)]),
    )
  if (typeof value === 'bigint') return value.toString()
  return value === undefined ? null : value
}

async function main() {
  const { catalogue } = await load('../site/src/snippets.ts')
  const { pyCall, pyImport, tsCall } = await load('../site/src/render.ts')
  const names = [...new Set(Object.values(catalogue).map((entry) => entry.module))]
  const modules = Object.fromEntries(
    await Promise.all(names.map(async (name) => [name, await load(`../src/${name}/index.ts`)])),
  )
  const snippets = []
  for (const [id, entry] of Object.entries(catalogue)) {
    const fn = modules[entry.module][entry.ts]
    if (typeof fn !== 'function')
      throw new Error(`${id}: russkit/${entry.module} has no ${entry.ts}`)
    for (const call of entry.samples) {
      const args = call.options ? [...call.args, call.options] : call.args
      snippets.push({
        id,
        ts: tsCall(entry, call),
        import: pyImport(entry),
        call: pyCall(entry, call),
        result: serialize(fn(...args)),
      })
    }
  }
  writeFileSync(here('../site/.snippets.json'), `${JSON.stringify(snippets, null, 2)}\n`)
  console.log(`site/.snippets.json: ${snippets.length} snippets`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
