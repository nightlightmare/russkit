// Types of scripts/check-site.mjs, for its tests.

export const JS_LIMIT: number
export function compareVersions(a: string, b: string): -1 | 0 | 1
export function sinceErrors(
  catalogue: Readonly<Record<string, { since: { npm: string; pypi: string } }>>,
  versions: { npm: string; pypi: string },
): string[]
export function pageErrors(
  html: string,
  context: {
    lang: string
    url: string
    alternates: Readonly<Record<string, string>>
    origin: string
    base: string
    readAsset: (path: string) => Uint8Array
  },
): string[]
