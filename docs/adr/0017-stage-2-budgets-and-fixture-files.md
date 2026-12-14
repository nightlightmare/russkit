# 17. Stage 2: per-feature size entries and per-feature fixture files

Date: 2026-12-14. Status: accepted. Amends ADR 0002 and ADR 0014.

## Context

Stage 2 (`docs/spec.md` §10) adds many functions to `russkit/words` and `russkit/requisites`. Their
typical imports are nearly full: `{ amountInWords, numberToWords }` measures 1.45 kB of its
1.5 kB budget and `./requisites` 1.08 kB of 1.2 kB (`pnpm size` on `main`, 2026-12-14). ADR 0014
keeps one shared fixture file per module, which every stage 2 slice would have to edit, so
slices developed in parallel would conflict on the same JSON file.

## Decision

- The existing typical imports are frozen: same `import` list, same limit. New features never
  change them; existing functions get no new options that would pull new tables into them.
- Every new feature gets its own size-limit entry named `./<module> <feature>`, with an `import`
  list of that feature's exports and its own limit (table in `docs/spec.md` §5). The
  `./<module>, all exports` entry grows to cover everything. `./requisites` and `./phone` get an
  explicit `import` list of their v0.1 and v0.3 exports so they keep measuring the same code.
- Limits in the spec are upper bounds set at design time. A slice may lower a limit to its
  measured size plus about 10 %; raising one needs an amendment to ADR 0002.
- Fixtures for new features go into new files `fixtures/<module>-<feature>.json`
  (`words-cases.json`, `requisites-vin.json`, …) or `fixtures/<module>.json` for new modules. The
  format is ADR 0014's. The existing files are only edited when an existing function changes
  behaviour (`validateKpp`, ADR 0019).

## Consequences

A caller who imports only the v0.1–v0.4 functions pays exactly what they paid before. Each feature's
cost is visible in CI on its own. Parallel slices touch different fixture files; they still
share `package.json`, `tsdown.config.ts`, `scripts/smoke.mjs` and the README, where a rebase is
simple because each adds its own lines.
