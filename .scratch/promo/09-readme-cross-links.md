# README: "More from nightlightmare" and a first-screen example

Design: `docs/design/promo.md` Q28, Q38, Q40.

## What to build

- `README.md`:
  - right after the `npm i russkit` block, before the module table, a 6-line TS example:
    `pluralize`, `amountInWords`, `validateInn(...).valid`, `formatPhone` and `declineName`.
    Each line ends with a result comment, copied from existing README examples;
  - a new H2 «Другие библиотеки nightlightmare» right before «Лицензия»:
    - [llmmend](https://github.com/nightlightmare/llmmend) — починка JSON и разбор стримов от любого LLM-провайдера (TypeScript и Python)
    - [promisepilot](https://github.com/nightlightmare/promisepilot) — повторы, лимитер, debounce, circuit breaker и fetch; AbortSignal-first, без зависимостей
    - [frontstash](https://github.com/nightlightmare/frontstash) — типизированное хранилище в браузере, экспорт CSV и XLSX, который правильно открывается в Excel, скачивание файлов
  - at the end of the "English" section, a paragraph "More from nightlightmare:" with:
    - [llmmend](https://github.com/nightlightmare/llmmend) — repair JSON and parse streams from any LLM provider (TypeScript and Python)
    - [promisepilot](https://github.com/nightlightmare/promisepilot) — retry, limiter, debounce, circuit breaker and fetch, AbortSignal-first, zero dependencies
    - [frontstash](https://github.com/nightlightmare/frontstash) — typed browser storage, CSV and XLSX export that opens correctly in Excel, downloads
- `python/README.md`:
  - the same Python example after `pip install russkit`, as a doctest (`>>>` lines), so pytest
    runs it;
  - the same Russian section before «Лицензия»;
  - the same English lines at the end.
- All links absolute: npm and PyPI render the READMEs off GitHub.
- If slice 08 has landed, regenerate `llms.txt` / `llms-full.txt` (`node scripts/llms.mjs`).

## Acceptance criteria

- [ ] `cd python && uv run pytest` passes, including the new README doctest.
- [ ] The TS first-screen lines match outputs already asserted by existing tests. The PR lists
      the test for each line.
- [ ] No relative links added (`grep -n '](\./' README.md python/README.md` shows only the
      existing `./python/README.md` link, which GitHub renders; npm rewrites repository-relative
      links).
- [ ] `pnpm check:docs` passes if slice 08 has landed.
- [ ] All `ci.yml` and `python.yml` checks pass.
- [ ] No changeset and no version bump. `README.md` ships in the npm tarball and
      `python/README.md` is the PyPI long description; both ride along with the next npm and
      PyPI releases. Say so in the PR description.

No dependencies.
