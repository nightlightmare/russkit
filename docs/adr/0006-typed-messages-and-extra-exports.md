# 6. Typed `messages` and additional exported types

Date: 2026-12-12. Status: accepted.

## Context

`docs/spec.md` §4.3 declares `messages: Record<string, string>`. With `noUncheckedIndexedAccess`,
`messages[r.error]` would then be `string | undefined`, and a missing text would not be caught.

## Decision

- `messages` is typed `Record<RequisitesError, string>`, where `RequisitesError` is the union of
  every code any validator returns. `messages[r.error]` is a `string` for every validator's error,
  and the README/zod examples from §7 type-check unchanged. It stays assignable to
  `Record<string, string>`, so the spec's contract still holds.
- Extra type exports beyond §4: `ValidationResult`, `CommonError`, `RequisitesError` from
  `requisites`; `Forms`, `PluralizeOptions`, `Units` from `plural`. `createPlural` keeps the
  spec's `Parameters<typeof pluralize>[2]` option type, which is `PluralizeOptions | undefined`.
