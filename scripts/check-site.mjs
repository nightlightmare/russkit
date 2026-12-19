// Checks the built site (site/dist) for the static guarantees of docs/design/promo.md Q43: every
// page with its SEO tags, labelled controls, no off-site resources, the CSP, the sitemap, the
// llms.txt copies, a JS ceiling per page and the `since` gate of the snippet catalogue. For the
// docs pages and articles (Q30–Q32) it also checks that every in-page `#anchor` link has its
// target, and that each article and article index is built and in the sitemap. No
// dependencies: the HTML is read with regular expressions, as the generator writes it.
//
//   pnpm site:build && pnpm site:check
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const root = fileURLToPath(new URL('..', import.meta.url))

/** Gzipped JavaScript allowed per page, in bytes. */
export const JS_LIMIT = 30 * 1024

/** `-1`, `0` or `1` as version `a` is older, equal or newer than `b` (`x.y.z`, numeric parts). */
export function compareVersions(a, b) {
  const pa = a.split(/[.+-]/).map(Number)
  const pb = b.split(/[.+-]/).map(Number)
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] || 0) - (pb[i] || 0)
    if (d) return Math.sign(d)
  }
  return 0
}

/**
 * The `since` gate (ADR 0025): every catalogue entry must be in the released npm and PyPI
 * versions, so the site never advertises a function `npm i` or `pip install` does not provide.
 */
export function sinceErrors(catalogue, versions) {
  const errors = []
  for (const [id, entry] of Object.entries(catalogue)) {
    if (compareVersions(entry.since.npm, versions.npm) > 0)
      errors.push(`${id}: since.npm ${entry.since.npm} is newer than package.json ${versions.npm}`)
    if (compareVersions(entry.since.pypi, versions.pypi) > 0)
      errors.push(
        `${id}: since.pypi ${entry.since.pypi} is newer than python/pyproject.toml ${versions.pypi}`,
      )
  }
  return errors
}

const unescapeHtml = (text) =>
  text.replace(
    /&(amp|lt|gt|quot|#39);/g,
    (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[e],
  )

const attr = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1]
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'g')) ?? []
const meta = (html, key, value) => tags(html, 'meta').find((tag) => attr(tag, key) === value)

/** The problems of one built page; `url` is its canonical URL, `alternates` by hreflang. */
export function pageErrors(html, { lang, url, alternates, origin, base, readAsset }) {
  const errors = []
  const h1 = html.match(/<h1\b/g)?.length ?? 0
  if (h1 !== 1) errors.push(`${h1} <h1> elements`)
  if (attr(tags(html, 'html')[0] ?? '', 'lang') !== lang) errors.push(`<html lang> is not ${lang}`)
  if (!/<title>[^<]+<\/title>/.test(html)) errors.push('no <title>')
  if (!attr(meta(html, 'name', 'description') ?? '', 'content')) errors.push('no description')
  for (const og of ['og:title', 'og:description', 'og:url', 'og:type'])
    if (!attr(meta(html, 'property', og) ?? '', 'content')) errors.push(`no ${og}`)
  if (attr(meta(html, 'property', 'og:url') ?? '', 'content') !== url)
    errors.push('og:url is not the page')
  const links = tags(html, 'link')
  const canonical = links.find((tag) => attr(tag, 'rel') === 'canonical')
  if (attr(canonical ?? '', 'href') !== url) errors.push('the canonical URL is not the page')
  for (const [hreflang, href] of Object.entries(alternates)) {
    const link = links.find(
      (tag) => attr(tag, 'rel') === 'alternate' && attr(tag, 'hreflang') === hreflang,
    )
    if (attr(link ?? '', 'href') !== href) errors.push(`hreflang ${hreflang} is not ${href}`)
  }
  if (!meta(html, 'http-equiv', 'Content-Security-Policy')) errors.push('no CSP meta tag')

  // Ids are unique, and every in-page link (`href="#…"`) points at one of them.
  const ids = new Set()
  for (const match of html.matchAll(/<[a-z][a-z0-9]*\b[^>]*?\sid="([^"]*)"/g)) {
    const id = unescapeHtml(match[1] ?? '')
    if (ids.has(id)) errors.push(`duplicate id ${id}`)
    ids.add(id)
  }
  for (const match of html.matchAll(/<a\b[^>]*?\shref="#([^"]*)"/g)) {
    const raw = unescapeHtml(match[1] ?? '')
    let id = raw
    try {
      id = decodeURIComponent(raw)
    } catch {}
    if (!ids.has(id)) errors.push(`the link #${raw} has no target on the page`)
  }

  // Every control has a <label for> or sits inside a <label>.
  const labelled = new Set(tags(html, 'label').map((tag) => attr(tag, 'for')))
  for (const match of html.matchAll(/<(input|select|textarea)\b[^>]*>/g)) {
    if (attr(match[0], 'type') === 'hidden') continue
    const id = attr(match[0], 'id')
    const before = html.slice(0, match.index)
    const inLabel = before.lastIndexOf('<label') > before.lastIndexOf('</label>')
    if (!inLabel && !(id && labelled.has(id))) errors.push(`unlabelled <${match[1]}> ${id ?? ''}`)
  }

  // Scripts, styles and images come from this site only; executable scripts are files.
  const local = []
  for (const [name, key] of [
    ['script', 'src'],
    ['link', 'href'],
    ['img', 'src'],
  ])
    for (const tag of tags(html, name)) {
      const value = attr(tag, key)
      if (!value) {
        if (name === 'script' && !/type="application\/(ld\+)?json"/.test(tag))
          errors.push('an inline executable <script>')
        continue
      }
      if (/^(data:|#)/.test(value)) continue
      if (/^([a-z]+:)?\/\//i.test(value) && !value.startsWith(origin + base))
        errors.push(`off-site <${name}> ${value}`)
      if (name === 'script' || (name === 'link' && attr(tag, 'rel') === 'modulepreload'))
        local.push(value)
    }
  const js = local
    .filter((src) => src.startsWith(base) && src.endsWith('.js'))
    .reduce((total, src) => total + gzipSync(readAsset(src.slice(base.length))).length, 0)
  if (js > JS_LIMIT) errors.push(`${js} bytes of gzipped JS (limit ${JS_LIMIT})`)
  return errors
}

async function main() {
  const { BASE, LANGS, ORIGIN, PAGES, pagePath, pageUrl } = await import('../site/i18n.mjs')
  const { articleAlternates, articlePath, articleUrl, loadArticles } =
    await import('../site/articles.mjs')
  const articles = loadArticles()
  // The article pages and indexes, with their alternates (a pair only when both exist).
  const both = LANGS.every((lang) => articles[lang].length)
  const extra = LANGS.flatMap((lang) =>
    articles[lang].length
      ? [
          {
            lang,
            path: articlePath(lang),
            url: articleUrl(lang),
            alternates: both
              ? {
                  ...Object.fromEntries(LANGS.map((l) => [l, articleUrl(l)])),
                  'x-default': articleUrl('ru'),
                }
              : {},
          },
          ...articles[lang].map((article) => ({
            lang,
            path: articlePath(lang, article.slug),
            url: articleUrl(lang, article.slug),
            alternates: articleAlternates(article),
          })),
        ]
      : [],
  )
  const { catalogue } = await import('../site/src/snippets.ts')
  const dist = `${root}site/dist/`
  const read = (path) => readFileSync(dist + path)
  const errors = []
  const fail = (where, problems) => errors.push(...problems.map((p) => `${where}: ${p}`))

  if (!existsSync(dist)) fail('site/dist', ['missing; run pnpm site:build first'])
  else {
    for (const lang of LANGS)
      for (const id of Object.keys(PAGES)) {
        const path = `${pagePath(lang, id)}index.html`
        if (!existsSync(dist + path)) {
          fail(path, ['missing'])
          continue
        }
        const alternates = Object.fromEntries([
          ...LANGS.map((l) => [l, pageUrl(l, id)]),
          ['x-default', pageUrl('ru', id)],
        ])
        fail(
          path,
          pageErrors(read(path).toString(), {
            lang,
            url: pageUrl(lang, id),
            alternates,
            origin: ORIGIN,
            base: BASE,
            readAsset: read,
          }),
        )
      }

    for (const lang of LANGS)
      if (!articles[lang].length && existsSync(`${dist}${articlePath(lang)}index.html`))
        fail(articlePath(lang), ['an article index with no articles'])
    for (const { lang, path, url, alternates } of extra) {
      const file = `${path}index.html`
      if (!existsSync(dist + file)) fail(file, ['missing'])
      else
        fail(
          file,
          pageErrors(read(file).toString(), {
            lang,
            url,
            alternates,
            origin: ORIGIN,
            base: BASE,
            readAsset: read,
          }),
        )
    }

    if (!existsSync(`${dist}404.html`)) fail('404.html', ['missing'])
    if (existsSync(`${dist}robots.txt`))
      fail('robots.txt', ['must not exist: a project site cannot serve the host root (ADR 0025)'])

    if (!existsSync(`${dist}sitemap.xml`)) fail('sitemap.xml', ['missing'])
    else {
      const xml = read('sitemap.xml').toString()
      for (const lang of LANGS)
        for (const id of Object.keys(PAGES)) {
          const entry = xml
            .split('<url>')
            .find((block) => block.includes(`<loc>${pageUrl(lang, id)}</loc>`))
          if (!entry) fail('sitemap.xml', [`no <loc> for ${pageUrl(lang, id)}`])
          else
            for (const l of LANGS)
              if (!entry.includes(`hreflang="${l}" href="${pageUrl(l, id)}"`))
                fail('sitemap.xml', [`${pageUrl(lang, id)} has no ${l} alternate`])
        }
      for (const { url, alternates } of extra) {
        const entry = xml.split('<url>').find((block) => block.includes(`<loc>${url}</loc>`))
        if (!entry) fail('sitemap.xml', [`no <loc> for ${url}`])
        else
          for (const [l, href] of Object.entries(alternates))
            if (!entry.includes(`hreflang="${l}" href="${href}"`))
              fail('sitemap.xml', [`${url} has no ${l} alternate`])
      }
    }

    for (const name of ['llms.txt', 'llms-full.txt'])
      if (
        existsSync(root + name) &&
        !(existsSync(dist + name) && read(name).equals(readFileSync(root + name)))
      )
        fail(name, ['the site copy is missing or differs from the repo root file'])
  }

  const versions = {
    npm: JSON.parse(readFileSync(`${root}package.json`, 'utf8')).version,
    pypi: /^version = "([^"]+)"/m.exec(readFileSync(`${root}python/pyproject.toml`, 'utf8'))[1],
  }
  fail('site/src/snippets.ts', sinceErrors(catalogue, versions))

  if (errors.length) {
    console.error(`site:check failed:\n${errors.map((e) => `  ${e}`).join('\n')}`)
    process.exit(1)
  }
  console.log(
    `site:check: ${LANGS.length * Object.keys(PAGES).length + extra.length} pages, 404, sitemap and the since gate are fine`,
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
