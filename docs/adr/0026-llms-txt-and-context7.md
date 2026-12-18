# 26. Files for AI assistants: llms.txt, llms-full.txt and context7.json

Date: 2026-12-18. Status: accepted.

## Context

The portfolio promotion research (§1.11, §5) asks every library for `llms.txt` / `llms-full.txt`
and a Context7 claim. llmmend generates its files from `docs/api.md` with `scripts/llms.mjs`,
checks them in CI and ships them in the npm package. russkit has no English API reference: its
reference documentation is `README.md` (TypeScript) and `python/README.md` (Python), both in
Russian (CLAUDE.md).

## Decision

- **Generation.** `scripts/llms.mjs` writes both files from the two READMEs; `--check` fails when
  they are stale.
  - `pnpm check:docs` runs the check in `ci.yml`, which has no path filter, so edits to either
    README are covered.
  - The `llms.txt` frame is English (llmstxt.org format: H1, blockquote, a short paragraph, one
    H2 per module, `## Optional`).
  - Each module lists a TypeScript and a Python link to its README heading on GitHub. The notes
    give the public names used in that section's code, cross-checked against `src/<module>`
    exports and the Python module's `__all__`.
  - `llms-full.txt` is the two READMEs, with badges and the maintainer section stripped.
- **Anchors.** GitHub's slug rule is implemented Unicode-aware (`\p{L}\p{N}`), so Cyrillic
  headings keep their anchors. It lives in `scripts/slug.mjs`, shared with the site's docs pages.
- **Distribution.**
  - Both files are checked in at the repo root and copied into the site at `/russkit/`.
  - They are added to npm `files` (`["dist", "llms.txt", "llms-full.txt"]`), as llmmend does,
    so assistants find them in `node_modules`. This does not touch `dist/` or any size budget,
    and it rides along with the next npm release.
  - They are not in the wheel or sdist (ADR 0013 layout).
- **Context7.** `context7.json` at the repo root holds exactly the two fields Context7's
  claiming page documents:
  - `url`: `https://context7.com/nightlightmare/russkit`;
  - `public_key`: from the maintainer's claim modal.

  Title, description, excluded folders and rules are set in the Context7 UI;
  `docs/design/promo.md` Q50 proposes the values. The file is outside npm `files` and the wheel.

## Consequences

- A README edit without `node scripts/llms.mjs` fails CI, and the fix is one command.
- `llms-full.txt` is mostly Russian prose with code. Assistants read it fine, but it is not an
  English reference; if one is written later, the generator switches its source.
- The npm tarball grows by the size of the two text files (tens of kB uncompressed). Bundle size
  is unaffected.
- Context7 settings live outside the repository. Changing them is a maintainer step in the
  Context7 UI.
