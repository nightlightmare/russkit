// site/pages.mjs and scripts/check-site.mjs: the generated pages pass the static checks, the
// verification tags follow ADR 0025, and the checks catch what they should.
import { describe, expect, it } from 'vitest'
import { compareVersions, pageErrors, sinceErrors } from '../../scripts/check-site.mjs'
import { BASE, LANGS, ORIGIN, PAGES, pagePath, pageUrl, type PageId } from '../../site/i18n.mjs'
import { renderPages, sitemap } from '../../site/pages.mjs'
// oxlint-disable-next-line import/default -- the file's text, not the module
import namesScript from '../../site/src/names.ts?raw'
// oxlint-disable-next-line import/default -- the file's text, not the module
import namesViewScript from '../../site/src/names-view.ts?raw'
// oxlint-disable-next-line import/default -- the file's text, not the module
import phoneScript from '../../site/src/phone.ts?raw'
// oxlint-disable-next-line import/default -- the file's text, not the module
import phoneViewScript from '../../site/src/phone-view.ts?raw'
import { catalogue } from '../../site/src/snippets'

const OPTIONS = { version: '9.8.7', pyVersion: '6.5.4', llms: true, csp: true }
const pages = renderPages({ ...OPTIONS, google: 'abc_DEF-123', yandex: '"><script>' })
const read = (path: string): string => pages[path] ?? ''
const context = (lang: (typeof LANGS)[number], id: PageId) => ({
  lang,
  url: pageUrl(lang, id),
  alternates: {
    ru: pageUrl('ru', id),
    en: pageUrl('en', id),
    'x-default': pageUrl('ru', id),
  },
  origin: ORIGIN,
  base: BASE,
  readAsset: () => new Uint8Array(),
})

describe('renderPages', () => {
  it('renders every page in both languages and the 404 page', () => {
    expect(new Set(Object.keys(pages))).toEqual(
      new Set([
        ...LANGS.flatMap((lang) =>
          Object.keys(PAGES).map((id) => `${pagePath(lang, id as PageId)}index.html`),
        ),
        '404.html',
      ]),
    )
  })

  it.each(LANGS.flatMap((lang) => Object.keys(PAGES).map((id) => [lang, id as PageId] as const)))(
    '%s %s passes the page checks',
    (lang, id) => {
      expect(pageErrors(read(`${pagePath(lang, id)}index.html`), context(lang, id))).toEqual([])
    },
  )

  it('adds a valid verification token on the Russian root page only', () => {
    expect(read('index.html')).toContain(
      '<meta name="google-site-verification" content="abc_DEF-123" />',
    )
    expect(read('index.html')).not.toContain('yandex-verification')
    expect(read('en/index.html')).not.toContain('google-site-verification')
    expect(read('summa-propisyu/index.html')).not.toContain('google-site-verification')
  })

  it('shows the versions, the llms.txt link and the other libraries in the footer', () => {
    const html = read('en/summa-propisyu/index.html')
    expect(html).toContain('npm i russkit@9.8.7')
    expect(html).toContain('pip install russkit==6.5.4')
    expect(html).toContain(`href="${BASE}llms.txt"`)
    expect(html).toContain('More from nightlightmare')
    expect(read('index.html')).toContain('Другие библиотеки nightlightmare')
  })

  it('writes the default example into the amount page and its developer block', () => {
    const html = read('summa-propisyu/index.html')
    expect(html).toContain('Одна тысяча двести тридцать четыре рубля 56 копеек')
    expect(html).toContain('amountInWords(&#39;1234.56&#39;)')
    expect(html).toContain('amount_in_words(&quot;1234.56&quot;)')
    expect(html).toContain('<h2 id="dev">Для разработчиков</h2>')
  })

  it('writes the default example into the plurals page and its developer block', () => {
    const html = read('sklonenie-posle-chisel/index.html')
    expect(html).toContain('<h1>Склонение слов после чисел онлайн</h1>')
    expect(html).toContain('<span id="out-pluralize">1234 файла</span>')
    expect(html).toContain(`<span id="out-format">1${String.fromCharCode(0xa0)}234 файла</span>`)
    expect(html).toContain('<span id="out-plural">файла</span>')
    expect(html).toContain('<label for="one">для 1</label>')
    expect(html).toContain('pluralize(1234, [&#39;файл&#39;, &#39;файла&#39;, &#39;файлов&#39;])')
    expect(html).toContain(
      'pluralize(1234, (&quot;файл&quot;, &quot;файла&quot;, &quot;файлов&quot;))',
    )
    expect(html).toContain('aria-describedby="n-hint problem"')
    expect(read('en/sklonenie-posle-chisel/index.html')).toContain(
      '<h1>Russian plural forms after numbers</h1>',
    )
  })

  it("embeds only the page's own script strings", () => {
    expect(read('sklonenie-posle-chisel/index.html')).toContain('"plural":{"empty":"Введите число"')
    expect(read('sklonenie-posle-chisel/index.html')).not.toContain('"amount":{')
    expect(read('summa-propisyu/index.html')).toContain('"amount":{"empty":"Введите сумму"')
  })

  it('writes a bilingual 404 page with absolute links', () => {
    const html = read('404.html')
    expect(html).toContain('Страница не найдена')
    expect(html).toContain('Page not found')
    expect(html).toContain(`href="${BASE}en/"`)
  })

  it('leaves out the CSP for the dev server', () => {
    const html = renderPages({ ...OPTIONS, csp: false, llms: false })['index.html']
    expect(html).not.toContain('Content-Security-Policy')
    expect(html).not.toContain(`href="${BASE}llms.txt">llms.txt`)
  })
})

describe('personal data pages', () => {
  // ADR 0025: phones and names are never put in the URL or in storage.
  it.each([
    ['phone.ts', phoneScript],
    ['phone-view.ts', phoneViewScript],
    ['names.ts', namesScript],
    ['names-view.ts', namesViewScript],
  ])('site/src/%s keeps no URL or storage state', (_name, source) => {
    expect(source).not.toMatch(/location|history|Hash|Storage|cookie|indexedDB/)
  })
})

describe('sitemap', () => {
  it('lists every page with its alternates', () => {
    const xml = sitemap()
    for (const lang of LANGS)
      for (const id of Object.keys(PAGES) as PageId[]) {
        expect(xml).toContain(`<loc>${pageUrl(lang, id)}</loc>`)
        expect(xml).toContain(`hreflang="${lang}" href="${pageUrl(lang, id)}"`)
      }
  })
})

const good = (): string => read('summa-propisyu/index.html')
const check = (html: string): string[] => pageErrors(html, context('ru', 'amount'))

describe('pageErrors', () => {
  it('catches missing SEO tags', () => {
    expect(check(good().replace(/<link rel="canonical"[^>]*>/, ''))).toContain(
      'the canonical URL is not the page',
    )
    expect(check(good().replace(/hreflang="x-default"/, 'hreflang="de"'))).toContain(
      `hreflang x-default is not ${pageUrl('ru', 'amount')}`,
    )
    expect(check(good().replace('<h1>', '<h1>a</h1><h1>'))).toContain('2 <h1> elements')
    expect(check(good().replace('<html lang="ru">', '<html>'))).toContain('<html lang> is not ru')
    expect(check(good().replace(/<meta property="og:title"[^>]*>/, ''))).toContain('no og:title')
    expect(check(good().replace(/<meta http-equiv[^>]*>/, ''))).toContain('no CSP meta tag')
  })

  it('catches an unlabelled control, and accepts a wrapping label', () => {
    expect(check(good().replace('</main>', '<input id="x" /></main>'))).toContain(
      'unlabelled <input> x',
    )
    expect(check(good().replace('</main>', '<label>X <select></select></label></main>'))).toEqual(
      [],
    )
  })

  it('catches off-site resources and inline scripts', () => {
    expect(
      check(good().replace('</head>', '<script src="https://cdn.example/x.js"></script></head>')),
    ).toContain('off-site <script> https://cdn.example/x.js')
    expect(check(good().replace('</head>', '<img src="//example.com/p.gif" /></head>'))).toContain(
      'off-site <img> //example.com/p.gif',
    )
    expect(check(good().replace('</head>', '<script>alert(1)</script></head>'))).toContain(
      'an inline executable <script>',
    )
  })

  it('counts gzipped JS against the limit', () => {
    const html = good().replace(
      '</head>',
      `<script type="module" src="${BASE}assets/big.js"></script></head>`,
    )
    let seed = 1
    const noise = Uint8Array.from(
      Array.from({ length: 64 * 1024 }, () => (seed = (seed * 16_807) % 2_147_483_647) % 256),
    )
    const errors = pageErrors(html, { ...context('ru', 'amount'), readAsset: () => noise })
    expect(errors.some((error) => error.includes('bytes of gzipped JS'))).toBe(true)
  })
})

describe('since gate', () => {
  const versions = { npm: '0.3.0', pypi: '0.3.0' }

  it('passes for the catalogue', () => {
    expect(sinceErrors(catalogue, versions)).toEqual([])
  })

  it('fails for an entry newer than package.json or pyproject.toml', () => {
    const test = { future: { since: { npm: '0.4.0', pypi: '0.3.0' } } }
    expect(sinceErrors({ ...catalogue, ...test }, versions)).toEqual([
      'future: since.npm 0.4.0 is newer than package.json 0.3.0',
    ])
    expect(sinceErrors({ py: { since: { npm: '0.1.0', pypi: '0.10.0' } } }, versions)).toEqual([
      'py: since.pypi 0.10.0 is newer than python/pyproject.toml 0.3.0',
    ])
  })

  it('compares versions numerically', () => {
    expect(compareVersions('0.10.0', '0.9.9')).toBe(1)
    expect(compareVersions('1.0.0', '1.0.0')).toBe(0)
    expect(compareVersions('0.2.0', '0.3.0')).toBe(-1)
  })
})
