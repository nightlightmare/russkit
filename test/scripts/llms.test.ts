// Tests of the llms.txt / llms-full.txt generator (scripts/llms.mjs) on small fixture READMEs, plus
// structural and freshness checks of the committed files.
import { describe, expect, it } from 'vitest'
import {
  demote,
  generate,
  importsOf,
  MODULES,
  moduleSections,
  OUTPUTS,
  parseSections,
  pyExports,
  renderFull,
  renderLlms,
  sectionInfo,
  stale,
  strip,
  tsExports,
  URLS,
} from '../../scripts/llms.mjs'
import readme from '../../README.md?raw'
import pyReadme from '../../python/README.md?raw'
import packageJson from '../../package.json?raw'
import llmsTxt from '../../llms.txt?raw'
import llmsFullTxt from '../../llms-full.txt?raw'
// oxlint-disable-next-line import/default -- the file's text, not the module
import tsPlural from '../../src/plural/index.ts?raw'
// oxlint-disable-next-line import/default -- the file's text, not the module
import tsWords from '../../src/words/index.ts?raw'
// oxlint-disable-next-line import/default -- the file's text, not the module
import tsRequisites from '../../src/requisites/index.ts?raw'
// oxlint-disable-next-line import/default -- the file's text, not the module
import tsPhone from '../../src/phone/index.ts?raw'
// oxlint-disable-next-line import/default -- the file's text, not the module
import tsRegions from '../../src/regions/index.ts?raw'
// oxlint-disable-next-line import/default -- the file's text, not the module
import tsNames from '../../src/names/index.ts?raw'
import pyPlural from '../../python/src/russkit/plural.py?raw'
import pyWords from '../../python/src/russkit/words.py?raw'
import pyRequisites from '../../python/src/russkit/requisites.py?raw'
import pyPhone from '../../python/src/russkit/phone.py?raw'
import pyRegions from '../../python/src/russkit/regions.py?raw'
import pyNames from '../../python/src/russkit/names.py?raw'

/** The repo files the generator reads, and the committed outputs. */
const REPO: Record<string, string> = {
  'README.md': readme,
  'python/README.md': pyReadme,
  'package.json': packageJson,
  'llms.txt': llmsTxt,
  'llms-full.txt': llmsFullTxt,
  'src/plural/index.ts': tsPlural,
  'src/words/index.ts': tsWords,
  'src/requisites/index.ts': tsRequisites,
  'src/phone/index.ts': tsPhone,
  'src/regions/index.ts': tsRegions,
  'src/names/index.ts': tsNames,
  'python/src/russkit/plural.py': pyPlural,
  'python/src/russkit/words.py': pyWords,
  'python/src/russkit/requisites.py': pyRequisites,
  'python/src/russkit/phone.py': pyPhone,
  'python/src/russkit/regions.py': pyRegions,
  'python/src/russkit/names.py': pyNames,
}

/** A reader over REPO with some files replaced. */
function reader(overrides: Record<string, string> = {}): (path: string) => string {
  const files = { ...REPO, ...overrides }
  return (path) => {
    const text = files[path]
    if (text === undefined) throw new Error(`ENOENT: ${path}`)
    return text
  }
}
const fence = '```'

const TS_EXPORTS = {
  plural: new Set(['plural', 'pluralize', 'createPlural', 'units', 'Forms']),
  regions: new Set(['regionName', 'regions']),
  phone: new Set(['phoneRegion', 'formatPhone']),
}
const PY_EXPORTS = {
  plural: new Set(['plural', 'pluralize', 'create_plural', 'units']),
  regions: new Set(['region_name', 'regions']),
  phone: new Set(['phone_region', 'format_phone']),
}

const TS_README = `# 🇷🇺 russkit

[![npm](https://img.shields.io/npm/v/russkit)](https://www.npmjs.com/package/russkit)
[![CI](https://example.com/ci.svg)](https://example.com/ci)

Intro.

${fence}ts
import { pluralize } from 'russkit'
${fence}

## Склонение после чисел

${fence}ts
import { pluralize, units } from 'russkit/plural'
// # not a heading
pluralize(3, units.day) // 'plural(…)' in a comment
plural(5, forms)
${fence}

### Регион стационарного номера

${fence}ts
import { phoneRegion } from 'russkit/phone'
import { regionName } from 'russkit/regions'

regionName(phoneRegion('+7 343 123-45-67'))
${fence}

## Python

See [python/README.md](./python/README.md).

## Лицензия

MIT
`

const PY_README = `# 🇷🇺 russkit

[![PyPI](https://img.shields.io/pypi/v/russkit)](https://pypi.org/project/russkit/)

## Склонение после чисел

${fence}pycon
>>> from russkit.plural import (
...     pluralize,
...     units,
... )
>>> pluralize(3, units.day)  # plural() in a comment
'3 дня'
>>> print('create_plural')
create_plural

${fence}

## Для мейнтейнеров

Release with a tag.

## Лицензия

MIT
`

describe('parseSections', () => {
  it('reads headings outside code fences, with GitHub anchors and their code blocks', () => {
    const sections = parseSections(TS_README)
    expect(sections.map((s) => [s.level, s.heading, s.slug])).toEqual([
      [1, '🇷🇺 russkit', '-russkit'],
      [2, 'Склонение после чисел', 'склонение-после-чисел'],
      [3, 'Регион стационарного номера', 'регион-стационарного-номера'],
      [2, 'Python', 'python'],
      [2, 'Лицензия', 'лицензия'],
    ])
    expect(sections[1]?.code).toHaveLength(1)
    expect(sections[1]?.code[0]?.lang).toBe('ts')
  })

  it('numbers repeated headings like GitHub', () => {
    const slugs = parseSections('## A\n\n## A\n\n### A\n').map((s) => s.slug)
    expect(slugs).toEqual(['a', 'a-1', 'a-2'])
  })

  it('drops a code block before the first heading', () => {
    expect(parseSections(`${fence}ts\nx\n${fence}\n## A\n`)[0]?.code).toEqual([])
  })
})

describe('exports', () => {
  it('reads TypeScript exports from index.ts text', () => {
    const source = [
      "export type { Forms } from './rule'",
      "export { type Units, units, a as b } from './units'",
      'export {',
      '  multi,',
      '  line,',
      "} from './x'",
      'export interface Options {}',
      'export function plural(n: number) {}',
      'export const regions = {}',
      'export type Style = "a"',
      'function internal() {}',
      'const hidden = 1',
    ].join('\n')
    expect(tsExports(source)).toEqual(
      new Set([
        'Forms',
        'Options',
        'Style',
        'Units',
        'b',
        'line',
        'multi',
        'plural',
        'regions',
        'units',
      ]),
    )
  })

  it('reads a Python __all__ as text', () => {
    const source = '"""Doc."""\n\n__all__ = [\n    "Forms",\n    \'plural\',\n]\n\nx = 1\n'
    expect([...pyExports(source)]).toEqual(['Forms', 'plural'])
    expect(() => pyExports('x = 1\n')).toThrow(/__all__/)
  })

  it('matches the real modules', () => {
    for (const module of MODULES) {
      const ts = tsExports(REPO[`src/${module}/index.ts`] ?? '')
      const py = pyExports(REPO[`python/src/russkit/${module}.py`] ?? '')
      expect(ts.size).toBeGreaterThan(0)
      expect(py.size).toBeGreaterThan(0)
    }
  })
})

describe('importsOf', () => {
  it('reads TypeScript subpath imports, including type imports and aliases', () => {
    const code = [
      "import { a, type B, c as d } from 'russkit/words'",
      "import type { E } from 'russkit/plural'",
      "import { z } from 'zod'",
      "import { f } from 'russkit'",
    ].join('\n')
    expect(importsOf(code, 'ts')).toEqual([
      { module: 'words', names: ['a', 'B', 'c'] },
      { module: 'plural', names: ['E'] },
    ])
  })

  it('reads Python module imports, one-line and parenthesised', () => {
    const code =
      'from russkit.words import a, b\nfrom russkit.requisites import (\n    c,\n    d,\n)\n'
    expect(importsOf(code, 'py')).toEqual([
      { module: 'words', names: ['a', 'b'] },
      { module: 'requisites', names: ['c', 'd'] },
    ])
  })
})

/** A section with one TypeScript code block. */
const ts = (text: string) => ({ heading: 'H', code: [{ lang: 'ts', text }] })

describe('sectionInfo', () => {
  it("maps a section to its first import's module and lists the names its code uses", () => {
    const [, plural, region] = parseSections(TS_README)
    expect(sectionInfo(plural!, 'ts', TS_EXPORTS)).toEqual({
      module: 'plural',
      names: ['pluralize', 'units', 'plural'],
    })
    // regionName comes from another module: checked, but listed under russkit/regions only.
    expect(sectionInfo(region!, 'ts', TS_EXPORTS)).toEqual({
      module: 'phone',
      names: ['phoneRegion'],
    })
  })

  it('reads only the statements of Python console blocks', () => {
    const [, plural] = parseSections(PY_README)
    expect(sectionInfo(plural!, 'py', PY_EXPORTS)).toEqual({
      module: 'plural',
      names: ['pluralize', 'units'],
    })
  })

  it('returns null for code without a russkit module import', () => {
    expect(sectionInfo(ts("import { z } from 'zod'"), 'ts', TS_EXPORTS)).toBeNull()
    expect(sectionInfo({ heading: 'H', code: [{ lang: 'bash', text: 'npm i' }] }, 'ts', {})).toBe(
      null,
    )
  })

  it('fails on a name the module does not export', () => {
    expect(() =>
      sectionInfo(ts("import { nope } from 'russkit/plural'"), 'ts', TS_EXPORTS),
    ).toThrow('nope is not exported by src/plural/index.ts')
    expect(() =>
      sectionInfo(
        { heading: 'H', code: [{ lang: 'pycon', text: '>>> from russkit.plural import nope' }] },
        'py',
        PY_EXPORTS,
      ),
    ).toThrow('nope is not exported by python/src/russkit/plural.py')
  })

  it('fails on an unknown module', () => {
    expect(() => sectionInfo(ts("import { a } from 'russkit/nope'"), 'ts', TS_EXPORTS)).toThrow(
      'unknown module nope',
    )
  })
})

describe('moduleSections', () => {
  it('skips the H1 and the non-module sections', () => {
    expect(moduleSections(TS_README, 'ts', TS_EXPORTS).map((s) => s.heading)).toEqual([
      'Склонение после чисел',
      'Регион стационарного номера',
    ])
  })

  it('fails on a section that maps to no module', () => {
    expect(() => moduleSections('# T\n\n## Прочее\n\nText.\n', 'ts', TS_EXPORTS)).toThrow(
      '«Прочее» (ts) maps to no module',
    )
  })

  it('fails on a module outside MODULES', () => {
    const md = `## X\n\n${fence}ts\nimport { a } from 'russkit/extra'\n${fence}\n`
    expect(() => moduleSections(md, 'ts', { extra: new Set(['a']) })).toThrow(
      'unknown module extra',
    )
  })
})

describe('strip and demote', () => {
  it('drops badge lines and the maintainer section', () => {
    const out = strip(PY_README, 'Для мейнтейнеров')
    expect(out).not.toContain('img.shields.io')
    expect(out).not.toContain('Для мейнтейнеров')
    expect(out).not.toContain('Release with a tag.')
    expect(out).toContain('## Лицензия')
    expect(out).not.toMatch(/\n{3}/)
  })

  it('keeps badge-like lines and ## lines inside code fences', () => {
    const md = `${fence}md\n[![a](b)](c)\n## Для мейнтейнеров\n${fence}\n`
    expect(strip(md, 'Для мейнтейнеров')).toBe(md)
  })

  it('demotes headings outside code fences only', () => {
    expect(demote(`# A\n\n### B\n\n${fence}py\n# comment\n${fence}\n###### F\n`)).toBe(
      `## A\n\n#### B\n\n${fence}py\n# comment\n${fence}\n###### F\n`,
    )
  })
})

describe('renderLlms', () => {
  const out = renderLlms({
    description: 'Russian dev toolkit.',
    ts: TS_README,
    py: PY_README,
    tsExports: TS_EXPORTS,
    pyExports: PY_EXPORTS,
  })

  it('pairs TypeScript and Python links per section under the module H2', () => {
    expect(out).toContain(
      [
        '## russkit/plural',
        '',
        `- [Склонение после чисел (TypeScript)](${URLS.ts}#склонение-после-чисел): pluralize, units, plural`,
        `- [Склонение после чисел (Python)](${URLS.py}#склонение-после-чисел): pluralize, units`,
      ].join('\n'),
    )
    expect(out).toContain(
      `## russkit/phone\n\n- [Регион стационарного номера (TypeScript)](${URLS.ts}#регион-стационарного-номера): phoneRegion\n`,
    )
  })

  it('lists Python-only sections and handles sections without names', () => {
    const py = `## Только Python\n\n${fence}pycon\n>>> from russkit.regions import region_name\n${fence}\n`
    const tsMd = `## Регионы\n\n${fence}ts\nimport type {} from 'russkit/regions'\n${fence}\n`
    const text = renderLlms({
      description: 'D.',
      ts: tsMd,
      py,
      tsExports: TS_EXPORTS,
      pyExports: PY_EXPORTS,
    })
    expect(text).toContain(`- [Регионы (TypeScript)](${URLS.ts}#регионы): see the section`)
    expect(text).toContain(`- [Только Python (Python)](${URLS.py}#только-python): region_name`)
  })

  it('starts with the H1 and the blockquote', () => {
    expect(out.split('\n').slice(0, 3)).toEqual([
      '# russkit',
      '',
      '> Russian dev toolkit. TypeScript (npm) and Python (PyPI) with the same behaviour; zero dependencies.',
    ])
  })
})

describe('renderFull', () => {
  it('puts both READMEs under their own H1s with absolute links', () => {
    const out = renderFull({ ts: TS_README, py: PY_README })
    const h1 = out.split('\n').filter((l) => l.startsWith('# '))
    expect(h1).toEqual(['# russkit (TypeScript, npm)', '# russkit (Python, PyPI)'])
    expect(out).toContain('## 🇷🇺 russkit')
    expect(out).toContain('### Склонение после чисел')
    expect(out).toContain(`[python/README.md](${URLS.repo}/python/README.md)`)
    expect(out).not.toContain('](./')
    expect(out).not.toContain('Для мейнтейнеров')
    expect(out).not.toContain('img.shields.io')
  })
})

describe('committed llms.txt', () => {
  const text = llmsTxt
  const lines = text.split('\n')

  it('has the llmstxt.org structure', () => {
    expect(lines.filter((l) => l.startsWith('# '))).toEqual(['# russkit'])
    expect(lines[0]).toBe('# russkit')
    expect(lines[2]).toMatch(/^> \S/)
    const h2 = lines.filter((l) => l.startsWith('## '))
    expect(h2).toEqual([...MODULES.map((m) => `## russkit/${m}`), '## Optional'])
    // After the first H2, every non-empty line is an H2 or a `- [name](url): notes` item.
    const body = lines.slice(lines.findIndex((l) => l.startsWith('## ')))
    for (const line of body.filter(Boolean)) {
      expect(line).toMatch(/^(## .+|- \[[^\]]+\]\([^)\s]+\): \S.*)$/)
    }
  })

  it('has only absolute URLs', () => {
    const urls = [...text.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1])
    expect(urls.length).toBeGreaterThan(20)
    for (const url of urls) expect(url).toMatch(/^https:\/\//)
  })

  it('links both READMEs for every module', () => {
    for (const module of MODULES) {
      const section = text.split(`## russkit/${module}\n`)[1]?.split('\n## ')[0] ?? ''
      expect(section).toContain('(TypeScript)')
      expect(section).toContain('(Python)')
    }
  })
})

describe('generate and stale', () => {
  it('find the committed files fresh (pnpm check:docs)', () => {
    const files = generate(reader())
    for (const file of OUTPUTS) expect(REPO[file]).toBe(files[file])
    expect(stale(files, reader())).toEqual([])
  })

  it('catch a one-word README edit', () => {
    const heading = reader({
      'README.md': readme.replace('## Склонение после чисел', '## Склонение'),
    })
    expect(stale(generate(heading), reader())).toEqual(['llms.txt', 'llms-full.txt'])
    const prose = reader({
      'python/README.md': pyReadme.replace('Чистый Python', 'Простой Python'),
    })
    expect(stale(generate(prose), reader())).toEqual(['llms-full.txt'])
  })

  it('treat a missing file as stale', () => {
    const files = generate(reader())
    const read = (path: string) => (path === 'llms.txt' ? reader()(path) : reader({})('nope'))
    expect(stale(files, read)).toEqual(['llms-full.txt'])
  })

  it('name the Python module whose __all__ is missing', () => {
    expect(() => generate(reader({ 'python/src/russkit/regions.py': 'x = 1\n' }))).toThrow(
      'python/src/russkit/regions.py: no __all__ list found',
    )
  })

  it('fail on a README name the module does not export', () => {
    const broken = readme.replace(
      "import { declineName, detectGender } from 'russkit/names'",
      "import { declineName, detectGender, declineFio } from 'russkit/names'",
    )
    expect(() => generate(reader({ 'README.md': broken }))).toThrow(
      'declineFio is not exported by src/names/index.ts',
    )
  })
})
