// Types of scripts/llms.mjs, for its tests.

export interface CodeBlock {
  lang: string
  text: string
}

export interface Section {
  level: number
  heading: string
  slug: string
  code: CodeBlock[]
}

export interface ModuleSection {
  heading: string
  slug: string
  module: string
  names: string[]
}

export type Lang = 'ts' | 'py'
export type Exports = Record<string, Set<string>>

export const MODULES: readonly string[]
export const SKIPPED: readonly string[]
export const MAINTAINER_HEADING: string
export const URLS: { ts: string; py: string; repo: string; site: string }
export const OUTPUTS: readonly string[]
export function parseSections(markdown: string): Section[]
export function tsExports(source: string): Set<string>
export function pyExports(source: string): Set<string>
export function importsOf(code: string, lang: Lang): { module: string; names: string[] }[]
export function sectionInfo(
  section: Pick<Section, 'heading' | 'code'>,
  lang: Lang,
  exports: Exports,
): { module: string; names: string[] } | null
export function moduleSections(markdown: string, lang: Lang, exports: Exports): ModuleSection[]
export function renderLlms(input: {
  description: string
  ts: string
  py: string
  tsExports: Exports
  pyExports: Exports
}): string
export function strip(markdown: string, dropHeading?: string): string
export function demote(markdown: string): string
export function renderFull(input: { ts: string; py: string }): string
export function generate(read: (path: string) => string): Record<string, string>
export function stale(files: Record<string, string>, read: (path: string) => string): string[]
export function main(args: string[], root?: string): string[]
