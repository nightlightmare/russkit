// A temporary directory for tests that need files on disk (the article fixtures). Plain JS with a
// .d.mts, since the repo's typecheck has no Node types.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

/** Creates an empty temporary directory and returns helpers to fill and remove it. */
export function tempDir(prefix) {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  return {
    dir,
    path: (relative) => join(dir, relative),
    write(relative, text) {
      mkdirSync(dirname(join(dir, relative)), { recursive: true })
      writeFileSync(join(dir, relative), text)
    },
    remove(relative) {
      rmSync(join(dir, relative))
    },
    cleanup() {
      rmSync(dir, { recursive: true, force: true })
    },
  }
}
