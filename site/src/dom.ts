// Shared DOM helpers of every page: the page's strings, copy buttons with a status region, live
// results and hash state.
import type { InfoTexts, StatusTexts } from './requisites-view'
import { decodeHash, encodeHash } from './view'

/** The strings a page embeds for its own language (site/i18n.mjs), as far as the scripts use them. */
export interface Strings {
  lang: 'ru' | 'en'
  copied: string
  copyFailed: string
  /** English texts for requisites error codes; only English pages have them. */
  errors?: Record<string, string>
  /** Each tool page's own messages; a page embeds only its own. */
  amount?: Record<'empty' | 'invalid' | 'tooLarge', string>
  plural?: Record<'empty' | 'invalid', string>
  phone?: Record<'empty' | 'notFound' | 'regionUnknown' | 'typedStatus' | 'complete', string> & {
    types: Record<'mobile' | 'landline' | 'unknown', string>
    countries: Record<'RU' | 'KZ', string>
  }
  names?: Record<'detected' | 'chosen' | 'male' | 'female' | 'undetermined' | 'empty', string>
  /** The requisites page's status texts; only that page has them. */
  requisites?: Omit<StatusTexts, 'errors'> & { info: InfoTexts }
}

/** Reads the strings pages.mjs embedded in the page. */
export const strings = (): Strings =>
  JSON.parse(document.getElementById('strings')!.textContent!) as Strings

/** An element by id, typed. */
export const byId = <T extends HTMLElement = HTMLElement>(id: string): T =>
  document.getElementById(id) as T

/**
 * Wires every `button[data-copy]`: it copies the text of the element its `data-copy` names and
 * announces «Скопировано» through the page's `#copy-status` region.
 */
export function wireCopyButtons(t: Strings): void {
  const status = byId('copy-status')
  let timer: ReturnType<typeof setTimeout> | undefined
  for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-copy]'))
    button.addEventListener('click', async () => {
      const text = byId(button.dataset.copy!).textContent ?? ''
      let ok = true
      try {
        await navigator.clipboard.writeText(text)
      } catch {
        ok = false
      }
      status.textContent = ok ? t.copied : t.copyFailed
      button.classList.toggle('copied', ok)
      clearTimeout(timer)
      timer = setTimeout(() => {
        status.textContent = ''
        button.classList.remove('copied')
      }, 2000)
    })
}

/** Shows a result (or a problem) in an `aria-live` region and marks the field as invalid or not. */
export function showResult(
  region: HTMLElement,
  field: HTMLInputElement,
  result: { ok: true; text: string } | { ok: false; text: string },
): void {
  region.textContent = result.text
  region.classList.toggle('problem', !result.ok)
  if (result.ok) field.removeAttribute('aria-invalid')
  else field.setAttribute('aria-invalid', 'true')
}

/** The values of the page's form controls, by id (checkboxes as `'1'` / `'0'`). */
export function readControls(ids: readonly string[]): Record<string, string> {
  const values: Record<string, string> = {}
  for (const id of ids) {
    const control = byId<HTMLInputElement | HTMLSelectElement>(id)
    values[id] =
      control instanceof HTMLInputElement && control.type === 'checkbox'
        ? control.checked
          ? '1'
          : '0'
        : control.value
  }
  return values
}

/** Sets the page's form controls from values by id. */
export function writeControls(values: Readonly<Record<string, string>>): void {
  for (const [id, value] of Object.entries(values)) {
    const control = byId<HTMLInputElement | HTMLSelectElement>(id)
    if (control instanceof HTMLInputElement && control.type === 'checkbox')
      control.checked = value === '1'
    else control.value = value
  }
}

/** The state in the URL hash (`{}` without one). */
export const readHash = (): Record<string, string> => decodeHash(location.hash)

/** Replaces the URL hash with the non-default values, without a history entry. */
export function writeHash(
  state: Readonly<Record<string, string>>,
  defaults: Readonly<Record<string, string>>,
): void {
  history.replaceState(null, '', encodeHash(state, defaults) || location.pathname)
}
