// The «Для разработчиков» block: install lines and the matching TypeScript and Python calls, each
// with a copy button. pages.mjs writes it into the static HTML with the page's example call; the
// page script re-renders the two calls from the visitor's input.
import { pyCode, tsCode, type Use } from './render'
import type { Call, Entry } from './snippets'

/** The developer block's strings (STRINGS[lang].dev in site/i18n.mjs, plus `copy`). */
export interface DevStrings {
  h2: string
  lead: string
  install: string
  typescript: string
  python: string
  docs: string
  docsTs: string
  docsPy: string
}

const escape = (text: string): string =>
  text.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  )

/** A code block with its copy button; the button's hidden text says which block it copies. */
export const codeBlock = (id: string, title: string, code: string, copy: string): string => `
        <div class="code">
          <pre><code id="${id}">${escape(code)}</code></pre>
          <button type="button" class="copy" data-copy="${id}">${escape(copy)}<span class="sr-only">: ${escape(title)}</span></button>
        </div>`

/** The docs pages the block links to: their URLs, without the anchor. */
export interface DocsLinks {
  ts: string
  py: string
}

/** One group of calls in the developer block: one TypeScript and one Python snippet. */
export interface DevGroup {
  /** The ids of the two code elements: `${id}-ts` and `${id}-py`. */
  id: string
  /** The group's H3; without one, the snippets sit right under the install lines. */
  title?: string
  uses: readonly Use[]
}

/**
 * The links to the entry's heading on the Russian docs pages, the only ones with the full
 * reference.
 */
const docsLink = (t: DevStrings, entry: Entry, docs: DocsLinks): string => {
  const anchor = encodeURIComponent(entry.anchor)
  return `
        <p>${escape(t.docs)}: <a href="${escape(docs.ts)}#${anchor}">${escape(t.docsTs)}</a> · <a href="${escape(docs.py)}#${anchor}">${escape(t.docsPy)}</a></p>`
}

function groupHtml(t: DevStrings, copy: string, group: DevGroup, docs: DocsLinks): string {
  const h = group.title ? 'h4' : 'h3'
  const label = (language: string): string =>
    group.title ? `${group.title}, ${language}` : language
  const code = `
        <div class="pair">
          <div>
            <${h}>${escape(t.typescript)}</${h}>${codeBlock(`${group.id}-ts`, label(t.typescript), tsCode(group.uses), copy)}
          </div>
          <div>
            <${h}>${escape(t.python)}</${h}>${codeBlock(`${group.id}-py`, label(t.python), pyCode(group.uses), copy)}
          </div>
        </div>${docsLink(t, group.uses[0]!.entry, docs)}`
  return group.title ? `\n        <h3>${escape(group.title)}</h3>${code}` : code
}

/**
 * The block's HTML: the install lines, then each group's snippets; `extra` is HTML appended at
 * the end of the section.
 */
export function devSectionHtml(
  t: DevStrings,
  copy: string,
  groups: readonly DevGroup[],
  docs: DocsLinks,
  extra = '',
): string {
  return `
      <section class="dev" aria-labelledby="dev">
        <h2 id="dev">${escape(t.h2)}</h2>
        <p>${escape(t.lead)}</p>
        <h3>${escape(t.install)}</h3>
        <div class="pair">${codeBlock('install-npm', 'npm', 'npm i russkit', copy)}${codeBlock(
          'install-pip',
          'pip',
          'pip install russkit',
          copy,
        )}
        </div>${groups.map((group) => groupHtml(t, copy, group, docs)).join('')}${extra}
      </section>`
}

/** The block's HTML for an entry and its example call. */
export const devBlockHtml = (
  t: DevStrings,
  copy: string,
  entry: Entry,
  call: Call,
  docs: DocsLinks,
): string => devSectionHtml(t, copy, [{ id: 'code', uses: [{ entry, call }] }], docs)

/** Shows `uses` in the group's two code elements. */
export function updateDevGroup(id: string, uses: readonly Use[]): void {
  document.getElementById(`${id}-ts`)!.textContent = tsCode(uses)
  document.getElementById(`${id}-py`)!.textContent = pyCode(uses)
}

/** Shows `call` in the page's developer block. */
export const updateDevBlock = (entry: Entry, call: Call): void =>
  updateDevGroup('code', [{ entry, call }])
