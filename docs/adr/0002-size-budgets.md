# 2. How the size budgets are measured

Date: 2026-12-12. Status: accepted.

## Context

`docs/spec.md` §5 sets budgets "min+gzip": plural ≤ 0.4 KB, requisites ≤ 1.2 KB. size-limit
reports brotli by default. `units` (11 nouns × 3 Cyrillic forms) is about 0.26 KB gzipped on its
own, so `plural` with `units` cannot fit in 0.4 KB; a compact `stem|endings` encoding was tried
and came out larger, because gzip already exploits the repeated stems.

## Decision

- Every size-limit entry sets `"gzip": true`, matching the spec's "min+gzip".
- The 0.4 KB plural budget covers the functions (`plural`, `pluralize`, `createPlural`). `units`
  is opt-in data that a bundler drops when unused, so it is tracked by a separate entry,
  `./plural with units` (≤ 600 B).
- The root `.` entry has no spec budget; it is limited to the sum of the subpath limits it
  re-exports (1.8 KB).

## Consequences

Growing `units` is visible in its own entry and does not hide a regression in the core functions.
