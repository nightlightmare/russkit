// Types of test/site/tmp-dir.mjs.

export interface TempDir {
  dir: string
  path(relative: string): string
  write(relative: string, text: string): void
  remove(relative: string): void
  cleanup(): void
}
export function tempDir(prefix: string): TempDir
