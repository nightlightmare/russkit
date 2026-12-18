# 24. Demo site on GitHub Pages

Date: 2026-12-14. Status: accepted. Amended by ADR 0025 (bilingual docs site, no analytics, no robots.txt).

## Context

`docs/spec.md` §10 (stage 5) plans an online demo on GitHub Pages: requisites validation and
amounts in words, "an SEO page in its own right". The maintainer asked to mirror the setup of the
sibling project llmmend (a `site/` Vite app, a `pages.yml` workflow, CI building the site on pull
requests) and to add phone formatting, with a Russian UI.

## Decision

- `site/` holds a vanilla TypeScript app built by Vite (`site/vite.config.mjs`, `base:
  '/russkit/'`). `site/pages.mjs` writes three static pages, each with its own title, description,
  canonical URL and Open Graph tags: `/russkit/` (requisites), `/russkit/summa-propisyu/` (amount
  in words), `/russkit/telefon/` (phone parsing, styles and as-you-type). It also emits
  `sitemap.xml` and `robots.txt`. `russkit/<module>` imports are aliased to `src/`, so the site
  runs the current code. `vite` is a devDependency; the site has no runtime dependencies.
- Russian UI only. Everything runs in the browser and nothing is sent anywhere; requisites are
  never put in the URL (SNILS is personal data); the amount page keeps its input in the hash. An
  optional cookie-free GoatCounter counter is added only when the repository variable
  `GOATCOUNTER` is set.
- `.github/workflows/pages.yml` builds on push to `main` (and `workflow_dispatch`), uploads
  `site/dist` and deploys in the `github-pages` environment; only the deploy job has `pages:
  write` and `id-token: write`. `ci.yml` runs `pnpm site:build` on pull requests.
- The site shows shipped features only, so it does not depend on stage 2. It is not part of the
  npm package (`files: ["dist"]`).

## Consequences

The site URL is https://nightlightmare.github.io/russkit/. Enabling Pages with the "GitHub
Actions" source is a one-time maintainer step; until then the deploy job fails and nothing else
is affected.
