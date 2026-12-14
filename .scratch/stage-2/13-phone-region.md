# phone: landline region (`phoneRegion`) and the registry data script

Stage 2 of `docs/spec.md` §10 (issue #7). Design: `docs/design/stage-2.md` §M (Q62–Q65), ADR 0021.

## What to build

- `scripts/phone-data.mjs` (`pnpm data:phone`): downloads the ABC-3xx/4xx/8xx files of the numbering-plan registry (URL in one constant, `AbortSignal.timeout(60_000)` per request), fails on non-200, an unexpected header row or a > 10 % shrink, and writes `src/phone/regions.ts` (ABC code → subject code where every range of the code maps to one subject) and `python/src/russkit/_phone_regions_data.py` from one intermediate JSON. The registry's region names are mapped to subject codes by an explicit table in the script; unmapped names fail the run.
- `phoneRegion(input: string): string | null` in `russkit/phone` (spec §4.4); `null` for mobile, 8xx, Kazakhstan, shared codes, unparsable input. `ParsedPhone` unchanged.
- Python: `phone_region(text) -> str | None`.

## Acceptance criteria

- [ ] Fixture: 495, 499 → `'77'`; 812 → `'78'`; 343 → `'66'`; a mobile number, 800, a KZ number and junk → `null`.
- [ ] Script tests (Vitest, no network): parsing a small sample CSV, the region-name mapping, the shrink guard, deterministic output.
- [ ] Shared fixture `fixtures/phone-region.json` (format: ADR 0014; per-feature file: ADR 0017), run by Vitest and pytest.
- [ ] size-limit: `./phone` gets an explicit `import` of the v0.3 exports (≤ 1 kB, unchanged); `./phone region` (`{ phoneRegion }`) ≤ 1 kB; `./phone, all exports` ≤ 1.5 kB.
- [ ] `scripts/smoke.mjs` checks the new exports (ESM and CJS).
- [ ] Coverage thresholds hold: 100 % lines for `src/requisites/**`, ≥ 95 % for the other modules (`vitest.config.ts`); Python ≥ 95 % overall and 100 % lines for `requisites.py`.
- [ ] Python port in the same PR (ADR 0015 naming: snake_case, keyword-only options, frozen dataclass results, `ValueError` for `RangeError`); `ruff check`, `ruff format --check`, `mypy`, `pytest` pass.
- [ ] `README.md` (Russian) and `python/README.md` document the feature with examples; the README examples are tests/doctests.
- [ ] New domain terms in `GLOSSARY.md`; any decision `docs/spec.md` and the ADRs leave open is recorded as a short ADR.
- [ ] A `minor` changeset; an "Unreleased" entry in `python/CHANGELOG.md`.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass.
- [ ] Needs: maintainer — confirm the current canonical download URL of the registry (Ministry of Digital Development open data; formerly `rossvyaz.ru/data/*.csv`) and that its licence allows redistribution in an MIT package.

No dependencies.
