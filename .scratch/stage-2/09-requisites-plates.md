# requisites: licence plates

Stage 2 of `docs/spec.md` §10 (issue #7). Design: `docs/design/stage-2.md` §J (Q46), ADR 0019.

## What to build

`validatePlate(v): ValidationResult<'empty' | 'wrong_format'> & { region?: string }` in `russkit/requisites` (spec §4.3), file `src/requisites/plate.ts`.

- GOST R 50577 type 1: letter, 3 digits (not `000`), 2 letters, region (2 digits, or 3 digits starting 1–9).
- Letters А В Е К М Н О Р С Т У Х; Latin twins mapped to Cyrillic; upper-cased; spaces and `|` removed. `normalized` `А123ВС77`; `region` is the plate code as written.
- Other plate types are out of scope (README says so).
- Python: `validate_plate` returning `PlateResult` with `region`.

## Acceptance criteria

- [ ] Valid plates with 2- and 3-digit regions, Latin and mixed input, lower case; invalid: `000`, letters outside the alphabet, 1-digit and 4-digit regions, 3-digit regions starting with 0, taxi/trailer layouts.
- [ ] Shared fixture `fixtures/requisites-plates.json` (format: ADR 0014; per-feature file: ADR 0017), run by Vitest and pytest.
- [ ] size-limit: `./requisites plate` (`{ validatePlate }`) ≤ 400 B; `./requisites, all exports` updated.
- [ ] `scripts/smoke.mjs` checks the new exports (ESM and CJS).
- [ ] Coverage thresholds hold: 100 % lines for `src/requisites/**`, ≥ 95 % for the other modules (`vitest.config.ts`); Python ≥ 95 % overall and 100 % lines for `requisites.py`.
- [ ] Python port in the same PR (ADR 0015 naming: snake_case, keyword-only options, frozen dataclass results, `ValueError` for `RangeError`); `ruff check`, `ruff format --check`, `mypy`, `pytest` pass.
- [ ] `README.md` (Russian) and `python/README.md` document the feature with examples; the README examples are tests/doctests.
- [ ] New domain terms in `GLOSSARY.md`; any decision `docs/spec.md` and the ADRs leave open is recorded as a short ADR.
- [ ] A `minor` changeset; an "Unreleased" entry in `python/CHANGELOG.md`.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass.

No dependencies (shares the plate-alphabet module with 08; whichever lands second reuses it).
