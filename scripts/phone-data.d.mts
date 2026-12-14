// Types of scripts/phone-data.mjs, for its tests.

/** A registry row: ABC code, number of numbers in the range, region cell. */
export interface Row {
  abc: string
  capacity: number
  region: string
}

/** The intermediate JSON (`scripts/data/phone-regions.json`). */
export interface PhoneRegionsData {
  files: readonly string[]
  rows: number
  codes: Record<string, string>
}

export const REGISTRY_URL: string
export const FILES: readonly string[]
export const HEADERS: readonly string[]
export const MIN_SHARE: number
export const MIN_KEPT: number
export const PATHS: { json: string; ts: string; py: string }
export const SUBJECTS: Readonly<Record<string, readonly string[]>>
export const NOT_SUBJECTS: readonly string[]
export const NAMES: ReadonlyMap<string, string | null>
export function normalizeName(name: string): string
export function namesOf(cell: string): string[]
export function subjectOf(cell: string, unmapped: Set<string>): string | null
export function parseCsv(text: string, file: string): Row[]
export function reduce(rows: readonly Row[]): Record<string, string>
export function checkShrink(previous: PhoneRegionsData | undefined, next: PhoneRegionsData): void
export function pack(codes: Record<string, string>): string
export function renderJson(data: PhoneRegionsData): string
export function renderTs(data: PhoneRegionsData): string
export function renderPy(data: PhoneRegionsData): string
export function download(
  file: string,
  fetchImpl?: (url: string, init: { signal: AbortSignal }) => Promise<Response>,
): Promise<string>
export function build(texts: readonly string[]): PhoneRegionsData
