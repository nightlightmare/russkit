# 16. Python release flow: tags and PyPI Trusted Publishing

Date: 2026-12-14. Status: accepted.

## Context

Issue #4: the Python package is versioned independently (first real version `0.1.0`; `0.0.1`
is the PyPI name-reservation stub), and a `release-python.yml` workflow publishes on `py-v*`
tags through PyPI Trusted Publishing (OIDC, no tokens) with attestations. Configuring the
trusted publisher on pypi.org is a manual maintainer step. The npm package keeps its changesets
flow on `main` (`release.yml`).

## Decision

- **Trigger.** Pushing a tag `py-v<version>` runs `.github/workflows/release-python.yml`. The
  `build` job fails unless the tag equals `py-v` + the version in `python/pyproject.toml`, runs
  ruff, mypy and pytest, builds the sdist and wheel with `uv build`, runs the wheel smoke test,
  and uploads `python/dist/` as an artifact. The `publish` job downloads it and runs
  `pypa/gh-action-pypi-publish` with `attestations: true`. Only `publish` has
  `id-token: write`; it runs in the GitHub environment `pypi`.
- **Tags** `py-v*` do not match the npm release workflow (it runs on pushes to `main`), so the
  two packages release independently.
- **Release steps.** Update `version` in `python/pyproject.toml` (`uv version <x.y.z>`), date
  the version's section in `python/CHANGELOG.md`, merge to `main`, then tag
  that commit `py-v<x.y.z>` and push the tag.
- **One-time maintainer setup** (not automated):
  1. On pypi.org, project `russkit` → Publishing → add a GitHub trusted publisher: owner
     `nightlightmare`, repository `russkit`, workflow `release-python.yml`, environment `pypi`.
  2. In the GitHub repository settings, create the environment `pypi` (optionally with
     required reviewers and a `py-v*` tag rule).
  3. Optionally protect `py-v*` tags with a tag ruleset.

## Consequences

No PyPI token is stored anywhere. Until the trusted publisher exists, the `publish` job fails
with an authentication error and nothing is uploaded. Issue #4 pushes no tag, so nothing is
published.
