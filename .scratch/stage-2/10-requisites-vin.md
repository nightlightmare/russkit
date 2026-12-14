# requisites: VIN

Stage 2 of `docs/spec.md` §10 (issue #7). Design: `docs/design/stage-2.md` §K (Q48–Q49), ADR 0019.

## What to build

`validateVin(v, opts?: { checkDigit?: boolean }): ValidationResult<'empty' | 'wrong_format' | 'checksum'>` in `russkit/requisites` (spec §4.3), file `src/requisites/vin.ts`.

- 17 characters of `0-9A-Z` without I, O, Q; upper-cased; whitespace and dashes removed; Cyrillic look-alikes (А В Е К М Н О Р С Т У Х) mapped to Latin first.
- `checkDigit: true`: position 9 must equal the ISO 3779 / 49 CFR 565 check digit (transliteration, weights 8,7,6,5,4,3,2,10,0,9,8,7,6,5,4,3,2, mod 11, 10 → `X`). Default `false`.
- Python: `validate_vin(v, *, check_digit=False)`.

## Acceptance criteria

- [ ] Published example VINs with a correct check digit (e.g. `1M8GDM9AXKP042788`), European VINs that fail the check digit but are valid by default.
- [ ] Mutation test with `checkDigit: true`: single-character changes break the check except documented collisions.
- [ ] Generator of valid North American VINs → always valid with `checkDigit: true`.
- [ ] Shared fixture `fixtures/requisites-vin.json` (format: ADR 0014; per-feature file: ADR 0017), run by Vitest and pytest.
- [ ] size-limit: `./requisites vin` (`{ validateVin }`) ≤ 450 B; `./requisites, all exports` updated.
- [ ] `scripts/smoke.mjs` checks the new exports (ESM and CJS).
- [ ] Coverage thresholds hold: 100 % lines for `src/requisites/**`, ≥ 95 % for the other modules (`vitest.config.ts`); Python ≥ 95 % overall and 100 % lines for `requisites.py`.
- [ ] Python port in the same PR (ADR 0015 naming: snake_case, keyword-only options, frozen dataclass results, `ValueError` for `RangeError`); `ruff check`, `ruff format --check`, `mypy`, `pytest` pass.
- [ ] `README.md` (Russian) and `python/README.md` document the feature with examples; the README examples are tests/doctests.
- [ ] New domain terms in `GLOSSARY.md`; any decision `docs/spec.md` and the ADRs leave open is recorded as a short ADR.
- [ ] A `minor` changeset; an "Unreleased" entry in `python/CHANGELOG.md`.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass.

No dependencies.
