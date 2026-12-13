# 13. Python port: layout, tooling and versioning

Date: 2026-12-14. Status: accepted.

## Context

`docs/spec.md` §9–10 plan a Python port (v0.4) with shared test fixtures. Issue #4 settled the
main points: same repository, Python in `python/`, all four modules with the behaviour of the
TypeScript implementation, `requires-python = ">=3.11"`, uv, the `uv_build` backend, ruff, pytest
with hypothesis, mypy `--strict`, coverage ≥ 95 % (100 % lines for `plural` and `requisites`),
`py.typed`, zero runtime dependencies, independent versioning. This ADR records how those
decisions are carried out and what they left open.

## Decision

- **Layout.** `python/pyproject.toml`, `python/uv.lock`, `python/src/russkit/` with one module
  per subpath (`plural.py`, `words.py`, `requisites.py`, `phone.py`), a private `_number.py`
  for the JavaScript-compatible number text shared by `plural` and `words`, `py.typed`, and
  `__init__.py` re-exporting every module's `__all__`. Tests live in `python/tests/`; the
  README examples are doctests. `python/LICENSE` is a copy of the root `LICENSE`, because a
  wheel can only include license files inside the project directory.
- **Python versions.** `>=3.11` (the issue overrides the spec's 3.9–3.13 classifiers). CI runs
  the full checks on the newest stable CPython and pytest on every version from 3.11 up (3.11 to
  3.15 today); classifiers list the same versions.
- **Tooling.** uv for the environment and lock file (`uv sync --locked` in CI). ruff for lint
  (pycodestyle, pyflakes, isort, bugbear, pyupgrade, simplify, ruff, pytest-style,
  comprehensions, return, naming, pydocstyle) and formatting, line length 100 as in the
  TypeScript code. Cyrillic text is allowed (`RUF001`–`RUF003` off).
- **Coverage.** coverage.py with branch coverage: `fail_under = 95` for the package, and a
  second report limited to `plural.py` and `requisites.py` with `--fail-under=100`, because
  coverage.py has no per-file thresholds.
- **Versioning.** The Python package starts at `0.1.0` and has its own `python/CHANGELOG.md`,
  maintained by hand (changesets is npm-only). The npm package is unaffected.
- **Packaging boundaries.** The npm package ships only `dist` (`files` in `package.json`), so
  neither `fixtures/` nor `python/` is published to npm. The wheel and sdist contain only
  `src/russkit`, `README.md`, `LICENSE` and `pyproject.toml`; the shared fixtures are test data
  and stay in the repository.
- **CI.** `.github/workflows/python.yml` runs on changes to `python/**`, `fixtures/**` and the
  workflow itself: ruff check and format check, mypy, pytest with coverage, `uv build`, and a
  smoke test (`python/scripts/smoke.sh`) that installs the built wheel into a clean virtual
  environment outside the source tree and runs the README examples with `python -m doctest`.
  The TypeScript workflow has no path filter, so it runs on fixture changes too.

## Consequences

A change to `fixtures/` runs both suites, so a behaviour change has to land in both
implementations in one pull request. The repository-wide `oxfmt` also formats
`python/README.md` and `python/pyproject.toml`; ruff formats the Python code.
