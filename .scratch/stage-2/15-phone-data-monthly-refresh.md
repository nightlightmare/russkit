# CI: monthly refresh of the phone registry data

Stage 2 of `docs/spec.md` §10 (issue #7). Design: `docs/design/stage-2.md` §N (Q70–Q71), ADR 0021.

## What to build

`.github/workflows/phone-data.yml`:

- `on: schedule: cron '0 4 2 * *'` and `workflow_dispatch`; `permissions: contents: write, pull-requests: write`; `timeout-minutes: 15`; `concurrency: phone-data`.
- Runs `pnpm install --frozen-lockfile` and `pnpm data:phone`; if `git status --porcelain` is empty, stops.
- Otherwise writes a `patch` changeset («Update phone registry data to YYYY-MM-DD») and an "Unreleased" line in `python/CHANGELOG.md`, commits to the branch `data/phone` (force-updated), and opens the pull request with `gh pr create` or updates the existing one. Never auto-merges.
- On failure (network, format, shrink guard) the run fails and nothing is pushed.

## Acceptance criteria

- [ ] The workflow passes `actionlint` (run locally or in CI).
- [ ] A `workflow_dispatch` run on a fork or on the repository opens a data PR (or reports no changes); documented in the PR.
- [ ] `docs/` or the README "Contributing" note explains how data PRs are reviewed and released.
- [ ] Needs: maintainer — enable Settings → Actions → General → "Allow GitHub Actions to create and approve pull requests". Pull requests opened with `GITHUB_TOKEN` do not trigger CI: either re-run checks by closing and reopening the PR, or create a fine-grained token secret `PHONE_DATA_TOKEN` (contents and pull requests: read/write on this repository) for the workflow to use.

Depends on 14.
