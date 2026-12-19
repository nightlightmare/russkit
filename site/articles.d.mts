// Types of site/articles.mjs, for its tests.

export interface Article {
  lang: 'ru' | 'en'
  slug: string
  title: string
  description: string
  /** ISO `YYYY-MM-DD`. */
  date: string
  /** The slug of the version in the other language. */
  translation?: string
  /** The Markdown after the front matter. */
  body: string
}
export type Articles = Readonly<Record<'ru' | 'en', readonly Article[]>>
export const ARTICLES_DIR: string
export function articlePath(lang: 'ru' | 'en', slug?: string): string
export function articleUrl(lang: 'ru' | 'en', slug?: string): string
export function parseFrontMatter(
  source: string,
  where?: string,
): { data: Record<string, string>; body: string }
export function loadArticles(dir?: string): Articles
export function articleAlternates(article: Article): Record<string, string>
