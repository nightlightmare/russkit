# 21. Phone: landline regions and the `russkit/phone-operators` data

Date: 2026-12-14. Status: accepted. Makes an exception to ADR 0001.

## Context

`docs/spec.md` §10 asks for the region of landline numbers (a compact code table) and an optional
`russkit/phone-operators` subpath with ranges from the numbering-plan registry of the Ministry of
Digital Development, refreshed monthly in CI. ADR 0011 keeps operator and region data out of the
core. The registry has moved between URLs over the years, and mobile numbers can be ported
between operators and regions.

## Decision

- **`phoneRegion(input)`** in `russkit/phone` returns the subject code (ADR 0020) of a Russian
  landline number whose 3-digit ABC code belongs to exactly one subject in the registry; `null`
  otherwise (mobile, 8xx, Kazakhstan, shared codes, unparsable input). `ParsedPhone` is unchanged.
- **`phoneOperator(input)`** in `russkit/phone-operators` returns `{ operator, region, inn? }` for
  RU mobile (DEF 9xx) numbers: the operator the range was **allocated** to and the registry's own
  region text. It does not know about porting; the README says so. `dataVersion` is the registry
  date.
- **One pipeline.** `scripts/phone-data.mjs` downloads the registry files (URL in one constant;
  `AbortSignal.timeout(60_000)` per request), fails on a non-200 response, an unexpected header or
  a shrink of more than 10 %, and writes `src/phone/regions.ts`, `src/phone-operators/data.ts` and
  the matching Python data modules from one intermediate JSON. Ranges are merged, strings
  de-duplicated, starts delta-encoded in base 36, and looked up by binary search.
- **Monthly refresh.** `.github/workflows/phone-data.yml` (cron on the 2nd of each month and
  `workflow_dispatch`) runs the script and, if the output changed, opens or updates one pull
  request from `data/phone` with a `patch` changeset. A human merges it; nothing is auto-merged.
- **Not in the root entry.** `russkit/phone-operators` is not re-exported by `.` (an exception to
  ADR 0001), and Python's `russkit/__init__.py` does not import `russkit.phone_operators`: in
  Node, `import 'russkit'` would otherwise load the whole data set. Its size-limit entry is set to
  the measured size plus 15 % (upper bound 60 kB min+gzip).

## Consequences

The core `phone` module gains only the ABC table. Operator data is as fresh as the last merged
data PR on npm and the last `py-v*` tag on PyPI. If the registry disappears or changes format,
the monthly job fails visibly and the published data stays as it was.
