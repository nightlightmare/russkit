# llms.txt and llms-full.txt generated from the READMEs

Design: `docs/design/promo.md` Q31, Q33–Q37. ADR 0026. Modelled on llmmend's `scripts/llms.mjs`.

## What to build

- `scripts/slug.mjs`: GitHub's heading slug, Unicode-aware.
  - It lower-cases, keeps `\p{L}`, `\p{N}`, `-`, `_` and spaces (everything else is dropped),
    turns spaces into `-`, and adds `-1`, `-2` to duplicates.
  - Do not copy llmmend's ASCII `\w` version: it drops Cyrillic.
- `scripts/llms.mjs`: `node scripts/llms.mjs` writes the files, and `--check` fails if either is
  stale, naming the file and the command to fix it.
- `llms.txt` (English frame, llmstxt.org format):
  - `# russkit`;
  - a blockquote: the package.json `description` plus "TypeScript (npm) and Python (PyPI) with
    the same behaviour; zero dependencies";
  - one paragraph:
    - `npm i russkit` / `pip install russkit`;
    - import by subpath (`russkit/requisites`) or module (`russkit.requisites`);
    - validators never throw: check `.valid` and map `.error` with `messages`;
    - pass money as strings or minor units;
    - Python names are snake_case;
  - one H2 per module (`russkit/plural`, `russkit/words`, `russkit/requisites`, `russkit/phone`,
    `russkit/regions`, `russkit/names`). Each README H2/H3 section that belongs to the module
    becomes two list items:
    - `[<heading> (TypeScript)](https://github.com/nightlightmare/russkit/blob/main/README.md#<slug>): <names>`;
    - `[<heading> (Python)](https://github.com/nightlightmare/russkit/blob/main/python/README.md#<slug>): <names>`.

    `<names>` are the identifiers imported or called in that section's code blocks. They are
    kept only if exported from `src/<module>/index.ts` (TS) or listed in the module's `__all__`
    in `python/src/russkit/<module>.py`, which is read as text. A README section that maps to no
    module, or a code name that is not exported, fails the generator with a clear message.

  - `## Optional`:
    - `llms-full.txt`;
    - `CHANGELOG.md` and `python/CHANGELOG.md`;
    - the site `https://nightlightmare.github.io/russkit/`.
- `llms-full.txt`: `# russkit (TypeScript, npm)` followed by `README.md`, then
  `# russkit (Python, PyPI)` followed by `python/README.md`, with the badge blocks and the python
  «Для мейнтейнеров» section stripped. README headings are demoted one level under the new H1s.
- Generate and commit both files at the repo root.
- `package.json`:
  - `files: ["dist", "llms.txt", "llms-full.txt"]`;
  - script `check:docs` = `node scripts/llms.mjs --check`.
- `ci.yml` `check` job runs `pnpm check:docs`.
- If slice 01 has landed: in `site/vite.config.mjs` the llms copies become required (not
  optional), and `site:check`'s byte-identical comparison becomes mandatory.
- Docs:
  - `docs/spec.md` §5 tree (`scripts/llms.mjs`, `scripts/slug.mjs`, the root llms files) and §8
    npm specifics (the `files` list);
  - a checklist line in `.github/PULL_REQUEST_TEMPLATE.md`: "README changed → ran
    `node scripts/llms.mjs`".

## Acceptance criteria

- [ ] Vitest `test/scripts/slug.test.ts`:
  - [ ] `Сумма прописью` → `сумма-прописью`;
  - [ ] `Регион и тип по ИНН, ОГРН и КПП` → `регион-и-тип-по-инн-огрн-и-кпп`;
  - [ ] `` `russkit/names` `` and duplicates.

  Expected anchors are copied from github.com once, by hand, noted in the PR.

- [ ] Vitest for the generator's pure parts (sections → module mapping, name extraction,
      badge/maintainer stripping): run on small fixture READMEs.
- [ ] `node scripts/llms.mjs --check` passes, and fails after a one-word README edit (shown in
      the PR).
- [ ] `llms.txt` passes a structural test: exactly one H1, a blockquote, H2 sections whose items
      are `- [name](url): notes`, and every URL absolute.
- [ ] `npm pack --dry-run` lists exactly `dist/…`, `README.md`, `LICENSE`, `package.json`,
      `llms.txt` and `llms-full.txt`.
- [ ] `pnpm check:publish` and `pnpm size` pass (budgets unchanged).
- [ ] All `ci.yml` checks pass.
- [ ] No changeset. The `files` change rides along with the next npm release; mention it in the
      PR description so the release notes can say so.

No dependencies. The site copy part depends on 01; if 01 is not merged yet, 01 picks it up.
