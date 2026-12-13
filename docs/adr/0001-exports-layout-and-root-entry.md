# 1. Nested exports layout and a root entry that re-exports every module

Date: 2026-12-12. Status: accepted.

## Context

`docs/spec.md` §8 shows a flat `exports` shorthand (`types`, `import`, `require` side by side)
with one file per subpath (`dist/plural.js`). The spec does not say what the root `.` entry
contains.

## Decision

- Keep the template's nested layout: `import` and `require` each carry their own `types`
  (`.d.ts` / `.d.cts`) and `default`. This is what `attw --profile node16` needs to resolve the
  correct declaration flavour for CJS and ESM consumers; the flat form points both at one `.d.ts`.
- File names follow §8: `dist/<subpath>.{js,cjs,d.ts,d.cts}`.
- `.` re-exports every shipped module (`export *` from `plural`, `requisites`, `words` and
  `phone`). The exported names do not collide. New modules are added to the root entry when they ship.

## Consequences

`sideEffects: false` keeps root imports tree-shakable, so `import { plural } from 'russkit'`
costs the same as the subpath import in a bundler. The subpaths remain the recommended imports.
