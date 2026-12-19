// The maintainer's articles (docs/design/promo.md Q32): `site/articles/<lang>/<slug>.md`, each
// with a front matter block of `key: value` lines. pages.mjs renders them to
// `/russkit/[en/]articles/<slug>/`; scripts/check-site.mjs checks the built pages. No
// dependencies, so the site check can read the list without the Markdown renderer.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { BASE, LANGS, ORIGIN } from './i18n.mjs'

/** The directory the site build reads. */
export const ARTICLES_DIR = fileURLToPath(new URL('articles', import.meta.url))

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
const KEYS = new Set(['title', 'description', 'date', 'translation'])

/** The path below BASE of a language's article index (`''` slug) or of one article. */
export const articlePath = (lang, slug = '') =>
  `${lang === 'ru' ? '' : `${lang}/`}articles/${slug ? `${slug}/` : ''}`

/** The absolute URL of an article index or an article. */
export const articleUrl = (lang, slug) => `${ORIGIN}${BASE}${articlePath(lang, slug)}`

/**
 * Splits an article into its front matter and its Markdown body. Values may be wrapped in single
 * or double quotes; `#` starts no comment. Throws on a missing block, an unknown key or a bad line.
 */
export function parseFrontMatter(source, where = 'article') {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source)
  if (!m) throw new Error(`${where}: no front matter (a block between two --- lines)`)
  const data = {}
  for (const line of (m[1] ?? '').split(/\r?\n/)) {
    if (!line.trim()) continue
    const kv = /^([a-z]+):\s*(.*?)\s*$/.exec(line)
    if (!kv) throw new Error(`${where}: bad front matter line ${JSON.stringify(line)}`)
    const [, key = '', raw = ''] = kv
    if (!KEYS.has(key)) throw new Error(`${where}: unknown front matter key ${key}`)
    data[key] = /^(["']).*\1$/.test(raw) ? raw.slice(1, -1) : raw
  }
  return { data, body: source.slice(m[0].length) }
}

/**
 * Every article in `dir`, by language, sorted newest first. Throws (failing the build) on a missing
 * `title`, `description` or `date`, a date that is not ISO `YYYY-MM-DD`, a bad slug or a
 * `translation` with no article of that slug in the other language.
 *
 * @returns {Record<string, { lang: string, slug: string, title: string, description: string,
 *   date: string, translation?: string, body: string }[]>}
 */
export function loadArticles(dir = ARTICLES_DIR) {
  const articles = Object.fromEntries(LANGS.map((lang) => [lang, []]))
  for (const lang of LANGS) {
    const langDir = `${dir}/${lang}`
    if (!existsSync(langDir)) continue
    for (const file of readdirSync(langDir).toSorted()) {
      if (!file.endsWith('.md')) continue
      const slug = file.slice(0, -3)
      const where = `site/articles/${lang}/${file}`
      if (!SLUG.test(slug)) throw new Error(`${where}: the slug must be lower-case a-z, 0-9 and -`)
      const { data, body } = parseFrontMatter(readFileSync(`${langDir}/${file}`, 'utf8'), where)
      for (const key of ['title', 'description', 'date'])
        if (!data[key]) throw new Error(`${where}: front matter has no ${key}`)
      if (!DATE.test(data.date) || Number.isNaN(Date.parse(data.date)))
        throw new Error(`${where}: date ${data.date} is not an ISO date (YYYY-MM-DD)`)
      articles[lang].push({ lang, slug, ...data, body })
    }
    articles[lang].sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
  }
  for (const lang of LANGS)
    for (const article of articles[lang]) {
      if (!article.translation) continue
      const other = LANGS.find((l) => l !== lang)
      if (!articles[other].some((a) => a.slug === article.translation))
        throw new Error(
          `site/articles/${lang}/${article.slug}.md: translation ${article.translation} has no site/articles/${other}/${article.translation}.md`,
        )
    }
  return articles
}

/**
 * An article's alternates by hreflang: itself, plus its translation and `x-default` (the Russian
 * version) when `translation` is set.
 */
export function articleAlternates(article) {
  if (!article.translation) return {}
  const other = LANGS.find((l) => l !== article.lang)
  const urls = {
    [article.lang]: articleUrl(article.lang, article.slug),
    [other]: articleUrl(other, article.translation),
  }
  return { ...urls, 'x-default': urls.ru }
}
