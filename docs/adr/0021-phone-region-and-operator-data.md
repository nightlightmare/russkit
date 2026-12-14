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

## Amendment (2026-12-14, `phoneRegion` implementation)

**"Belongs to exactly one subject" is replaced by "holds at least two thirds of the code's
capacity".** In the registry no ABC code of Moscow is pure: 495 is about 89 % г. Москва and 11 %
Московская область by capacity (Химки, Мытищи, Люберцы… have 495 numbers), so the literal rule
gives `null` for 495 and contradicts the spec's own example (`'+7 (495) 123-45-67'` → `'77'`).
Per-number ranges would fit the data but not the 1 kB budget. The script therefore sums the
capacity of each code by subject; the code maps to a subject with at least 2/3 of it. Rows that
name no single subject (the whole country, a federal district, several subjects, a municipality
written without its subject) count against every subject. In the data every geographic code is
practically one subject (≥ 99 %) except 495 (77) and 818 (95 % Архангельская область, 5 %
Ненецкий автономный округ → `'29'`); 80x codes are mostly «Российская Федерация» and give
`null`. The README says that a minority of numbers of a code may be in a neighbouring subject.

**Region names.** The script reads the «Территория ГАР» column when present, else «Регион»; a
cell is a comma list of `place|…|subject` paths, sometimes joined with `*`, and the subject is
the last part. Names are compared after normalizing spaces, hyphens, `обл.`, `АО` and `город`;
`SUBJECTS` lists the registry spellings of each subject code (ADR 0020) and `NOT_SUBJECTS` the
known texts that name no single subject. Any other name fails the run, so a new spelling is a
reviewed one-line change rather than a silent `null`.

**Formats and files.** The script accepts the current header (`АВС/ DEF;От;До;Емкость;Оператор;
Регион;Территория ГАР;ИНН`) and the legacy one without the last two columns. It writes the
intermediate JSON to `scripts/data/phone-regions.json` (committed: the shrink guard compares with
it, and reviewers see data changes as a diff of codes) and renders `src/phone/regions.ts` and
`python/src/russkit/_phone_regions_data.py` from it, as one string of 5-digit entries (ABC code +
subject code) looked up by a linear scan: 91 entries, so no delta encoding or binary search is
needed. `--input <dir>` reads local copies instead of downloading.

**Access.** `opendata.digital.gov.ru` uses a certificate of the Russian Trusted Root CA, which
Node does not trust by default (`NODE_EXTRA_CA_CERTS=<pem>` is needed), and answers 403 to
requests from outside Russia, including GitHub-hosted runners. The monthly workflow (stage-2 Q70)
will need a runner or proxy with access, or a maintainer runs `pnpm data:phone --input <dir>`
with files downloaded by hand. The table first committed was generated from a 2020 copy of the
registry files (legacy header) because the host was not reachable; checked against a 2026
derived data set, it lacks only the codes of the subjects added in 2022 (810, 856, 857, 860),
which give `null` until the next run. `Needs: maintainer` — re-run the script on the current
registry and confirm the URL. The registry's terms of use (opendata.digital.gov.ru/terms, the
standard open-data terms) allow copying, modifying and redistributing the data, including
commercially.

## Consequences

The core `phone` module gains only the ABC table. Operator data is as fresh as the last merged
data PR on npm and the last `py-v*` tag on PyPI. If the registry disappears or changes format,
the monthly job fails visibly and the published data stays as it was.
