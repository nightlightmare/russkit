// The docs pages and the article pipeline (docs/design/promo.md Q30–Q32): README preparation, link
// rewriting, GitHub heading ids, and articles read from a directory into pages and the sitemap.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { pageErrors } from '../../scripts/check-site.mjs'
import { loadArticles, parseFrontMatter } from '../../site/articles.mjs'
import { BASE, ORIGIN, REPO } from '../../site/i18n.mjs'
import { renderMarkdown, rewriteLink, splitEnglish, stripReadme } from '../../site/markdown.mjs'
import { docsContent, renderPages, sitemap } from '../../site/pages.mjs'
import { catalogue } from '../../site/src/snippets'
import README from '../../README.md?raw'
import PY_README from '../../python/README.md?raw'
import { tempDir, type TempDir } from './tmp-dir.mjs'

const OPTIONS = { version: '9.8.7', pyVersion: '6.5.4', llms: true, csp: true }

/** Every `id="…"` of an HTML string. */
const ids = (html: string): string[] => [...html.matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]!)

describe('stripReadme', () => {
  const sample = [
    '# 🇷🇺 russkit',
    '',
    '[![npm](https://img.shields.io/npm/v/russkit)](https://www.npmjs.com/package/russkit)',
    '[![CI](https://github.com/x/y/badge.svg)](https://github.com/x/y)',
    '',
    'Intro with [![inline](a)](b) text.',
    '',
    '## Для мейнтейнеров',
    '',
    'Release notes.',
    '',
    '### Sub-section of it',
    '',
    '```md',
    '## Not a heading',
    '```',
    '',
    '## Лицензия',
    '',
    'MIT',
  ].join('\n')

  it('drops the H1, the badge lines and the maintainer section with its subsections', () => {
    expect(stripReadme(sample)).toBe(
      ['Intro with [![inline](a)](b) text.', '', '## Лицензия', '', 'MIT'].join('\n'),
    )
  })

  it('keeps headings inside code fences as text', () => {
    expect(stripReadme('## A\n\n```md\n# not an H1\n```\n')).toContain('# not an H1')
  })

  it('leaves no badge and no maintainer section in the real READMEs', () => {
    for (const markdown of [README, PY_README]) {
      const stripped = stripReadme(markdown)
      expect(stripped).not.toContain('img.shields.io')
      expect(stripped).not.toMatch(/^# /m)
      expect(stripped).not.toContain('## Для мейнтейнеров')
      expect(stripped).toContain('## Сумма прописью')
    }
  })
})

describe('splitEnglish', () => {
  it('splits at the English heading and drops the rule before it', () => {
    expect(splitEnglish('## A\n\nтекст\n\n---\n\n### English\n\nText.\n')).toEqual({
      ru: '## A\n\nтекст',
      en: 'Text.',
    })
  })

  it('keeps a README without an English section whole', () => {
    expect(splitEnglish('## A\n')).toEqual({ ru: '## A\n', en: '' })
  })
})

describe('rewriteLink', () => {
  it.each([
    ['./python/README.md', 'README.md', 'ru', `${BASE}docs/python/`],
    ['./python/README.md', 'README.md', 'en', `${BASE}en/docs/python/`],
    ['python/README.md#телефоны', 'README.md', 'ru', `${BASE}docs/python/#телефоны`],
    ['../README.md', 'python/README.md', 'ru', `${BASE}docs/`],
    ['./LICENSE', 'README.md', 'ru', `${REPO}/blob/main/LICENSE`],
    ['../LICENSE', 'python/README.md', 'ru', `${REPO}/blob/main/LICENSE`],
    ['./CHANGELOG.md', 'python/README.md', 'ru', `${REPO}/blob/main/python/CHANGELOG.md`],
    ['./fixtures/', 'README.md', 'ru', `${REPO}/tree/main/fixtures`],
    [
      'docs/adr/0016-python-release-flow.md',
      'README.md',
      'ru',
      `${REPO}/blob/main/docs/adr/0016-python-release-flow.md`,
    ],
    ['https://example.com/a', 'README.md', 'ru', 'https://example.com/a'],
    ['mailto:a@b.c', 'README.md', 'ru', 'mailto:a@b.c'],
    ['#сумма-прописью', 'README.md', 'ru', '#сумма-прописью'],
  ] as const)('%s in %s (%s) → %s', (href, source, lang, expected) => {
    expect(rewriteLink(href, source, lang)).toBe(expected)
  })

  it('rewrites the links of rendered Markdown', () => {
    const { html } = renderMarkdown('[py](./python/README.md) [lic](./LICENSE)', {
      source: 'README.md',
    })
    expect(html).toContain(`<a href="${BASE}docs/python/">py</a>`)
    expect(html).toContain(`<a href="${REPO}/blob/main/LICENSE">lic</a>`)
  })
})

describe('renderMarkdown', () => {
  it('gives headings GitHub ids, with -1 for a repeated heading', () => {
    const { html, toc } = renderMarkdown(
      '## Сумма прописью\n\n### `russkit/names`\n\n## Сумма прописью\n',
    )
    expect(ids(html)).toEqual(['сумма-прописью', 'russkitnames', 'сумма-прописью-1'])
    expect(html).toContain('<h3 id="russkitnames"><code>russkit/names</code></h3>')
    expect(toc).toEqual([
      { id: 'сумма-прописью', html: 'Сумма прописью' },
      { id: 'сумма-прописью-1', html: 'Сумма прописью' },
    ])
  })

  it('writes code blocks with a language class and no highlighting markup', () => {
    const { html } = renderMarkdown('```ts\nconst a = 1 < 2\n```\n')
    expect(html).toBe('<pre><code class="language-ts">const a = 1 &lt; 2\n</code></pre>\n')
  })

  it('puts tables in a labelled region that can be focused and scrolled', () => {
    const { html } = renderMarkdown('| a | b |\n| - | - |\n| 1 | 2 |\n', { tableLabel: 'Таблица' })
    expect(html).toMatch(
      /^<div class="table" role="region" tabindex="0" aria-label="Таблица">\n<table>[\s\S]*<\/table>\n<\/div>\n$/,
    )
  })
})

describe('docsContent', () => {
  it('has an id for every anchor the developer blocks link to, on both Russian docs pages', () => {
    const ts = ids(docsContent('ru', 'docs', README))
    const py = ids(docsContent('ru', 'docsPython', PY_README))
    for (const entry of Object.values(catalogue)) {
      expect(ts).toContain(entry.anchor)
      expect(py).toContain(entry.anchor)
    }
  })

  it('renders the Russian README with a table of contents and its English section marked', () => {
    const html = docsContent('ru', 'docs', README)
    expect(html).toContain('<nav class="toc" aria-label="Содержание">')
    expect(html).toContain('<li><a href="#сумма-прописью">Сумма прописью</a></li>')
    expect(html).toContain('<div lang="en">\n<h3 id="english">English</h3>')
    expect(html).toContain(`href="${BASE}docs/python/"`)
    expect(html).not.toContain('./python/README.md')
  })

  it('renders only the English section in English, then links to the Russian page', () => {
    const html = docsContent('en', 'docsPython', PY_README)
    expect(html).not.toContain('Склонение после чисел</h2>')
    expect(html).toContain('Python port of the')
    expect(html).toContain(
      `<a href="${BASE}docs/python/" hreflang="ru">The full documentation, in Russian</a>. The code is the same; the explanations are in Russian.`,
    )
  })

  it('links the developer block to the docs anchors', () => {
    const html = renderPages({ ...OPTIONS, articles: { ru: [], en: [] } })[
      'en/summa-propisyu/index.html'
    ]!
    const anchor = encodeURIComponent(catalogue.amountInWords.anchor)
    expect(html).toContain(`href="${BASE}docs/#${anchor}"`)
    expect(html).toContain(`href="${BASE}docs/python/#${anchor}"`)
  })
})

const article = (front: string, body = '## Раздел\n\nТекст.\n'): string =>
  `---\n${front}\n---\n\n${body}`

describe('articles', () => {
  let tmp: TempDir
  let dir = ''
  const write = (path: string, text: string): void => tmp.write(path, text)
  beforeEach(() => {
    tmp = tempDir('russkit-articles-')
    dir = tmp.dir
  })
  afterEach(() => {
    tmp.cleanup()
  })

  it('reads quoted and plain front matter values', () => {
    expect(parseFrontMatter('---\ntitle: "A: b"\ndate: 2026-12-01\n---\nBody')).toEqual({
      data: { title: 'A: b', date: '2026-12-01' },
      body: 'Body',
    })
  })

  it('renders an article with its front matter, lists it and adds it to the sitemap', () => {
    write(
      'ru/summa.md',
      article(
        'title: "Сумма прописью в счёте"\ndescription: Как писать сумму\ndate: 2026-12-01\ntranslation: amount',
      ),
    )
    write(
      'en/amount.md',
      article('title: Amount in words\ndescription: How to\ndate: 2026-12-02\ntranslation: summa'),
    )
    write('en/second.md', article("title: 'Second'\ndescription: More\ndate: 2026-12-10"))
    const articles = loadArticles(dir)
    expect(articles.en.map((a) => a.slug)).toEqual(['second', 'amount'])

    const pages = renderPages({ ...OPTIONS, articles })
    const html = pages['articles/summa/index.html']!
    const url = `${ORIGIN}${BASE}articles/summa/`
    const alternates = {
      ru: url,
      en: `${ORIGIN}${BASE}en/articles/amount/`,
      'x-default': url,
    }
    const context = { lang: 'ru', url, alternates, origin: ORIGIN, base: BASE }
    expect(pageErrors(html, { ...context, readAsset: () => new Uint8Array() })).toEqual([])
    expect(html).toContain('<h1>Сумма прописью в счёте</h1>')
    expect(html).toContain('<time datetime="2026-12-01">1 декабря 2026 г.</time>')
    expect(html).toContain('<h2 id="раздел">Раздел</h2>')
    expect(html).toContain('"datePublished":"2026-12-01"')
    expect(html).toContain(`<a href="${BASE}articles/">Статьи</a>`)

    const second = pages['en/articles/second/index.html']!
    expect(second).toContain(`<link rel="canonical" href="${ORIGIN}${BASE}en/articles/second/" />`)
    expect(second).not.toContain('hreflang="ru" href=')

    expect(pages['articles/index.html']).toContain(`<a href="${BASE}articles/summa/">`)
    expect(pages['en/articles/index.html']).toContain('<span aria-current="page">Articles</span>')

    const xml = sitemap(articles)
    expect(xml).toContain(`<loc>${url}</loc>`)
    expect(xml).toContain(`<loc>${ORIGIN}${BASE}en/articles/second/</loc>`)
    expect(xml).toContain(`<loc>${ORIGIN}${BASE}articles/</loc>`)
    expect(xml).toContain(`hreflang="en" href="${ORIGIN}${BASE}en/articles/amount/"`)
  })

  it('has no article index or tab for a language without articles', () => {
    write('en/only.md', article('title: Only\ndescription: D\ndate: 2026-12-01'))
    const pages = renderPages({ ...OPTIONS, articles: loadArticles(dir) })
    expect(pages['articles/index.html']).toBeUndefined()
    expect(pages['index.html']).not.toContain('/articles/')
    expect(pages['en/index.html']).toContain(`<a href="${BASE}en/articles/">Articles</a>`)
  })

  it('reads nothing from a missing directory', () => {
    expect(loadArticles(tmp.path('none'))).toEqual({ ru: [], en: [] })
  })

  it.each([
    ['a missing title', 'description: D\ndate: 2026-12-01', 'front matter has no title'],
    ['a missing date', 'title: T\ndescription: D', 'front matter has no date'],
    ['a non-ISO date', 'title: T\ndescription: D\ndate: 01.12.2026', 'is not an ISO date'],
    ['an unknown key', 'title: T\nauthor: X', 'unknown front matter key author'],
    [
      'a missing translation',
      'title: T\ndescription: D\ndate: 2026-12-01\ntranslation: none',
      'translation none has no site/articles/en/none.md',
    ],
  ])('fails the build on %s', (_, front, message) => {
    write('ru/a.md', article(front))
    expect(() => loadArticles(dir)).toThrow(message)
  })

  it('fails the build on no front matter, a bad slug or an H1 in the body', () => {
    write('ru/a.md', '# Title\n')
    expect(() => loadArticles(dir)).toThrow('no front matter')
    tmp.remove('ru/a.md')
    write('ru/Bad_Slug.md', article('title: T\ndescription: D\ndate: 2026-12-01'))
    expect(() => loadArticles(dir)).toThrow('the slug must be')
    tmp.remove('ru/Bad_Slug.md')
    write(
      'ru/a.md',
      article('title: T\ndescription: D\ndate: 2026-12-01', '```md\n# fenced\n```\n\n# H1\n'),
    )
    expect(() => renderPages({ ...OPTIONS, articles: loadArticles(dir) })).toThrow(
      'must not have an H1',
    )
  })
})

describe('pageErrors: in-page anchors', () => {
  const html = renderPages({ ...OPTIONS, articles: { ru: [], en: [] } })['docs/index.html']!
  const url = `${ORIGIN}${BASE}docs/`
  const context = {
    lang: 'ru',
    url,
    alternates: { ru: url, en: `${ORIGIN}${BASE}en/docs/`, 'x-default': url },
    origin: ORIGIN,
    base: BASE,
    readAsset: () => new Uint8Array(),
  }

  it('passes the rendered docs page', () => {
    expect(pageErrors(html, context)).toEqual([])
  })

  it('catches a link with no target and a duplicate id, and decodes encoded links', () => {
    const broken = html.replace('</main>', '<a href="#нет">x</a><p id="телефоны"></p></main>')
    expect(pageErrors(broken, context)).toEqual([
      'duplicate id телефоны',
      'the link #нет has no target on the page',
    ])
    const encoded = html.replace(
      '</main>',
      `<a href="#${encodeURIComponent('телефоны')}">x</a></main>`,
    )
    expect(pageErrors(encoded, context)).toEqual([])
  })
})
