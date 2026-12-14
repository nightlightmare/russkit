# `russkit/phone-operators`: operator and region of mobile ranges

Stage 2 of `docs/spec.md` §10 (issue #7). Design: `docs/design/stage-2.md` §N (Q66–Q69, Q72–Q73), ADR 0021.

## What to build

- Extend `scripts/phone-data.mjs` to the DEF-9xx file: merge adjacent ranges with the same operator/region, de-duplicate strings, delta-encode starts in base 36; write `src/phone-operators/data.ts` and `python/src/russkit/_phone_operators_data.py` from the same intermediate JSON; set `dataVersion` to the registry date.
- New subpath `russkit/phone-operators` (spec §4.7): `phoneOperator(input)` → `{ operator, region, inn? } | null` by binary search; `dataVersion`. Not re-exported from the root entry or from `russkit/__init__.py` (ADR 0021).
- README: the result is the allocation, not the current operator after porting; how fresh the data is.
- Python: `russkit.phone_operators` with `phone_operator(text)` (frozen dataclass `PhoneOperator` or `None`) and `data_version`.

## Acceptance criteria

- [ ] Fixture with lookups at the start, end and middle of several ranges and in a gap (`null`), taken from the committed data.
- [ ] Encoder round-trip test (decode(encode(x)) = x) for the script; property: every range start and end resolves to its operator.
- [ ] Smoke test imports the subpath; the root entry does not contain the data (size of `.` unchanged).
- [ ] Shared fixture `fixtures/phone-operators.json` (format: ADR 0014; per-feature file: ADR 0017), run by Vitest and pytest.
- [ ] size-limit: `./phone-operators` set to measured + 15 %, at most 60 kB min+gzip (ADR 0002 amendment noting the measured value).
- [ ] `scripts/smoke.mjs` checks the new exports (ESM and CJS).
- [ ] Coverage thresholds hold: 100 % lines for `src/requisites/**`, ≥ 95 % for the other modules (`vitest.config.ts`); Python ≥ 95 % overall and 100 % lines for `requisites.py`.
- [ ] Python port in the same PR (ADR 0015 naming: snake_case, keyword-only options, frozen dataclass results, `ValueError` for `RangeError`); `ruff check`, `ruff format --check`, `mypy`, `pytest` pass.
- [ ] `README.md` (Russian) and `python/README.md` document the feature with examples; the README examples are tests/doctests.
- [ ] New domain terms in `GLOSSARY.md`; any decision `docs/spec.md` and the ADRs leave open is recorded as a short ADR.
- [ ] A `minor` changeset; an "Unreleased" entry in `python/CHANGELOG.md`.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass.
- [ ] Python wheel size checked in the PR description.

Depends on 13.
