# Docs site: full-name declension page

Design: `docs/design/promo.md` Q1, Q6, Q18, Q22–Q24. ADR 0025 (release gating).

## What to build

- Page `sklonenie-fio/` (ru and en). Russian H1: «Склонение ФИО по падежам онлайн». English H1:
  "Decline a Russian full name by case".
- Inputs: last name, first name, middle name, and gender (auto / male / female).
- Output:
  - a table with the six cases as rows (labelled with the Russian case question: «кого? чего?»…)
    and the declined full name from `declineName`;
  - when the gender is auto, the detected gender from `detectGender`, or «не определён» with a
    hint to choose it.
- Each table row has a copy button.
- No URL or storage state (personal data).
- «Как это работает»:
  - which surnames do not decline;
  - double surnames and particles;
  - `оглы`/`кызы`;
  - a note that the rules are a heuristic based on petrovich-rules (MIT): check important
    documents.
- Developer block: `declineName(name, 'dative', { gender })` / `decline_name(name, "dative",
  gender=...)` and `detectGender`. Catalogue entries carry the released versions in `since`:
  npm `0.3.0`, PyPI `0.3.0`, or what the maintainer releases.

## Acceptance criteria

- [ ] The README examples reproduce:
  - [ ] «Иванов Иван Иванович» dative → «Иванову Ивану Ивановичу»;
  - [ ] `detectGender({ first: 'Женя' })` → not determined.
- [ ] Vitest: view helpers (table rows, gender display).
- [ ] The `site-snippets` CI job passes. The Python result is a `dict`; the TS result is an
      object with the same keys.
- [ ] `site:check`'s `since` gate passes, so the release has happened.
- [ ] `pnpm site:build && pnpm site:check` pass.
- [ ] Manual check: keyboard only and a screen reader (the table has `<caption>` and `<th
      scope>`); no URL or storage state.
- [ ] All `ci.yml` checks pass.
- [ ] `npm pack --dry-run` is unchanged.
- [ ] No changeset.
- [ ] `Needs: maintainer`: release npm `0.3.0` and PyPI `0.3.0` first (the same release as
      slice 03).

Depends on 01 and on the 0.3.0 release (npm and PyPI).
