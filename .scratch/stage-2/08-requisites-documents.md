# requisites: passport, driver's licence, STS and PTS formats

Stage 2 of `docs/spec.md` §10 (issue #7). Design: `docs/design/stage-2.md` §I (Q43–Q45), ADR 0019.

## What to build

`validatePassport`, `formatPassport`, `validateDriverLicense`, `validateSts`, `validatePts` in `russkit/requisites` (spec §4.3), file `src/requisites/documents.ts`.

- Passport: 10 digits; `formatPassport` → `45 09 123456` for input that normalizes to 10 digits, otherwise unchanged (as `formatSnils`).
- Driver's licence and STS: 2 digits + (2 digits or 2 plate letters) + 6 digits; Latin look-alikes → Cyrillic, upper-cased; every problem is `wrong_format`.
- PTS: paper (2 digits + 2 plate letters + 6 digits) or electronic (15 digits); `kind: 'paper' | 'electronic'` on valid results.
- Plate alphabet А В Е К М Н О Р С Т У Х and the Latin twin map live in a private module shared with slice 09 (whichever lands first creates it).
- Python: `validate_passport`, `format_passport`, `validate_driver_license`, `validate_sts`, `validate_pts` (`PtsResult` with `kind`).

## Acceptance criteria

- [ ] Valid and invalid examples per document, including letter series, Latin twins, lower case, extra/missing characters, letters outside the plate alphabet (`Б`, `Я`).
- [ ] `formatPassport` on partial input returns it unchanged.
- [ ] Shared fixture `fixtures/requisites-documents.json` (format: ADR 0014; per-feature file: ADR 0017), run by Vitest and pytest.
- [ ] size-limit: `./requisites documents` (`{ validatePassport, formatPassport, validateDriverLicense, validateSts, validatePts }`) ≤ 500 B; `./requisites, all exports` updated.
- [ ] `scripts/smoke.mjs` checks the new exports (ESM and CJS).
- [ ] Coverage thresholds hold: 100 % lines for `src/requisites/**`, ≥ 95 % for the other modules (`vitest.config.ts`); Python ≥ 95 % overall and 100 % lines for `requisites.py`.
- [ ] Python port in the same PR (ADR 0015 naming: snake_case, keyword-only options, frozen dataclass results, `ValueError` for `RangeError`); `ruff check`, `ruff format --check`, `mypy`, `pytest` pass.
- [ ] `README.md` (Russian) and `python/README.md` document the feature with examples; the README examples are tests/doctests.
- [ ] New domain terms in `GLOSSARY.md`; any decision `docs/spec.md` and the ADRs leave open is recorded as a short ADR.
- [ ] A `minor` changeset; an "Unreleased" entry in `python/CHANGELOG.md`.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass.

No dependencies.
