// Types of site/pages.mjs, for its tests.
import type { Articles } from './articles.mjs'

export const CSP: string
export function escape(text: unknown): string
export interface PageOptions {
  version: string
  pyVersion: string
  llms: boolean
  csp: boolean
  google?: string | undefined
  yandex?: string | undefined
  /** From loadArticles; read from site/articles when left out. */
  articles?: Articles | undefined
}
export function renderPages(options: PageOptions): Record<string, string>
export function writePages(dir: string, options: PageOptions): Record<string, string>
export function sitemap(articles?: Articles): string
export function docsContent(lang: 'ru' | 'en', id: 'docs' | 'docsPython', markdown: string): string
export { loadArticles } from './articles.mjs'
