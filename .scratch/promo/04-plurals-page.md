# Docs site: plurals after numbers page

Design: `docs/design/promo.md` Q6, Q16, Q22–Q24. ADR 0025.

## What to build

- Page `sklonenie-posle-chisel/` (ru and en). Russian H1: «Склонение слов после чисел онлайн».
  English H1: "Russian plural forms after numbers".
- Inputs:
  - a number (integers, fractions with `,` or `.`, negatives);
  - three form inputs (`one`, `few`, `many`) with labels «для 1», «для 2», «для 5»;
  - presets from `units` (second … person).
- Output:
  - `pluralize(n, forms)`;
  - `pluralize(n, forms, { format: true })`;
  - `plural(n, forms)`.
- Input kept in the URL hash.
- «Как это работает»: the 11–14 rule, fractions take the `few` form, and agreement with the
  printed number.
- Developer block with catalogue entries `since: { npm: '0.1.0', pypi: '0.1.0' }`. In Python,
  the forms are a tuple.

## Acceptance criteria

- [ ] The README examples reproduce: `1 файл`, `12 файлов`, `1,5 файла`, `3 дня`, `1 234 файла`
      (NBSP).
- [ ] Vitest: number input parsing helper (`1,5` → 1.5) and the view helpers.
- [ ] The `site-snippets` CI job passes for the new entries (tuple forms in Python).
- [ ] `pnpm site:build && pnpm site:check` pass.
- [ ] Manual check: keyboard only and a screen reader.
- [ ] All `ci.yml` checks pass.
- [ ] `npm pack --dry-run` is unchanged.
- [ ] No changeset.

Depends on 01.
