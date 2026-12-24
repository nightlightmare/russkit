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

## Amendment (2026-12-24, issues #73 and #74)

- **BIK**: the first digit is `0` (direct participant of the payment system), `1` (indirect
  participant) or `2` (other Bank of Russia client); digits 2–9 are an unstructured identifier
  (Bank of Russia Regulation 876-П of 03.12.2025, annex 5). `validateBik` therefore accepts any
  9 digits starting with `0`–`2` instead of `00`–`04`; other first digits stay `wrong_prefix`.
- **Treasury accounts**: an account starting with `0` is not a bank account and has no control
  key (Bank of Russia, <https://cbr.ru/explan/eks/>, question 32). `validateAccount` checks its
  format and the BIK, not the sum. `validateCorrAccount` is unchanged: the single treasury
  account (`40102…`) is written in the correspondent account field and carries a key.
- **Consequence**: a typo that turns the first digit of a bank account into `0` is no longer
  detected. No balance account starts with `0`, so the first digit alone separates the two.
