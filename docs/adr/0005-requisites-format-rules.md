# 5. Requisites without a control number: KPP, BIK, and the SNILS threshold

Date: 2026-12-12. Status: accepted.

## Context

The spec says only "KPP format" and "BIK format", and that the SNILS checksum applies to numbers
greater than 001-001-998.

## Decision

- **KPP**: 9 characters, `NNNN PP NNN`: 4 digits (tax office code), 2 characters that are digits
  or Latin capital letters (reason code; letters are allowed since 2013), 3 digits. Lower-case
  letters are upper-cased in `normalized`. Every format problem is `wrong_format`.
- **BIK**: 9 digits starting with `00`–`04` (`04` for banks and Bank of Russia divisions, `00`–`03`
  for Federal Treasury accounts). Any other first two digits give `wrong_prefix`. A BIK has no
  control number.
- **SNILS**: the control number is checked only when the first 9 digits as a number are greater
  than `001001998`; smaller numbers predate the control number and are accepted with any last two
  digits. Sums of 100 and 101 give `00`; sums above 101 are taken mod 101 (and 100 again gives
  `00`).
- **`formatSnils`** formats any input that normalizes to 11 digits as `XXX-XXX-XXX YY`, without
  checking the control number; any other input is returned unchanged, so it is safe to call on
  partial user input.
