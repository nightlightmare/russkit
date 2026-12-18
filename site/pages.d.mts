// Types of site/pages.mjs, for its tests.

export const CSP: string
export function escape(text: unknown): string
export interface PageOptions {
  version: string
  pyVersion: string
  llms: boolean
  csp: boolean
  google?: string | undefined
  yandex?: string | undefined
}
export function renderPages(options: PageOptions): Record<string, string>
export function writePages(dir: string, options: PageOptions): Record<string, string>
export function sitemap(): string
