// Writes the site's static pages: one per page and language, each with its own title,
// description, canonical URL and links to its translation, so search engines index every tool in
// both languages (ADR 0025). vite.config.mjs calls it before building; the output (site/.pages/)
// is not committed.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { BASE, EN_ERRORS, LANGS, PAGES, REPO, STRINGS, TOOLS, pagePath, pageUrl } from './i18n.mjs'
import { amountInWords } from '../src/words/index.ts'
import { devBlockHtml, devSectionHtml } from './src/devblock.ts'
import { GROUPS, groupCalls } from './src/requisites-view.ts'
import { catalogue } from './src/snippets.ts'
import { AMOUNT_DEFAULTS, VAT_RATES, amountCall } from './src/view.ts'

/** The Content Security Policy of every built page (docs/design/promo.md Q45). */
export const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; " +
  "connect-src 'none'; base-uri 'none'; form-action 'none'"

/** A search engine verification token is accepted only in this form (Q46). */
const TOKEN = /^[A-Za-z0-9_-]+$/

export const escape = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )

// JSON inside <script type="application/…">: `<` escaped so no text can close the element.
const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c')

// --- Labelled form controls -------------------------------------------------------------------

const hint = (id, text) =>
  text ? `\n          <span class="hint" id="${id}-hint">${escape(text)}</span>` : ''

/** A text field with its label and an optional hint linked by `aria-describedby`. */
export const textField = (id, label, value, { hint: hintText, inputmode, wide } = {}) => `
        <div class="field${wide ? ' wide' : ''}">
          <label for="${id}">${escape(label)}</label>
          <input id="${id}" type="text" value="${escape(value)}" autocomplete="off" spellcheck="false"${
            inputmode ? ` inputmode="${inputmode}"` : ''
          }${hintText ? ` aria-describedby="${id}-hint"` : ''} />${hint(id, hintText)}
        </div>`

/** A select with its label; `options` are `[value, text]` pairs. */
export const selectField = (id, label, value, options) => `
        <div class="field">
          <label for="${id}">${escape(label)}</label>
          <select id="${id}">${options
            .map(
              ([v, text]) =>
                `<option value="${escape(v)}"${v === value ? ' selected' : ''}>${escape(text)}</option>`,
            )
            .join('')}</select>
        </div>`

/** A checkbox with its label after it. */
export const checkField = (id, label, checked) => `
        <div class="check">
          <input id="${id}" type="checkbox"${checked ? ' checked' : ''} />
          <label for="${id}">${escape(label)}</label>
        </div>`

/** The result region: announced politely, with a copy button. */
const resultBox = (t, title, text) => `
      <section class="result" aria-labelledby="result-title">
        <h2 id="result-title">${escape(title)}</h2>
        <output id="result" for="amount" aria-live="polite">${escape(text)}</output>
        <button type="button" class="copy" data-copy="result">${escape(t.copy)}<span class="sr-only">: ${escape(title)}</span></button>
      </section>`

const how = (t, paragraphs, extra = '') => `
      <section aria-labelledby="how">
        <h2 id="how">${escape(t.howItWorks)}</h2>
${paragraphs.map((p) => `        <p>${escape(p)}</p>`).join('\n')}${extra}
      </section>`

// --- The requisites page ----------------------------------------------------------------------

/** Fields that take digits only get the numeric keyboard; a KPP may have Latin letters. */
const NUMERIC = new Set(['inn', 'ogrn', 'snils', 'bik', 'account', 'corr', 'oms', 'card'])

/** Fields with what a valid value says (`innInfo`, `ogrnInfo`, `kppInfo`) under them. */
const INFO = new Set(['inn', 'ogrn', 'kpp'])

/**
 * One requisite: its input, the status line it is described by (the hint, then «Верно» or the
 * error), the valid value with a copy button and, for INN, OGRN and KPP, what the value says. No
 * `value`: the fields start empty, and the page keeps no state (ADR 0025). The card field also
 * has a privacy note (Q14).
 */
const requisiteField = (t, id) => {
  const r = t.requisites
  const note = id === 'card'
  return `
        <div class="field wide">
          <label for="${id}-input">${escape(r.labels[id])}</label>
          <input id="${id}-input" type="text" autocomplete="off" spellcheck="false"${
            NUMERIC.has(id) ? ' inputmode="numeric"' : ''
          }${id === 'vin' ? ' autocapitalize="characters"' : ''} aria-describedby="${id}-status${
            note ? ` ${id}-note` : ''
          }" />${note ? `\n          <span class="hint" id="${id}-note">${escape(r.cardNote)}</span>` : ''}
          <output id="${id}-status" for="${id}-input" class="status" aria-live="polite">${escape(r.hints[id])}</output>
          <p class="value" id="${id}-box" hidden>
            <span>${escape(r.value)}:</span> <code id="${id}-value"></code>
            <button type="button" class="copy" data-copy="${id}-value">${escape(t.copy)}<span class="sr-only">: ${escape(r.labels[id])}</span></button>
          </p>${INFO.has(id) ? `\n          <dl class="info" id="${id}-info" hidden></dl>` : ''}
        </div>${id === 'vin' ? checkField('vin-check', r.vinCheck, false) : ''}`
}

/** The official FNS services for checking that an organization exists (Q11): plain links. */
const OFFICIAL = { egrul: 'https://egrul.nalog.ru/', pb: 'https://pb.nalog.ru/' }

function requisitesBody(t) {
  const r = t.requisites
  const sections = Object.entries(GROUPS)
    .map(
      ([group, fields]) => `
      <section id="${group}" class="requisite" aria-labelledby="${group}-title">
        <h2 id="${group}-title">${escape(r.sections[group])}</h2>
        <div class="form">${fields.map((field) => requisiteField(t, field)).join('')}
        </div>
      </section>`,
    )
    .join('')
  const official = `
        <p>${escape(r.official)} <a href="${OFFICIAL.egrul}" hreflang="ru">${escape(r.egrul)}</a>, <a href="${OFFICIAL.pb}" hreflang="ru">${escape(r.pb)}</a>.</p>`
  const groups = Object.keys(GROUPS).map((group) => ({
    id: `dev-${group}`,
    title: r.sections[group],
    uses: groupCalls(group, {}).map(({ id, call }) => ({ entry: catalogue[id], call })),
  }))
  const more = `
        <p>${escape(r.more)} <a href="${REPO}#${encodeURIComponent('проверка-реквизитов')}">${escape(r.moreLink)}</a></p>`
  return `${sections}${how(t, r.how, official)}${devSectionHtml(t.dev, t.copy, groups, more)}`
}

// --- Page bodies ------------------------------------------------------------------------------

const bodies = {
  index: requisitesBody,

  amount: (t) => {
    const a = t.amount
    const d = AMOUNT_DEFAULTS
    const { id, call } = amountCall(d)
    return `
      <div class="form">${textField('amount', a.amount, d.amount, {
        hint: a.amountHint,
        inputmode: 'decimal',
        wide: true,
      })}${selectField('currency', a.currency, d.currency, Object.entries(a.currencies))}${selectField(
        'minor',
        a.minor,
        d.minor,
        [
          ['digits', a.minorDigits],
          ['words', a.minorWords],
          ['none', a.minorNone],
        ],
      )}${selectField('rate', a.vatRate, d.rate, [
        ['', a.vatNone],
        ...VAT_RATES.map((rate) => [rate, `${rate} %`]),
        ['null', a.vatFree],
      ])}${selectField('vat', a.vatMode, d.vat, [
        ['included', a.vatIncluded],
        ['added', a.vatAdded],
      ])}${checkField('zeroMinor', a.zeroMinor, d.zeroMinor === '1')}${checkField(
        'capitalize',
        a.capitalize,
        d.capitalize === '1',
      )}
      </div>${resultBox(t, a.result, amountInWords(d.amount))}
      <p class="note">${escape(a.note)}</p>${how(t, a.how)}${devBlockHtml(t.dev, t.copy, catalogue[id], call)}`
  },
}

// --- The page shell ---------------------------------------------------------------------------

const verification = ({ google, yandex }) =>
  [
    TOKEN.test(google ?? '') && `<meta name="google-site-verification" content="${google}" />`,
    TOKEN.test(yandex ?? '') && `<meta name="yandex-verification" content="${yandex}" />`,
  ]
    .filter(Boolean)
    .map((tag) => `\n    ${tag}`)
    .join('')

function footer(t, { version, pyVersion, llms }) {
  const f = t.footer
  return `
    <footer>
      <p>
        <a href="${REPO}">${escape(f.repo)}</a> ·
        <a href="https://www.npmjs.com/package/russkit">npm i russkit@${escape(version)}</a> ·
        <a href="https://pypi.org/project/russkit/">pip install russkit==${escape(pyVersion)}</a>${
          llms ? ` ·\n        <a href="${BASE}llms.txt">${escape(f.llms)}</a>` : ''
        } ·
        <a href="${REPO}/blob/main/LICENSE">${escape(f.license)}</a>
      </p>
      <h2>${escape(f.more)}</h2>
      <ul>${f.libs
        .map(
          (lib) =>
            `\n        <li><a href="${lib.url}"><strong>${escape(lib.name)}</strong></a> — ${escape(lib.text)}</li>`,
        )
        .join('')}
      </ul>
    </footer>`
}

function page(lang, id, options) {
  const t = STRINGS[lang]
  const p = t.pages[id]
  const other = LANGS.find((l) => l !== lang)
  const url = pageUrl(lang, id)
  const up = '../'.repeat(pagePath(lang, id).split('/').length)
  const strings = json({
    lang,
    copied: t.copied,
    copyFailed: t.copyFailed,
    amount: { empty: t.amount.empty, invalid: t.amount.invalid, tooLarge: t.amount.tooLarge },
    ...(id === 'index' && {
      requisites: {
        hints: t.requisites.hints,
        valid: t.requisites.valid,
        notes: t.requisites.notes,
        info: t.requisites.info,
      },
    }),
    ...(lang === 'en' && { errors: EN_ERRORS }),
  })
  const jsonLd = json({
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: p.h1,
    description: p.description,
    url,
    inLanguage: lang,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any (runs in the browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'RUB' },
  })
  const script = id === 'index' ? 'requisites' : id
  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />${
      options.csp ? `\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />` : ''
    }
    <title>${escape(p.title)}</title>
    <meta name="description" content="${escape(p.description)}" />
    <link rel="canonical" href="${url}" />
${LANGS.map((l) => `    <link rel="alternate" hreflang="${l}" href="${pageUrl(l, id)}" />`).join('\n')}
    <link rel="alternate" hreflang="x-default" href="${pageUrl('ru', id)}" />
    <link rel="describedby" type="text/markdown" href="${BASE}llms.txt" />
    <link rel="icon" href="data:," />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="russkit" />
    <meta property="og:locale" content="${lang === 'ru' ? 'ru_RU' : 'en_US'}" />
    <meta property="og:title" content="${escape(p.title)}" />
    <meta property="og:description" content="${escape(p.description)}" />
    <meta property="og:url" content="${url}" />${lang === 'ru' && id === 'index' ? verification(options) : ''}
    <script type="application/ld+json">${jsonLd}</script>
    <script type="application/json" id="strings">${strings}</script>
    <script type="module" src="${up}src/${script}.ts"></script>
  </head>
  <body>
    <header>
      <a class="brand" href="${BASE}${pagePath(lang, 'index')}">russkit</a>
      <span class="tagline">${escape(t.tagline)}</span>
      <a class="lang" href="${BASE}${pagePath(other, id)}" hreflang="${other}" lang="${other}">${escape(t.otherLang)}</a>
    </header>
    <nav class="tabs" aria-label="${escape(t.tools)}">${TOOLS.map((tool) =>
      tool === id
        ? `<span aria-current="page">${escape(t.tabs[tool])}</span>`
        : `<a href="${BASE}${pagePath(lang, tool)}">${escape(t.tabs[tool])}</a>`,
    ).join('')}</nav>
    <main>
      <h1>${escape(p.h1)}</h1>
      <p class="lead">${escape(p.lead)}</p>${bodies[id](t, lang)}
      <p class="note">${escape(t.privacy)}</p>
      <p id="copy-status" class="sr-only" role="status"></p>
    </main>${footer(t, options)}
  </body>
</html>
`
}

/** The 404 page: both languages, absolute links (it is served at any depth). */
function notFound(options) {
  const [ru, en] = LANGS.map((lang) => STRINGS[lang])
  return `<!doctype html>
<html lang="ru">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />${
      options.csp ? `\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />` : ''
    }
    <title>${escape(ru.notFound.title)} · ${escape(en.notFound.title)} · russkit</title>
    <meta name="robots" content="noindex" />
    <link rel="icon" href="data:," />
    <link rel="stylesheet" href="../src/style.css" />
  </head>
  <body>
    <header>
      <a class="brand" href="${BASE}">russkit</a>
    </header>
    <main>
      <h1>${escape(ru.notFound.title)} <span lang="en">· ${escape(en.notFound.title)}</span></h1>
      <p>${escape(ru.notFound.text)} <a href="${BASE}">${escape(ru.notFound.home)}</a></p>
      <p lang="en">${escape(en.notFound.text)} <a href="${BASE}en/">${escape(en.notFound.home)}</a></p>
    </main>
  </body>
</html>
`
}

/**
 * Every page's HTML by its path below BASE (`index.html`, `en/summa-propisyu/index.html`,
 * `404.html`). Options: `version` and `pyVersion` (footer), `llms` (the llms.txt copy exists),
 * `csp` (built pages only: the dev server injects inline styles and a websocket), `google` and
 * `yandex` (verification tokens).
 */
export function renderPages(options) {
  const pages = {}
  for (const lang of LANGS)
    for (const id of Object.keys(PAGES))
      pages[`${pagePath(lang, id)}index.html`] = page(lang, id, options)
  pages['404.html'] = notFound(options)
  return pages
}

/** Writes every page into `dir` and returns their paths, for Vite's build input. */
export function writePages(dir, options) {
  rmSync(dir, { recursive: true, force: true })
  const inputs = {}
  for (const [path, html] of Object.entries(renderPages(options))) {
    mkdirSync(dirname(`${dir}/${path}`), { recursive: true })
    writeFileSync(`${dir}/${path}`, html)
    inputs[path] = `${dir}/${path}`
  }
  return inputs
}

/** sitemap.xml with every page and its translations. */
export function sitemap() {
  const entries = LANGS.flatMap((lang) =>
    Object.keys(PAGES).map(
      (id) => `  <url>
    <loc>${pageUrl(lang, id)}</loc>
${LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${pageUrl(l, id)}" />`).join('\n')}
    <xhtml:link rel="alternate" hreflang="x-default" href="${pageUrl('ru', id)}" />
  </url>`,
    ),
  )
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`
}
