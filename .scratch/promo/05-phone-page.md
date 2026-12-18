# Docs site: phone formatting page

Design: `docs/design/promo.md` Q6, Q17, Q22–Q24. ADR 0025.

## What to build

- Page `telefon/` (ru and en). Russian H1: «Форматирование телефонных номеров +7 онлайн».
  English H1: "Format Russian +7 phone numbers".
- Parse field. Shows the `parsePhone` result:
  - `e164`, `type`, `country`;
  - the four `formatPhone` styles (`e164`, `national`, `international`, `mask`);
  - for landlines, `phoneRegion` with `regionName`;
  - «Номер не распознан» for `null`.
- A separate as-you-type field driven by `formatAsYouType`. Caret handling keeps deletion
  natural.
- No URL or storage state (a phone number is personal data).
- «Как это работает»: a leading 8 versus +7, the extra eight, and Kazakhstan 6xx/7xx.
- Developer block:
  - `parsePhone`, `formatPhone` and `formatAsYouType`: `since: { npm: '0.1.0', pypi: '0.1.0' }`;
  - `phoneRegion`: `since: { npm: '0.2.0', pypi: '0.2.0' }`.

## Acceptance criteria

- [ ] The README examples reproduce:
  - [ ] `8 (912) 345-67-89` → `+79123456789`;
  - [ ] `formatAsYouType('+7912345')` → `+7 (912) 345`;
  - [ ] `+7 (495) 123-45-67` → region 77 «г. Москва».
- [ ] Vitest: view helpers and the caret-position helper of the as-you-type field.
- [ ] The `site-snippets` CI job passes for the new entries.
- [ ] `pnpm site:build && pnpm site:check` pass.
- [ ] Manual check:
  - [ ] keyboard only and a screen reader (the as-you-type field announces its value);
  - [ ] typing and deleting on a mobile keyboard;
  - [ ] no URL or storage state.
- [ ] All `ci.yml` checks pass.
- [ ] `npm pack --dry-run` is unchanged.
- [ ] No changeset.

Depends on 01.
