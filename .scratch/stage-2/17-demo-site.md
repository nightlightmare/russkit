# Demo site on GitHub Pages: requisites, amount in words, phones

Stage 5 of `docs/spec.md` §10 (issue #7), designed with stage 2. Design: `docs/design/stage-2.md` §Q (Q83–Q90), ADR 0024. Mirrors the llmmend playground setup.

## What to build

- `site/` with `vite.config.mjs` (`base: '/russkit/'`, root = generated pages, aliases `russkit/<module>` → `src/<module>/index.ts`), `pages.mjs` (three static pages with title, description, canonical URL, Open Graph tags; `sitemap.xml`, `robots.txt`), `src/` (vanilla TypeScript, one script per page plus shared DOM helpers and CSS).
- Pages (Russian UI, `lang="ru"`):
  - `/russkit/` «Проверка реквизитов»: INN, KPP, OGRN, OGRNIP, SNILS, BIK, settlement and correspondent accounts with live validation, the `messages` text for errors, the normalized value;
  - `/russkit/summa-propisyu/` «Сумма прописью»: amount, currency, `minor`, `capitalize`, `zeroMinor`; input kept in the URL hash;
  - `/russkit/telefon/` «Форматирование телефонов»: `parsePhone` result, the four `formatPhone` styles, an as-you-type input.
- No URL state or storage for requisites; nothing is sent anywhere. Optional GoatCounter when the `GOATCOUNTER` repository variable is set (only a `[a-z0-9-]+` code is accepted).
- Scripts `site:dev` and `site:build`; `vite` as a devDependency; `.gitignore` adds `site/dist` and `site/.pages`.
- `.github/workflows/pages.yml` (build: checkout, pnpm, Node 24, `pnpm site:build`, `actions/upload-pages-artifact` from `site/dist`; deploy: `actions/deploy-pages` in the `github-pages` environment, `pages: write` and `id-token: write` on that job only; `concurrency: pages`, `cancel-in-progress: false`).
- `ci.yml`: `pnpm site:build` in the `check` job.
- README: a «Демо» link to https://nightlightmare.github.io/russkit/.

## Acceptance criteria

- [ ] `pnpm site:build` passes locally and in CI; the build output has the three pages, `sitemap.xml` and `robots.txt`.
- [ ] Vitest tests for the pure view helpers in `site/src` (coverage thresholds stay limited to `src/**`).
- [ ] Manual check in Chrome, Firefox, Safari and one mobile browser, noted in the PR; keyboard navigation and labels for every input.
- [ ] `pnpm typecheck && pnpm lint && pnpm format:check && pnpm coverage && pnpm build && pnpm smoke && pnpm check:publish && pnpm size` pass; the npm package contents are unchanged (`files: ["dist"]`).
- [ ] No changeset needed (the package does not change).
- [ ] Needs: maintainer — Settings → Pages → Source: "GitHub Actions"; optionally create the `GOATCOUNTER` repository variable and add the site URL to the repository's About.

No dependencies (shows shipped v0.1–v0.4 features only).
