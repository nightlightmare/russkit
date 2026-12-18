// Generates llms.txt and llms-full.txt at the repo root from README.md and python/README.md
// (ADR 0026, docs/design/promo.md Q33–Q37).
//
//   node scripts/llms.mjs           write both files
//   node scripts/llms.mjs --check   fail if either file is stale (pnpm check:docs, run in CI)
//
// llms.txt follows llmstxt.org: an English frame with one H2 per module, linking each README
// section that belongs to the module (TypeScript and Python) by its GitHub anchor. A section
// belongs to the module of the first `russkit/<module>` (TS) or `russkit.<module>` (Python) import
// in its code. The notes list the names the section's code imports or uses, kept only if the module
// exports them: `src/<module>/index.ts` for TypeScript and the module's `__all__` in
// `python/src/russkit/<module>.py` for Python, both read as text. A section with no module import
// (other than the ones in SKIPPED) or an imported name the module does not export fails the run.
//
// llms-full.txt is both READMEs under their own H1s, without badges and the Python maintainer
// section, with README headings demoted one level and relative links made absolute.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createSlugger } from './slug.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))

/** The modules, in the order of the README module table. */
export const MODULES = ['plural', 'words', 'requisites', 'phone', 'regions', 'names']

/** README sections that document no module. Any other section without a module import fails. */
export const SKIPPED = [
  'Python',
  'Для мейнтейнеров',
  'Другие библиотеки nightlightmare',
  'Лицензия',
  'English',
]

/** The heading of the Python README section that llms-full.txt leaves out. */
export const MAINTAINER_HEADING = 'Для мейнтейнеров'

export const URLS = {
  ts: 'https://github.com/nightlightmare/russkit/blob/main/README.md',
  py: 'https://github.com/nightlightmare/russkit/blob/main/python/README.md',
  repo: 'https://github.com/nightlightmare/russkit/blob/main',
  site: 'https://nightlightmare.github.io/russkit/',
}

/** The generated files, relative to the repo root. */
export const OUTPUTS = ['llms.txt', 'llms-full.txt']

const FENCE = /^(```|~~~)/

/**
 * Splits a README into its headings (outside code fences), each with its GitHub anchor, its level
 * and the code blocks up to the next heading of any level.
 *
 * @param {string} markdown
 */
export function parseSections(markdown) {
  const next = createSlugger()
  /** @type {{ level: number, heading: string, slug: string, code: { lang: string, text: string }[] }[]} */
  const sections = []
  /** @type {{ lang: string, lines: string[] } | null} */
  let block = null
  for (const line of markdown.split('\n')) {
    if (block) {
      if (FENCE.test(line)) {
        sections.at(-1)?.code.push({ lang: block.lang, text: block.lines.join('\n') })
        block = null
      } else block.lines.push(line)
      continue
    }
    if (FENCE.test(line)) {
      block = { lang: line.slice(3).trim(), lines: [] }
      continue
    }
    const m = /^(#{1,6}) +(.+?) *#* *$/.exec(line)
    if (m) {
      const heading = m[2] ?? ''
      sections.push({ level: m[1]?.length ?? 0, heading, slug: next(heading), code: [] })
    }
  }
  return sections
}

/**
 * The names a TypeScript module exports, read from its `index.ts` text.
 *
 * @param {string} source
 * @returns {Set<string>}
 */
export function tsExports(source) {
  const names = new Set()
  for (const m of source.matchAll(
    /^export\s+(?:declare\s+)?(?:async\s+)?(?:function\*?|const|let|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)/gm,
  )) {
    names.add(m[1])
  }
  for (const m of source.matchAll(/^export\s+(?:type\s+)?\{([^}]*)\}/gm)) {
    for (const name of splitNames(m[1] ?? '')) names.add(name.exported)
  }
  return names
}

/**
 * The names listed in a Python module's `__all__`, read as text.
 *
 * @param {string} source
 * @returns {Set<string>}
 */
export function pyExports(source) {
  const m = /^__all__\s*=\s*\[([^\]]*)\]/m.exec(source)
  if (!m) throw new Error('no __all__ list found')
  return new Set([...(m[1] ?? '').matchAll(/["'](\w+)["']/g)].map((x) => x[1] ?? ''))
}

/**
 * Splits an import or export list (`a, type B, c as d`).
 *
 * @param {string} list
 * @returns {{ name: string, exported: string }[]}
 */
function splitNames(list) {
  return list
    .split(',')
    .map((part) => part.replace(/^\s*type\s+/, '').trim())
    .filter(Boolean)
    .map((part) => {
      const [name = '', alias] = part.split(/\s+as\s+/)
      return { name, exported: alias ?? name }
    })
}

/**
 * The code of a section in one language: the TypeScript blocks, or the statements of the Python
 * console blocks (`>>>` and `...` lines, without their prompts and without the printed output).
 *
 * @param {{ code: { lang: string, text: string }[] }} section
 * @param {'ts' | 'py'} lang
 * @returns {string}
 */
function codeOf(section, lang) {
  if (lang === 'ts') {
    return section.code
      .filter((b) => b.lang === 'ts' || b.lang === 'typescript')
      .map((b) => b.text)
      .join('\n')
  }
  return section.code
    .filter((b) => b.lang === 'pycon' || b.lang === 'python' || b.lang === 'py')
    .flatMap((b) =>
      b.lang === 'pycon'
        ? b.text
            .split('\n')
            .filter((l) => /^(>>>|\.\.\.)( |$)/.test(l))
            .map((l) => l.slice(4))
        : b.text.split('\n'),
    )
    .join('\n')
}

/**
 * The imports from russkit modules in a section's code, in order.
 *
 * @param {string} code
 * @param {'ts' | 'py'} lang
 * @returns {{ module: string, names: string[] }[]}
 */
export function importsOf(code, lang) {
  const pattern =
    lang === 'ts'
      ? /import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"]russkit\/(\w+)['"]/g
      : /from\s+russkit\.(\w+)\s+import\s+(\([^)]*\)|[^\n]*)/g
  return [...code.matchAll(pattern)].map((m) => {
    const [list, module] = lang === 'ts' ? [m[1], m[2]] : [m[2]?.replace(/[()]/g, ''), m[1]]
    return { module: module ?? '', names: splitNames(list ?? '').map((n) => n.name) }
  })
}

/**
 * Removes comments and string literals, so that only identifiers of the code remain.
 *
 * @param {string} code
 * @param {'ts' | 'py'} lang
 * @returns {string}
 */
function stripLiterals(code, lang) {
  const comment = lang === 'ts' ? /\/\/[^\n]*/g : /#[^\n]*/g
  return code
    .replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g, ' ')
    .replace(comment, ' ')
}

/**
 * The module a section documents and the public names its code uses, in order of appearance.
 * Returns `null` for a section without code from a russkit module (the caller decides whether
 * that is allowed).
 *
 * @param {{ heading: string, code: { lang: string, text: string }[] }} section
 * @param {'ts' | 'py'} lang
 * @param {Record<string, Set<string>>} exports the public names of each module
 * @returns {{ module: string, names: string[] } | null}
 */
export function sectionInfo(section, lang, exports) {
  const code = codeOf(section, lang)
  const imports = importsOf(code, lang)
  const first = imports[0]
  if (!first) return null
  for (const { module, names } of imports) {
    const known = exports[module]
    if (!known) {
      throw new Error(`«${section.heading}» (${lang}): unknown module ${module}`)
    }
    for (const name of names) {
      if (!known.has(name)) {
        throw new Error(
          `«${section.heading}» (${lang}): ${name} is not exported by ${label(module, lang)}`,
        )
      }
    }
  }
  const own = exports[first.module] ?? new Set()
  const names = new Set()
  for (const { module, names: imported } of imports) {
    if (module === first.module) for (const name of imported) names.add(name)
  }
  for (const m of stripLiterals(code, lang).matchAll(/(?<![\w$.])[A-Za-z_$][\w$]*/g)) {
    if (own.has(m[0])) names.add(m[0])
  }
  return { module: first.module, names: [...names] }
}

/**
 * @param {string} module
 * @param {'ts' | 'py'} lang
 */
function label(module, lang) {
  return lang === 'ts' ? `src/${module}/index.ts` : `python/src/russkit/${module}.py`
}

/**
 * The module sections of a README: H2/H3 sections after the H1, with their module and names.
 * Fails on a section that maps to no module and is not in SKIPPED.
 *
 * @param {string} markdown
 * @param {'ts' | 'py'} lang
 * @param {Record<string, Set<string>>} exports
 */
export function moduleSections(markdown, lang, exports) {
  const result = []
  for (const section of parseSections(markdown)) {
    if (section.level < 2 || section.level > 3 || SKIPPED.includes(section.heading)) continue
    const info = sectionInfo(section, lang, exports)
    if (!info) {
      throw new Error(
        `«${section.heading}» (${lang}) maps to no module: import from russkit${lang === 'ts' ? '/' : '.'}<module> in its code, or add the heading to SKIPPED in scripts/llms.mjs`,
      )
    }
    if (!MODULES.includes(info.module)) {
      throw new Error(`«${section.heading}» (${lang}): unknown module ${info.module}`)
    }
    result.push({ heading: section.heading, slug: section.slug, ...info })
  }
  return result
}

/**
 * Renders llms.txt.
 *
 * @param {{ description: string, ts: string, py: string, tsExports: Record<string, Set<string>>, pyExports: Record<string, Set<string>> }} input
 * @returns {string}
 */
export function renderLlms({ description, ts, py, tsExports: tsx, pyExports: pyx }) {
  const tsSections = moduleSections(ts, 'ts', tsx)
  const pySections = moduleSections(py, 'py', pyx)
  /** @param {{ heading: string, slug: string, names: string[] }} s @param {'ts' | 'py'} lang */
  const item = (s, lang) =>
    `- [${s.heading} (${lang === 'ts' ? 'TypeScript' : 'Python'})](${URLS[lang]}#${s.slug}): ${
      s.names.length ? s.names.join(', ') : 'see the section'
    }`
  const lines = [
    '# russkit',
    '',
    `> ${description} TypeScript (npm) and Python (PyPI) with the same behaviour; zero dependencies.`,
    '',
    "Install with `npm i russkit` or `pip install russkit`. Import by subpath in TypeScript (`import { validateInn } from 'russkit/requisites'`) or by module in Python (`from russkit.requisites import validate_inn`). Validators never throw: check `.valid` and map `.error` with `messages`. Pass money as strings or as minor units (`amountInWordsFromMinor`), never as floats. Python names are the snake_case versions of the TypeScript names. The documentation linked below is in Russian, with code examples.",
  ]
  for (const module of MODULES) {
    lines.push('', `## russkit/${module}`, '')
    const pyLeft = pySections.filter((s) => s.module === module)
    for (const s of tsSections.filter((x) => x.module === module)) {
      lines.push(item(s, 'ts'))
      const i = pyLeft.findIndex((p) => p.heading === s.heading)
      if (i !== -1) lines.push(item(pyLeft.splice(i, 1)[0] ?? s, 'py'))
    }
    for (const s of pyLeft) lines.push(item(s, 'py'))
  }
  lines.push(
    '',
    '## Optional',
    '',
    `- [llms-full.txt](${URLS.repo}/llms-full.txt): both READMEs (TypeScript and Python) in full`,
    `- [CHANGELOG.md](${URLS.repo}/CHANGELOG.md): npm package changes`,
    `- [python/CHANGELOG.md](${URLS.repo}/python/CHANGELOG.md): PyPI package changes`,
    `- [Site](${URLS.site}): demo and documentation in Russian and English`,
    '',
  )
  return lines.join('\n')
}

/**
 * Removes the badge lines and, if given, the H2 section with that heading (up to the next H2).
 *
 * @param {string} markdown
 * @param {string} [dropHeading]
 * @returns {string}
 */
export function strip(markdown, dropHeading) {
  const out = []
  let inFence = false
  let dropping = false
  for (const line of markdown.split('\n')) {
    if (FENCE.test(line)) inFence = !inFence
    if (!inFence && line.startsWith('## ')) dropping = line === `## ${dropHeading}`
    if (dropping) continue
    if (!inFence && /^\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)\s*$/.test(line)) continue
    out.push(line)
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n')
}

/**
 * Demotes every heading outside code fences by one level.
 *
 * @param {string} markdown
 * @returns {string}
 */
export function demote(markdown) {
  let inFence = false
  return markdown
    .split('\n')
    .map((line) => {
      if (FENCE.test(line)) inFence = !inFence
      return !inFence && /^#{1,5} /.test(line) ? `#${line}` : line
    })
    .join('\n')
}

/**
 * Renders llms-full.txt.
 *
 * @param {{ ts: string, py: string }} input
 * @returns {string}
 */
export function renderFull({ ts, py }) {
  // Repository-relative links of README.md (GitHub resolves them, a text file does not).
  ts = ts.replaceAll('](./', `](${URLS.repo}/`)
  py = py.replaceAll('](./', `](${URLS.repo}/python/`)
  return [
    '# russkit (TypeScript, npm)',
    '',
    demote(strip(ts)).trim(),
    '',
    '# russkit (Python, PyPI)',
    '',
    demote(strip(py, MAINTAINER_HEADING)).trim(),
    '',
  ].join('\n')
}

/**
 * Renders both files from the READMEs and module sources, read through `read` (a repo-relative
 * path → its text).
 *
 * @param {(path: string) => string} read
 * @returns {Record<string, string>}
 */
export function generate(read) {
  const ts = read('README.md')
  const py = read('python/README.md')
  /** @type {Record<string, Set<string>>} */
  const tsx = {}
  /** @type {Record<string, Set<string>>} */
  const pyx = {}
  for (const module of MODULES) {
    tsx[module] = tsExports(read(`src/${module}/index.ts`))
    try {
      pyx[module] = pyExports(read(`python/src/russkit/${module}.py`))
    } catch (error) {
      throw new Error(`python/src/russkit/${module}.py: ${/** @type {Error} */ (error).message}`, {
        cause: error,
      })
    }
  }
  const { description } = JSON.parse(read('package.json'))
  return {
    'llms.txt': renderLlms({ description, ts, py, tsExports: tsx, pyExports: pyx }),
    'llms-full.txt': renderFull({ ts, py }),
  }
}

/**
 * The generated files whose current text differs from `files`; a file `read` cannot read is stale.
 *
 * @param {Record<string, string>} files
 * @param {(path: string) => string} read
 * @returns {string[]}
 */
export function stale(files, read) {
  return OUTPUTS.filter((file) => {
    try {
      return read(file) !== files[file]
    } catch {
      return true
    }
  })
}

/**
 * Writes the files, or with `--check` returns the stale ones.
 *
 * @param {string[]} args
 * @param {string} [root]
 * @returns {string[]} the stale files (empty when writing)
 */
export function main(args, root = ROOT) {
  /** @param {string} path */
  const read = (path) => readFileSync(resolve(root, path), 'utf8')
  const files = generate(read)
  if (args.includes('--check')) return stale(files, read)
  for (const file of OUTPUTS) writeFileSync(resolve(root, file), files[file] ?? '')
  return []
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const files = main(process.argv.slice(2))
    for (const file of files) {
      console.error(`${file} is stale: run \`node scripts/llms.mjs\` and commit the result.`)
    }
    if (files.length) process.exitCode = 1
  } catch (error) {
    console.error(`scripts/llms.mjs: ${/** @type {Error} */ (error).message}`)
    process.exitCode = 1
  }
}
