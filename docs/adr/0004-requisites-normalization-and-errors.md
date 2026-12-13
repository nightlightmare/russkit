# 4. Requisites: input normalization and error precedence

Date: 2026-12-12. Status: accepted.

## Context

`docs/spec.md` §4.3 lists the error codes and says `normalized` has no spaces or hyphens; §6.3
lists spaces, hyphens, NBSP and full-width digits. The order of checks and the exact set of
stripped characters are open.

## Decision

- Normalization removes all Unicode whitespace (including NBSP and tabs) and the hyphen/dash
  family (`-`, U+2010–U+2015, U+2212 minus, U+FF0D full-width hyphen), and maps full-width digits
  `０`–`９` to ASCII. Nothing else is touched: Cyrillic look-alikes (`О`, `З`) give `not_digits`.
- Checks run in a fixed order and stop at the first failure: `empty` (nothing left after
  normalization) → `not_digits` → `wrong_length` → module-specific code (`checksum`,
  `wrong_prefix`).
- `validateAccount` / `validateCorrAccount` check the account's own format first, then the BIK
  (`invalid_bik` for any BIK error), then the checksum. A form can show the account error even
  when the BIK field is still empty.
- `validateInn` sets `kind` only on valid results (`legal` for 10 digits, `individual` for 12).
- OGRN and OGRNIP use a digit-wise remainder (no `Number` precision loss, no `BigInt` needed).
