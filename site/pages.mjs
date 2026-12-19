// Writes the site's static pages: one per page and language, each with its own title,
// description, canonical URL and links to its translation, so search engines index every tool in
// both languages (ADR 0025). The docs pages render the READMEs and the articles their Markdown
// (site/markdown.mjs), both at build time with no JavaScript on the page. vite.config.mjs calls it before building; the output (site/.pages/)
// is not committed.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { createSlugger } from '../scripts/slug.mjs'
import { amountInWords } from '../src/words/index.ts'
import { articleAlternates, articlePath, articleUrl, loadArticles } from './articles.mjs'
import {
  BASE,
  DOCS,
  EN_ERRORS,
  LANGS,
  ORIGIN,
  PAGES,
  REPO,
  STRINGS,
  TOOLS,
  pagePath,
  pageUrl,
} from './i18n.mjs'
import { ENGLISH_HEADING, renderMarkdown, splitEnglish, stripReadme } from './markdown.mjs'
import { devBlockHtml, devSectionHtml } from './src/devblock.ts'
import { GROUPS, groupCalls } from './src/requisites-view.ts'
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

const how = (t, paragraphs, extra = '') => `
      <section aria-labelledby="how">
        <h2 id="how">${escape(t.howItWorks)}</h2>
${paragraphs.map((p) => `        <p>${escape(p)}</p>`).join('\n')}${extra}
      </section>`

/** The developer block links to the Russian docs pages, the only ones with every heading. */
const DOCS_LINKS = {
  ts: `${BASE}${pagePath('ru', 'docs')}`,
  py: `${BASE}${pagePath('ru', 'docsPython')}`,
}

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
        <p>${escape(r.more)} <a href="${DOCS_LINKS.ts}#${encodeURIComponent('проверка-реквизитов')}">${escape(r.moreLink)}</a></p>`
  return `${sections}${how(t, r.how, official)}${devSectionHtml(t.dev, t.copy, groups, DOCS_LINKS, more)}`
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
      <p class="note">${escape(a.note)}</p>${how(t, a.how)}${devBlockHtml(t.dev, t.copy, catalogue[id], call, DOCS_LINKS)}`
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
      ])}${how(t, p.how)}${devSectionHtml(t.dev, t.copy, [{ id: 'code', uses: pluralUses(n, forms) }], DOCS_LINKS)}`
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
      </div>${how(t, p.how)}${devSectionHtml(t.dev, t.copy, [{ id: 'code', uses: phoneUses(PHONE_EXAMPLE, '') }], DOCS_LINKS)}`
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
      <p class="note">${escape(p.note)}</p>${how(t, p.how)}${devSectionHtml(
        t.dev,
        t.copy,
        [{ id: 'code', uses: nameUses(d, 'auto') }],
        DOCS_LINKS,
      )}`
  },
}

/** The strings a page's script needs besides the shared ones (site/src/dom.ts `Strings`). */
const scriptStrings = {
  index: (t) => ({
    requisites: {
      hints: t.requisites.hints,
      valid: t.requisites.valid,
      notes: t.requisites.notes,
      info: t.requisites.info,
    },
  }),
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

// --- The page shell ---------------------------------------------------------------------------

const AUTHOR = {
  '@type': 'Person',
  name: 'nightlightmare',
  url: 'https://github.com/nightlightmare',
}

/** The tab bar: the tools, the docs, and the articles when the language has any. */
function nav(t, lang, current, articles) {
  const tabs = [
    ...TOOLS.map((tool) => [tool, `${BASE}${pagePath(lang, tool)}`]),
    ['docs', `${BASE}${pagePath(lang, 'docs')}`],
    ...(articles[lang]?.length ? [['articles', `${BASE}${articlePath(lang)}`]] : []),
  ]
  return `
    <nav class="tabs" aria-label="${escape(t.nav)}">${tabs
      .map(([tab, href]) =>
        tab === current
          ? `<span aria-current="page">${escape(t.tabs[tab])}</span>`
          : `<a href="${href}">${escape(t.tabs[tab])}</a>`,
      )
      .join('')}</nav>`
}

/**
 * One page. `path` is its path below BASE, `alternates` its URLs by hreflang (none for a page
 * without a translation), `other` the target of the language link, `assets` the scripts or the
 * stylesheet, `current` the tab to mark, `main` the content of <main> after the H1.
 */
function shell(lang, page, options) {
  const t = STRINGS[lang]
  const other = LANGS.find((l) => l !== lang)
  const url = `${ORIGIN}${BASE}${page.path}`
  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />${
      options.csp ? `\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />` : ''
    }
    <title>${escape(page.title)}</title>
    <meta name="description" content="${escape(page.description)}" />
    <link rel="canonical" href="${url}" />
${Object.entries(page.alternates)
  .map(([l, href]) => `    <link rel="alternate" hreflang="${l}" href="${href}" />\n`)
  .join('')}    <link rel="describedby" type="text/markdown" href="${BASE}llms.txt" />
    <link rel="icon" href="data:," />
    <meta property="og:type" content="${page.ogType ?? 'website'}" />
    <meta property="og:site_name" content="russkit" />
    <meta property="og:locale" content="${lang === 'ru' ? 'ru_RU' : 'en_US'}" />
    <meta property="og:title" content="${escape(page.title)}" />
    <meta property="og:description" content="${escape(page.description)}" />
    <meta property="og:url" content="${url}" />${page.verification ? verification(options) : ''}
    <script type="application/ld+json">${json({ '@context': 'https://schema.org', url, inLanguage: lang, ...page.jsonLd })}</script>${page.assets}
  </head>
  <body>
    <header>
      <a class="brand" href="${BASE}${pagePath(lang, 'index')}">russkit</a>
      <span class="tagline">${escape(t.tagline)}</span>
      <a class="lang" href="${page.other}" hreflang="${other}" lang="${other}">${escape(t.otherLang)}</a>
    </header>${nav(t, lang, page.current, options.articles)}
    <main>
      <h1>${escape(page.h1)}</h1>${page.main}
    </main>${footer(t, options)}
  </body>
</html>
`
}

/** The alternates of a page in PAGES: both languages, and Russian as `x-default`. */
const pageAlternates = (id) => ({
  ...Object.fromEntries(LANGS.map((l) => [l, pageUrl(l, id)])),
  'x-default': pageUrl('ru', id),
})

/** Relative path from a page to site/ (where src/ lives), for Vite to bundle. */
const up = (path) => '../'.repeat(path.split('/').length)

function toolPage(lang, id, options) {
  const t = STRINGS[lang]
  const p = t.pages[id]
  const path = pagePath(lang, id)
  const strings = json({
    lang,
    copied: t.copied,
    copyFailed: t.copyFailed,
    ...scriptStrings[id](t),
    ...(lang === 'en' && { errors: EN_ERRORS }),
  })
  return shell(
    lang,
    {
      path,
      title: p.title,
      description: p.description,
      h1: p.h1,
      alternates: pageAlternates(id),
      other: `${BASE}${pagePath(
        LANGS.find((l) => l !== lang),
        id,
      )}`,
      current: id,
      verification: lang === 'ru' && id === 'index',
      jsonLd: {
        '@type': 'WebApplication',
        name: p.h1,
        description: p.description,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Any (runs in the browser)',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'RUB' },
      },
      assets: `
    <script type="application/json" id="strings">${strings}</script>
    <script type="module" src="${up(path)}src/${id === 'index' ? 'requisites' : id}.ts"></script>`,
      main: `
      <p class="lead">${escape(p.lead)}</p>${bodies[id](t, lang)}
      <p class="note">${escape(t.privacy)}</p>
      <p id="copy-status" class="sr-only" role="status"></p>`,
    },
    options,
  )
}

// --- Docs pages and articles ------------------------------------------------------------------

const ROOT = new URL('..', import.meta.url)
const readme = (file) => readFileSync(new URL(file, ROOT), 'utf8')

/** The table of contents from the H2s; none for a page with fewer than two. */
const tocHtml = (label, toc) =>
  toc.length < 2
    ? ''
    : `
      <nav class="toc" aria-label="${escape(label)}">
        <h2 class="toc-title">${escape(label)}</h2>
        <ol>${toc.map(({ id, html }) => `\n          <li><a href="#${escape(id)}">${html}</a></li>`).join('')}
        </ol>
      </nav>`

/**
 * The HTML of a docs page's content, from its README: the whole README in Russian (its English
 * section marked `lang="en"`), only the English section in English.
 */
export function docsContent(lang, id, markdown) {
  const t = STRINGS[lang].docsPage
  const source = DOCS[id]
  const { ru, en } = splitEnglish(stripReadme(markdown))
  const slugger = createSlugger()
  const render = (md) => renderMarkdown(md, { source, lang, slugger, tableLabel: t.table })
  if (lang === 'ru') {
    const main = render(ru)
    // The English section keeps GitHub's ids: the same slugger continues after the Russian part.
    const english = en ? render(`### ${ENGLISH_HEADING}\n\n${en}`).html : ''
    return `${tocHtml(t.toc, main.toc)}
      <div class="doc">
${main.html}${english ? `<hr />\n<div lang="en">\n${english}</div>\n` : ''}      </div>`
  }
  const main = render(en)
  return `${tocHtml(t.toc, main.toc)}
      <div class="doc">
${main.html}      </div>
      <p class="full"><a href="${BASE}${pagePath('ru', id)}" hreflang="ru">${escape(t.full)}</a>. ${escape(t.fullNote)}</p>`
}

function docsPage(lang, id, options) {
  const t = STRINGS[lang]
  const p = t.pages[id]
  const path = pagePath(lang, id)
  const switcher = Object.keys(DOCS)
    .map((doc) => {
      const name = doc === 'docs' ? t.dev.docsTs : t.dev.docsPy
      return doc === id
        ? `<span aria-current="page">${escape(name)}</span>`
        : `<a href="${BASE}${pagePath(lang, doc)}">${escape(name)}</a>`
    })
    .join(' · ')
  return shell(
    lang,
    {
      path,
      title: p.title,
      description: p.description,
      h1: p.h1,
      alternates: pageAlternates(id),
      other: `${BASE}${pagePath(
        LANGS.find((l) => l !== lang),
        id,
      )}`,
      current: id === 'docs' ? 'docs' : undefined,
      ogType: 'article',
      jsonLd: {
        '@type': 'TechArticle',
        headline: p.h1,
        description: p.description,
        author: AUTHOR,
        proficiencyLevel: 'Beginner',
      },
      assets: `\n    <link rel="stylesheet" href="${up(path)}src/style.css" />`,
      main: `
      <p class="lead">${escape(p.lead)}</p>
      <p class="switch">${escape(t.docsPage.switch)}: ${switcher}</p>${docsContent(lang, id, readme(DOCS[id]))}`,
    },
    options,
  )
}

const longDate = (lang, date) =>
  new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`))

/** The language link of an article page or index: its translation, else the other index or root. */
function otherLanguage(lang, articles, translation) {
  const other = LANGS.find((l) => l !== lang)
  if (translation) return `${BASE}${articlePath(other, translation)}`
  return `${BASE}${articles[other]?.length ? articlePath(other) : pagePath(other, 'index')}`
}

function articlePage(article, options) {
  const { lang, slug } = article
  const t = STRINGS[lang]
  const path = articlePath(lang, slug)
  const where = `site/articles/${lang}/${slug}.md`
  if (/^# /m.test(article.body.replace(/^(```|~~~)[\s\S]*?^\1/gm, '')))
    throw new Error(`${where}: the body must not have an H1 (the title is the H1); start at ##`)
  const { html, toc } = renderMarkdown(article.body, { lang, tableLabel: t.docsPage.table })
  const other = LANGS.find((l) => l !== lang)
  const translation = article.translation
    ? ` · <a href="${BASE}${articlePath(other, article.translation)}" hreflang="${other}" lang="${other}">${escape(t.articles.translation)}</a>`
    : ''
  return shell(
    lang,
    {
      path,
      title: article.title,
      description: article.description,
      h1: article.title,
      alternates: articleAlternates(article),
      other: otherLanguage(lang, options.articles, article.translation),
      current: undefined,
      ogType: 'article',
      jsonLd: {
        '@type': 'Article',
        headline: article.title,
        description: article.description,
        datePublished: article.date,
        author: AUTHOR,
      },
      assets: `\n    <link rel="stylesheet" href="${up(path)}src/style.css" />`,
      main: `
      <p class="lead">${escape(article.description)}</p>
      <p class="note">${escape(t.articles.published)}: <time datetime="${article.date}">${escape(longDate(lang, article.date))}</time>${translation}</p>${tocHtml(t.docsPage.toc, toc)}
      <div class="doc">
${html}      </div>`,
    },
    options,
  )
}

/** The alternates of the article indexes: a pair when both languages have articles. */
const indexAlternates = (articles) =>
  LANGS.every((l) => articles[l]?.length)
    ? {
        ...Object.fromEntries(LANGS.map((l) => [l, articleUrl(l)])),
        'x-default': articleUrl('ru'),
      }
    : {}

function articleIndex(lang, options) {
  const t = STRINGS[lang]
  const a = t.articles
  const path = articlePath(lang)
  const list = options.articles[lang]
    .map(
      (article) => `
        <li>
          <a href="${BASE}${articlePath(lang, article.slug)}">${escape(article.title)}</a>
          <time datetime="${article.date}">${escape(longDate(lang, article.date))}</time>
          <p>${escape(article.description)}</p>
        </li>`,
    )
    .join('')
  return shell(
    lang,
    {
      path,
      title: a.title,
      description: a.description,
      h1: a.h1,
      alternates: indexAlternates(options.articles),
      other: otherLanguage(lang, options.articles),
      current: 'articles',
      jsonLd: { '@type': 'CollectionPage', name: a.title, description: a.description },
      assets: `\n    <link rel="stylesheet" href="${up(path)}src/style.css" />`,
      main: `
      <p class="lead">${escape(a.lead)}</p>
      <ul class="articles">${list}
      </ul>`,
    },
    options,
  )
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
 * `docs/python/index.html`, `articles/<slug>/index.html`, `404.html`). Options: `version` and
 * `pyVersion` (footer), `llms` (the llms.txt copy exists), `csp` (built pages only: the dev server
 * injects inline styles and a websocket), `google` and `yandex` (verification tokens), `articles`
 * (from loadArticles; read from site/articles when left out).
 */
export function renderPages(options) {
  const opts = { ...options, articles: options.articles ?? loadArticles() }
  const pages = {}
  for (const lang of LANGS) {
    for (const id of Object.keys(PAGES))
      pages[`${pagePath(lang, id)}index.html`] =
        id in DOCS ? docsPage(lang, id, opts) : toolPage(lang, id, opts)
    if (opts.articles[lang].length) {
      pages[`${articlePath(lang)}index.html`] = articleIndex(lang, opts)
      for (const article of opts.articles[lang])
        pages[`${articlePath(lang, article.slug)}index.html`] = articlePage(article, opts)
    }
  }
  pages['404.html'] = notFound(opts)
  return pages
}

export { loadArticles }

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

const sitemapEntry = (loc, alternates) => `  <url>
    <loc>${loc}</loc>
${Object.entries(alternates)
  .map(([l, href]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${href}" />\n`)
  .join('')}  </url>`

/** sitemap.xml with every page, article and article index, and their translations. */
export function sitemap(articles = loadArticles()) {
  const entries = LANGS.flatMap((lang) => [
    ...Object.keys(PAGES).map((id) => sitemapEntry(pageUrl(lang, id), pageAlternates(id))),
    ...(articles[lang]?.length
      ? [
          sitemapEntry(articleUrl(lang), indexAlternates(articles)),
          ...articles[lang].map((article) =>
            sitemapEntry(articleUrl(lang, article.slug), articleAlternates(article)),
          ),
        ]
      : []),
  ])
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`
}
