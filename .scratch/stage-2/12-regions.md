# `russkit/regions`: subject code → region name

Stage 2 (issue #7). Design: `docs/design/stage-2.md` §L (Q59–Q61), ADR 0020.

## What to build

A new subpath `russkit/regions` (spec §4.6): `regions: Readonly<Record<string, string>>` and `regionName(code): string | undefined`.

- FNS subject codes 01–89 and 91–95 with official names (Article 65 of the Constitution), e.g. `'77'` → «г. Москва», `'02'` → «Республика Башкортостан». Service codes (`99`) have no name.
- New entry in `package.json` `exports`, `tsdown.config.ts`, the root entry (ADR 0001), `scripts/smoke.mjs`.
- Python: `russkit.regions` with `regions` (`MappingProxyType`) and `region_name`; re-exported by `russkit/__init__.py`.

## Acceptance criteria

- [ ] Fixture lists every code and name; both suites check `regionName` for each and `undefined`/`None` for `00`, `90`, `99`, `'7'`, `'077'`.
- [ ] Every name is non-empty and unique.
- [ ] Shared fixture `fixtures/regions.json` (format: ADR 0014; per-feature file: ADR 0017), run by Vitest and pytest.
- [ ] size-limit: `./regions` ≤ 1.6 kB; the root `.` limit raised by the same amount.
- [ ] `scripts/smoke.mjs` checks the new exports (ESM and CJS).
- [ ] Coverage thresholds hold: 100 % lines for `src/requisites/**`, ≥ 95 % for the other modules (`vitest.config.ts`); Python ≥ 95 % overall and 100 % lines for `requisites.py`.
- [ ] Python port in the same PR (ADR 0015 naming: snake_case, keyword-only options, frozen dataclass results, `ValueError` for `RangeError`); `ruff check`, `ruff format --check`, `mypy`, `pytest` pass.
- [ ] `README.md` (Russian) and `python/README.md` document the feature with examples; the README examples are tests/doctests.
- [ ] New domain terms in `GLOSSARY.md`; any decision `docs/spec.md` and the ADRs leave open is recorded as a short ADR.
- [ ] A `minor` changeset; an "Unreleased" entry in `python/CHANGELOG.md`.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass.
- [ ] Needs: maintainer — confirm the code list and names against the current FNS reference (SOUN/SSRF directory) before release.

No dependencies.
