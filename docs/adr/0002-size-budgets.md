# 2. How the size budgets are measured

Date: 2026-12-12. Status: accepted. Amended 2026-12-13: the typical-import rule now applies to
every module (maintainer decision on PR #9); `./phone` added.

## Context

`docs/spec.md` §5 sets budgets "min+gzip": plural ≤ 0.4 KB, words ≤ 1.5 KB, requisites ≤ 1.2 KB.
size-limit reports brotli by default. `units` (11 nouns × 3 Cyrillic forms) is about 0.26 KB
gzipped on its own, so `plural` with `units` cannot fit in 0.4 KB; a compact `stem|endings`
encoding was tried and came out larger, because gzip already exploits the repeated stems.

## Decision

- Every size-limit entry sets `"gzip": true`, matching the spec's "min+gzip".
- A module's spec budget applies to its **typical import**, measured with size-limit's `import`
  field. The full subpath, with every export, has its own, larger entry, so it is still
  tracked. `docs/spec.md` §5 states this rule.
  - `./plural`: `{ plural, pluralize, createPlural }` ≤ 400 B; `./plural with units` ≤ 650 B
    (raised from 600 B when `pluralize` started to agree the form with the formatted number,
    ADR 0003).
  - `./words`: `{ amountInWords, numberToWords }` ≤ 1.5 kB; `./words, all exports` (adds
    `amountInWordsFromMinor`) ≤ 1.6 kB.
  - `./requisites`: everything is the typical import, ≤ 1.2 kB.
  - `./phone`: everything is the typical import, ≤ 1 kB.
- The root `.` entry has no spec budget; it is limited to the sum of the full-subpath limits it
  re-exports (650 B + 1.6 kB + 1.2 kB + 1 kB = 4.45 kB).

## Consequences

Opt-in data and secondary exports are visible in their own entries and do not hide a regression
in the functions most callers import. A typical-import limit can pass while the full entry
fails, and the other way round; both must pass.
