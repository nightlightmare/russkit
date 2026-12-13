# 11. Phone: country and type by prefix

Date: 2026-12-13. Status: accepted.

## Context

`docs/spec.md` §4.4 and §5 give a compact table: 9xx mobile RU, 3xx/4xx/8xx landline RU, 6xx/7xx
Kazakhstan, and no operator data in the core. `ParsedPhone.type` also allows `'unknown'`, which
the table does not use. Codes starting with 0, 1, 2 and 5 are not covered.

## Decision

The first digits of the 10-digit national number decide:

| Code               | `country` | `type`     |
| ------------------ | --------- | ---------- |
| 9xx                | `RU`      | `mobile`   |
| 3xx, 4xx, 8xx      | `RU`      | `landline` |
| 70x, 747, 77x      | `KZ`      | `mobile`   |
| 71x, 72x           | `KZ`      | `landline` |
| other 6xx, 7xx     | `KZ`      | `unknown`  |
| 0xx, 1xx, 2xx, 5xx | —         | `null`     |

- 8xx includes toll-free 800 and other non-geographic codes; they are reported as `landline`
  rather than adding a fourth type the spec does not have.
- Kazakhstan mobile codes are 700–708, 747 and 771–778; 70x and 77x are matched as whole
  blocks. Geographic codes there start with 71 and 72. `unknown` covers the rest of the
  Kazakhstan blocks.
- No operator, region or ported-number data (spec §10 plans that as a separate subpath).

## Consequences

`isValidPhone(v, { type: 'mobile' })` accepts RU 9xx and the KZ mobile blocks only. A number
with a valid prefix but an unassigned range is still valid; the table checks the plan, not
the allocation.
