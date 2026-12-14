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

## Amendment (2026-12-14, `dateToWords`)

`./words dateToWords` is raised from 1.7 kB (the stage 2 design bound, ADR 0017) to 1.75 kB. It
measures 1.74 kB: `ordinalToWords` alone already takes 1.46 kB, the twelve genitive month names
about 0.1 kB and the parsing and validation of `YYYY-MM-DD` strings and `Date`s about 0.18 kB.
Tried and rejected: a `split(' ')` month string with a `@__PURE__` annotation (17 B larger than
the array literal), month stems without the final «я» (no gain), and hand-written month lengths
(13 B larger than the `Date.UTC` round trip that is kept). On its own branch `./words, all
exports` measured 3.17 kB, the spec's upper bound of 3.2 kB.

## Amendment (2026-12-14, `./words` ceiling)

With `declineNumber`, decimals, ordinals, `amountWithVat` and `dateToWords` all on `main`,
`./words, all exports` measures 3.44 kB, 242 B over the spec's stage-2 ceiling of 3.2 kB. Each
feature fits its own typical-import budget, and the shrinking options listed above were already
tried, so the ceiling is raised to **3.5 kB** (spec §5 updated) instead of cutting a feature. The
root entry follows the sum rule: 650 B + 3.5 kB + 1.2 kB + 1 kB = 6.35 kB, plus the limits of
subpaths added later. The typical imports stay frozen; only the full-subpath entry moves.

## Amendment (2026-12-14, `./requisites` entries)

With the classifier validators (#22), `./requisites` gets an explicit `import` list of the ten
v0.1 exports (still 1.2 kB), `./requisites classifiers` (400 B) and `./requisites, all exports`
(3 kB, spec §5). The full-subpath limit of `requisites` moves from 1.2 kB to 3 kB, so by the sum
rule the root limit becomes 650 B + 3.5 kB + 3 kB + 1 kB + 1.6 kB (`./regions`) = 9.75 kB.

## Amendment (2026-12-14, `phoneRegion`)

`./phone, all exports` gets its own 1.5 kB entry (the typical import stays at 1 kB), so the root
limit grows by 0.5 kB to 10.25 kB.

## Consequences

Opt-in data and secondary exports are visible in their own entries and do not hide a regression
in the functions most callers import. A typical-import limit can pass while the full entry
fails, and the other way round; both must pass.
