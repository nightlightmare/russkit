# requisites: OMS policy, bank card (Luhn) and KIO

Stage 2 of `docs/spec.md` §10 (issue #7). Design: `docs/design/stage-2.md` §H (Q39–Q42), ADR 0019.

## What to build

`validateOmsPolicy`, `validateCard`, `validateKio` in `russkit/requisites` (spec §4.3), file `src/requisites/luhn.ts`, and a private `luhn(digits)` helper in `checksum.ts`.

- OMS policy: 16 digits, Luhn on all 16 (the FFOMS unified-policy rule is the same arithmetic).
- Card: 13–19 digits, Luhn; no payment-system detection.
- KIO: 5 digits, no check digit (`empty`, `not_digits`, `wrong_length`).
- Python: `validate_oms_policy`, `validate_card`, `validate_kio`.

## Acceptance criteria

- [ ] Known Luhn test numbers (public test card numbers such as `4111 1111 1111 1111`, synthetic 16-digit ЕНП values computed by the rule).
- [ ] Mutation test: every single-digit change breaks Luhn; every adjacent transposition except 09↔90 breaks it (documented).
- [ ] Generators of valid OMS and card numbers → always valid.
- [ ] Shared fixture `fixtures/requisites-luhn.json` (format: ADR 0014; per-feature file: ADR 0017), run by Vitest and pytest.
- [ ] size-limit: `./requisites luhn` (`{ validateOmsPolicy, validateCard, validateKio }`) ≤ 350 B; `./requisites, all exports` updated.
- [ ] `scripts/smoke.mjs` checks the new exports (ESM and CJS).
- [ ] Coverage thresholds hold: 100 % lines for `src/requisites/**`, ≥ 95 % for the other modules (`vitest.config.ts`); Python ≥ 95 % overall and 100 % lines for `requisites.py`.
- [ ] Python port in the same PR (ADR 0015 naming: snake_case, keyword-only options, frozen dataclass results, `ValueError` for `RangeError`); `ruff check`, `ruff format --check`, `mypy`, `pytest` pass.
- [ ] `README.md` (Russian) and `python/README.md` document the feature with examples; the README examples are tests/doctests.
- [ ] New domain terms in `GLOSSARY.md`; any decision `docs/spec.md` and the ADRs leave open is recorded as a short ADR.
- [ ] A `minor` changeset; an "Unreleased" entry in `python/CHANGELOG.md`.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass.
- [ ] Needs: maintainer — decide whether to add a few real (consenting or published sample) ЕНП numbers; otherwise synthetic values only. No personal data in the repository.

No dependencies.
