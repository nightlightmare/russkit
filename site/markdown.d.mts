// Types of site/markdown.mjs, for its tests.

export const MAINTAINER_HEADING: string
export const ENGLISH_HEADING: string
export function stripReadme(markdown: string): string
export function splitEnglish(markdown: string): { ru: string; en: string }
export function rewriteLink(href: string, source: string, lang?: 'ru' | 'en'): string
export function renderMarkdown(
  markdown: string,
  options?: {
    source?: string
    lang?: 'ru' | 'en'
    slugger?: (text: string) => string
    tableLabel?: string
  },
): { html: string; toc: { id: string; html: string }[] }
