// Markdown for the docs pages and the articles (docs/design/promo.md Q5, Q30–Q32): `marked` at
// build time only, so no Markdown code reaches the browser. Heading ids follow GitHub
// (scripts/slug.mjs), code blocks stay plain `<pre><code class="language-…">` (no highlighter, no
// JS) and tables sit in a focusable region that scrolls horizontally.
import { Marked } from 'marked'
import { createSlugger } from '../scripts/slug.mjs'
import { BASE, REPO } from './i18n.mjs'

const BADGE = /^\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)\s*$/

/** The heading of the Python README section the docs page leaves out (maintainer notes). */
export const MAINTAINER_HEADING = 'Для мейнтейнеров'

/** The heading of each README's English section. */
export const ENGLISH_HEADING = 'English'

const FENCE = /^(```|~~~)/

/** The README's lines with each line's heading level and text (outside code fences). */
function lines(markdown) {
  let fenced = false
  return markdown.split('\n').map((line) => {
    if (FENCE.test(line)) fenced = !fenced
    const m = fenced ? null : /^(#{1,6}) +(.+?) *#* *$/.exec(line)
    return { line, level: m?.[1]?.length ?? 0, heading: m?.[2] ?? '' }
  })
}

/**
 * A README ready for its docs page: without the H1 (the page has its own), the badge lines and the
 * «Для мейнтейнеров» section (up to the next heading of the same or a higher level).
 */
export function stripReadme(markdown) {
  const out = []
  let skip = 0
  for (const { line, level, heading } of lines(markdown)) {
    if (skip && level && level <= skip) skip = 0
    if (skip) continue
    if (level === 1) continue
    if (level && heading === MAINTAINER_HEADING) {
      skip = level
      continue
    }
    if (BADGE.test(line)) continue
    out.push(line)
  }
  return out.join('\n').replace(/^\n+/, '')
}

/**
 * Splits a README at its English section: `ru` is everything before the `---` rule and the
 * `### English` heading, `en` the section's body.
 */
export function splitEnglish(markdown) {
  const all = lines(markdown)
  const at = all.findIndex(({ level, heading }) => level && heading === ENGLISH_HEADING)
  if (at < 0) return { ru: markdown, en: '' }
  let end = at
  while (end > 0 && /^\s*(---+)?\s*$/.test(all[end - 1]?.line ?? '')) end--
  const text = (from, to) =>
    all
      .slice(from, to)
      .map(({ line }) => line)
      .join('\n')
      .trim()
  return { ru: text(0, end), en: text(at + 1) }
}

/**
 * A link target of `source` (`README.md` or `python/README.md`) for the site. `./python/README.md`
 * becomes the Python docs page of `lang` (`../README.md` from the Python README the TypeScript
 * one), any other relative path a GitHub URL (`tree` for a directory ending in `/`, else `blob`); anchors and absolute URLs stay as they are.
 */
export function rewriteLink(href, source, lang = 'ru') {
  if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(href)) return href
  const [path = '', hash = ''] = href.split(/(?=#)/)
  const dir = source.includes('/') ? source.slice(0, source.lastIndexOf('/') + 1) : ''
  const parts = []
  for (const part of `${dir}${path}`.split('/'))
    if (part === '..') parts.pop()
    else if (part && part !== '.') parts.push(part)
  const resolved = parts.join('/')
  const docs = { 'README.md': 'docs/', 'python/README.md': 'docs/python/' }[resolved]
  if (docs) return `${BASE}${lang === 'ru' ? '' : `${lang}/`}${docs}${hash}`
  const tree = resolved === '' || path.endsWith('/')
  return `${REPO}/${tree ? 'tree' : 'blob'}/main/${resolved}${hash}`
}

const escape = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )

/**
 * Renders Markdown to HTML. Options: `source` and `lang` for link rewriting (`source` unset leaves
 * links alone), `slugger` to share heading ids between parts of one page, `tableLabel` for the
 * scrollable table regions. Returns the HTML and the H2s (`{ id, text }`) for a table of contents.
 */
export function renderMarkdown(markdown, options = {}) {
  const { source, lang = 'ru', slugger = createSlugger(), tableLabel = 'Table' } = options
  const toc = []
  const marked = new Marked({
    gfm: true,
    walkTokens(token) {
      if (source && token.type === 'link') token.href = rewriteLink(token.href, source, lang)
    },
    renderer: {
      heading({ tokens, depth, text }) {
        const id = slugger(text)
        const inner = this.parser.parseInline(tokens)
        if (depth === 2) toc.push({ id, html: inner })
        return `<h${depth} id="${escape(id)}">${inner}</h${depth}>\n`
      },
      table(token) {
        // The default renderer, wrapped: a keyboard-focusable region that scrolls sideways.
        const html = Object.getPrototypeOf(this).table.call(this, token)
        return `<div class="table" role="region" tabindex="0" aria-label="${escape(tableLabel)}">\n${html}</div>\n`
      },
    },
  })
  return { html: marked.parse(markdown, { async: false }), toc }
}
