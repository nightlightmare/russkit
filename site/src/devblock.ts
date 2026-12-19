// The «Для разработчиков» block: install lines and the matching TypeScript and Python calls, each
// with a copy button. pages.mjs writes it into the static HTML with the page's example call; the
// page script re-renders the two calls from the visitor's input.
import { pySnippets, tsSnippets, type Use } from './render'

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

const REPO = 'https://github.com/nightlightmare/russkit'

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

/** The block's HTML for the page's example calls; the docs link goes to the first one's section. */
export function devBlockHtml(t: DevStrings, copy: string, uses: readonly Use[]): string {
  const anchor = encodeURIComponent(uses[0]!.entry.anchor)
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
            <h3>${escape(t.typescript)}</h3>${codeBlock('code-ts', t.typescript, tsSnippets(uses), copy)}
          </div>
          <div>
            <h3>${escape(t.python)}</h3>${codeBlock('code-py', t.python, pySnippets(uses), copy)}
          </div>
        </div>
        <p>${escape(t.docs)}: <a href="${REPO}#${anchor}">${escape(t.docsTs)}</a> · <a href="${REPO}/tree/main/python#${anchor}">${escape(t.docsPy)}</a></p>
      </section>`
}

/** Shows the calls in the page's developer block. */
export function updateDevBlock(uses: readonly Use[]): void {
  document.getElementById('code-ts')!.textContent = tsSnippets(uses)
  document.getElementById('code-py')!.textContent = pySnippets(uses)
}
