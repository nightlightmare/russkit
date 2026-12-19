// Writes the site's static pages: one per page and language, each with its own title,
// description, canonical URL and links to its translation, so search engines index every tool in
// both languages (ADR 0025). vite.config.mjs calls it before building; the output (site/.pages/)
// is not committed.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { BASE, EN_ERRORS, LANGS, PAGES, REPO, STRINGS, TOOLS, pagePath, pageUrl } from './i18n.mjs'
import { amountInWords } from '../src/words/index.ts'
import { devBlockHtml } from './src/devblock.ts'
import { catalogue } from './src/snippets.ts'
import { units } from '../src/plural/index.ts'
import {
  PLURAL_DEFAULTS,
  PRESETS,
  formsOf,
  parseNumber,
  pluralResults,
  pluralUses,
  presetOf,
} from './src/plural-view.ts'
import { NAME_EXAMPLE, genderView, nameRows, nameUses } from './src/names-view.ts'
import { PHONE_EXAMPLE, STYLES, phoneUses, phoneView } from './src/phone-view.ts'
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

/**
 * A text field with its label and an optional hint, linked by `aria-describedby` together with
 * the ids in `describedby` (the page's problem message).
 */
export const textField = (
  id,
  label,
  value,
  { hint: hintText, inputmode, wide, type = 'text', describedby } = {},
) => {
  const described = [hintText && `${id}-hint`, describedby].filter(Boolean).join(' ')
  return `
        <div class="field${wide ? ' wide' : ''}">
          <label for="${id}">${escape(label)}</label>
          <input id="${id}" type="${type}" value="${escape(value)}" autocomplete="off" spellcheck="false"${
            inputmode ? ` inputmode="${inputmode}"` : ''
          }${described ? ` aria-describedby="${described}"` : ''} />${hint(id, hintText)}
        </div>`
}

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

/**
 * Several results, each labelled and with a copy button, in one `aria-live` region that also
 * holds the `#problem` message. Rows: `{ id, label, value, code, hidden }`; a `code` label is
 * shown as code, a `hidden` row (its id + `-row`) is shown by the page script when it applies.
 */
const outputList = (t, title, rows, problem = '') => `
      <section class="result" aria-labelledby="result-title">
        <h2 id="result-title">${escape(title)}</h2>
        <div aria-live="polite">
          <p id="problem" class="problem">${escape(problem)}</p>
          <dl class="outputs">${rows
            .map(
              ({ id, label, value, code, hidden }) => `
            <div id="${id}-row"${hidden ? ' hidden' : ''}>
              <dt>${code ? `<code>${escape(label)}</code>` : escape(label)}</dt>
              <dd><span id="${id}">${escape(value)}</span> <button type="button" class="copy" data-copy="${id}">${escape(t.copy)}<span class="sr-only">: ${escape(label)}</span></button></dd>
            </div>`,
            )
            .join('')}
          </dl>
        </div>
      </section>`

const how = (t, paragraphs) => `
      <section aria-labelledby="how">
        <h2 id="how">${escape(t.howItWorks)}</h2>
${paragraphs.map((p) => `        <p>${escape(p)}</p>`).join('\n')}
      </section>`

// --- Page bodies ------------------------------------------------------------------------------

const bodies = {
  index: (t, lang) => `
      <h2>${escape(t.tools)}</h2>
      <ul class="tools">${TOOLS.map(
        (tool) =>
          `\n        <li><a href="${BASE}${pagePath(lang, tool)}">${escape(t.tabs[tool])}</a> — ${escape(t.hub.items[tool])}</li>`,
      ).join('')}
      </ul>
      <p class="note">${escape(t.hub.soon)}</p>`,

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
      <p class="note">${escape(a.note)}</p>${how(t, a.how)}${devBlockHtml(t.dev, t.copy, [{ entry: catalogue[id], call }])}`
  },

  plural: (t) => {
    const p = t.plural
    const d = PLURAL_DEFAULTS
    const forms = formsOf(d)
    const n = parseNumber(d.n)
    const results = pluralResults(n, forms)
    return `
      <div class="form">${textField('n', p.number, d.n, {
        hint: p.numberHint,
        describedby: 'problem',
      })}${selectField('preset', p.preset, presetOf(forms), [
        ['', p.presetNone],
        ...PRESETS.map((key) => [key, units[key].join(', ')]),
      ])}
        <fieldset class="wide">
          <legend>${escape(p.forms)}</legend>
          <div class="form-row">${textField('one', p.one, d.one)}${textField('few', p.few, d.few)}${textField(
            'many',
            p.many,
            d.many,
          )}
          </div>
        </fieldset>
      </div>${outputList(t, p.result, [
        { id: 'out-pluralize', label: 'pluralize(n, forms)', code: true, value: results[0] },
        {
          id: 'out-format',
          label: 'pluralize(n, forms, { format: true })',
          code: true,
          value: results[1],
        },
        { id: 'out-plural', label: 'plural(n, forms)', code: true, value: results[2] },
      ])}${how(t, p.how)}${devBlockHtml(t.dev, t.copy, pluralUses(n, forms))}`
  },

  // No URL or storage state: a phone number is personal data (ADR 0025).
  phone: (t) => {
    const p = t.phone
    const v = phoneView(PHONE_EXAMPLE)
    return `
      <div class="form">${textField('phone', p.parse, PHONE_EXAMPLE, {
        hint: p.parseHint,
        type: 'tel',
        inputmode: 'tel',
        describedby: 'problem',
      })}
      </div>${outputList(t, p.result, [
        { id: 'out-e164', label: p.e164, value: v.e164 },
        { id: 'out-type', label: p.type, value: p.types[v.type] },
        { id: 'out-country', label: p.country, value: p.countries[v.country] },
        ...STYLES.filter((style) => style !== 'e164').map((style) => ({
          id: `out-${style}`,
          label: p[style],
          value: v.formats[style],
        })),
        { id: 'out-region', label: p.region, value: '', hidden: true },
      ])}
      <h2 id="typed-title">${escape(p.typedTitle)}</h2>
      <div class="form">${textField('typed', p.typed, '', {
        hint: p.typedHint,
        type: 'tel',
        inputmode: 'tel',
        describedby: 'typed-status',
      })}
        <p id="typed-status" class="hint" aria-live="polite"></p>
      </div>${how(t, p.how)}${devBlockHtml(t.dev, t.copy, phoneUses(PHONE_EXAMPLE, ''))}`
  },

  // No URL or storage state: a name is personal data (ADR 0025).
  names: (t) => {
    const p = t.names
    const d = NAME_EXAMPLE
    const rows = nameRows(d, 'auto')
    const g = genderView(d, 'auto')
    return `
      <div class="form">${textField('last', p.last, d.last)}${textField(
        'first',
        p.first,
        d.first,
      )}${textField('middle', p.middle, d.middle)}${selectField('gender', p.gender, 'auto', [
        ['auto', p.genderAuto],
        ['m', p.genderMale],
        ['f', p.genderFemale],
      ])}
      </div>
      <p id="gender-status" class="status" aria-live="polite">${escape(
        `${p.detected}: ${g.gender === 'f' ? p.female : p.male}`,
      )}</p>
      <table class="cases">
        <caption>${escape(p.caption)}</caption>
        <thead>
          <tr><th scope="col">${escape(p.caseHead)}</th><th scope="col">${escape(p.nameHead)}</th><th scope="col"><span class="sr-only">${escape(p.copyHead)}</span></th></tr>
        </thead>
        <tbody>${rows
          .map(
            (row) => `
          <tr>
            <th scope="row">${escape(p.cases[row.case])}</th>
            <td id="case-${row.case}">${escape(row.text)}</td>
            <td><button type="button" class="copy" data-copy="case-${row.case}">${escape(t.copy)}<span class="sr-only">: ${escape(p.cases[row.case])}</span></button></td>
          </tr>`,
          )
          .join('')}
        </tbody>
      </table>
      <p class="note">${escape(p.note)}</p>${how(t, p.how)}${devBlockHtml(
        t.dev,
        t.copy,
        nameUses(d, 'auto'),
      )}`
  },
}

/** The strings a page's script needs besides the shared ones (site/src/dom.ts `Strings`). */
const scriptStrings = {
  amount: (t) => ({
    amount: { empty: t.amount.empty, invalid: t.amount.invalid, tooLarge: t.amount.tooLarge },
  }),
  plural: (t) => ({ plural: { empty: t.plural.empty, invalid: t.plural.invalid } }),
  phone: (t) => {
    const p = t.phone
    return {
      phone: {
        empty: p.empty,
        notFound: p.notFound,
        types: p.types,
        countries: p.countries,
        regionUnknown: p.regionUnknown,
        typedStatus: p.typedStatus,
        complete: p.complete,
      },
    }
  },
  names: (t) => {
    const p = t.names
    return {
      names: {
        detected: p.detected,
        chosen: p.chosen,
        male: p.male,
        female: p.female,
        undetermined: p.undetermined,
        empty: p.empty,
      },
    }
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
    ...scriptStrings[id]?.(t),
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
  const script = id === 'index' ? 'main' : id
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
