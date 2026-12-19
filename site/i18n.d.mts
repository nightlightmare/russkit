// Types of site/i18n.mjs, for its tests.

export const ORIGIN: string
export const BASE: string
export const REPO: string
export const LANGS: readonly ['ru', 'en']
export type Lang = (typeof LANGS)[number]
export const PAGES: Readonly<
  Record<'index' | 'amount' | 'plural' | 'phone' | 'names' | 'docs' | 'docsPython', string>
>
export type PageId = keyof typeof PAGES
export const DOCS: Readonly<Record<'docs' | 'docsPython', string>>
export const TOOLS: readonly PageId[]
export function pagePath(lang: Lang, page: PageId): string
export function pageUrl(lang: Lang, page: PageId): string
export const EN_ERRORS: Readonly<Record<string, string>>
/** A tree of strings: nested objects and arrays with string leaves. */
export type StringTree = string | readonly StringTree[] | { readonly [key: string]: StringTree }
export const STRINGS: Readonly<Record<Lang, { readonly [key: string]: StringTree }>>
