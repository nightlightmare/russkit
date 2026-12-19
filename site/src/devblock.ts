// The «Для разработчиков» block: install lines and the matching TypeScript and Python calls, each
// with a copy button. pages.mjs writes it into the static HTML with the page's example call; the
// page script re-renders the two calls from the visitor's input.
import { pySnippet, tsSnippet } from './render'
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

/**
 * The block's HTML for an entry and its example call. The docs links point to the entry's heading
 * on the Russian docs pages, the only ones with the full reference.
 */
export function devBlockHtml(
  t: DevStrings,
  copy: string,
  entry: Entry,
  call: Call,
  docs: DocsLinks,
): string {
  const anchor = encodeURIComponent(entry.anchor)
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
        </div>
        <div class="pair">
          <div>
            <h3>${escape(t.typescript)}</h3>${codeBlock('code-ts', t.typescript, tsSnippet(entry, call), copy)}
          </div>
          <div>
            <h3>${escape(t.python)}</h3>${codeBlock('code-py', t.python, pySnippet(entry, call), copy)}
          </div>
        </div>
        <p>${escape(t.docs)}: <a href="${escape(docs.ts)}#${anchor}">${escape(t.docsTs)}</a> · <a href="${escape(docs.py)}#${anchor}">${escape(t.docsPy)}</a></p>
      </section>`
}

/** Shows `call` in the page's developer block. */
export function updateDevBlock(entry: Entry, call: Call): void {
  document.getElementById('code-ts')!.textContent = tsSnippet(entry, call)
  document.getElementById('code-py')!.textContent = pySnippet(entry, call)
}
