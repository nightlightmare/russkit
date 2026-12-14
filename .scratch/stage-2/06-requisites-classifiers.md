# requisites: OKPO, OKATO and OKTMO

Stage 2 of `docs/spec.md` §10 (issue #7). Design: `docs/design/stage-2.md` §G (Q37–Q38), ADR 0019.

## What to build

`validateOkpo`, `validateOkato`, `validateOktmo` in `russkit/requisites` (spec §4.3), file `src/requisites/classifiers.ts`.

- OKPO: 8 or 10 digits with the Rosstat check digit (weights 1, 2, 3… cycling 1–10, mod 11; remainder 10 → weights 3, 4, 5… cycling, mod 11; still 10 → 0). Reference `47296611`. 14 digits: format only.
- OKATO: 2, 5, 8 or 11 digits; OKTMO: 8 or 11 digits; format only.
- Existing normalization and error precedence (ADR 0004); existing error codes only.
- A shared helper for the Rosstat mod-11 method (it will be reused if a 14-digit rule is confirmed).
- Python: `validate_okpo`, `validate_okato`, `validate_oktmo`.

## Acceptance criteria

- [ ] Reference and generated OKPO values; mutation test: every single-digit change of an 8/10-digit OKPO breaks the checksum except documented collisions (remainder-10 → 0 cases are listed in the fixture).
- [ ] Generator of valid OKPO → always valid (fast-check / hypothesis).
- [ ] Normalization table (spaces, dashes, NBSP, full-width digits).
- [ ] Shared fixture `fixtures/requisites-classifiers.json` (format: ADR 0014; per-feature file: ADR 0017), run by Vitest and pytest.
- [ ] size-limit: `./requisites classifiers` (`{ validateOkpo, validateOkato, validateOktmo }`) ≤ 400 B; `./requisites` gets an explicit `import` list of the v0.1 exports (still ≤ 1.2 kB); add `./requisites, all exports` ≤ 3 kB if not present yet.
- [ ] `scripts/smoke.mjs` checks the new exports (ESM and CJS).
- [ ] Coverage thresholds hold: 100 % lines for `src/requisites/**`, ≥ 95 % for the other modules (`vitest.config.ts`); Python ≥ 95 % overall and 100 % lines for `requisites.py`.
- [ ] Python port in the same PR (ADR 0015 naming: snake_case, keyword-only options, frozen dataclass results, `ValueError` for `RangeError`); `ruff check`, `ruff format --check`, `mypy`, `pytest` pass.
- [ ] `README.md` (Russian) and `python/README.md` document the feature with examples; the README examples are tests/doctests.
- [ ] New domain terms in `GLOSSARY.md`; any decision `docs/spec.md` and the ADRs leave open is recorded as a short ADR.
- [ ] A `minor` changeset; an "Unreleased" entry in `python/CHANGELOG.md`.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass.
- [ ] Needs: maintainer — real OKPO samples (8, 10 and 14 digits, from open sources such as company cards) to add to the fixture; 14-digit samples decide whether a check rule can be added later.

No dependencies.
