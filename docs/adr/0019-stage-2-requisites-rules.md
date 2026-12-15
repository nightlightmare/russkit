# 19. Requisites: rules for the stage 2 identifiers

Date: 2026-12-14. Status: accepted.

## Context

`docs/spec.md` §10 lists OKPO, OKTMO, OKATO ("formats, and check digits for those that have
them"), the OMS policy and card numbers (Luhn), KIO, passport, driver's licence, STS and PTS
formats, licence plates, VIN (optional check digit) and "KPP validation that takes the
registration reason code into account". A wrong check rule rejects real values, which is worse
than no check.

## Decision

- **OKPO**: 8 digits (legal entities) or 10 (sole proprietors) with a check digit by the Rosstat
  method: weights 1, 2, 3… (cycling 1–10) over the preceding digits, sum mod 11; on remainder 10,
  weights 3, 4, 5… (cycling) and mod 11 again; still 10 → 0. Reference `47296611`. 14-digit codes
  of separate subdivisions are accepted by format only: no authoritative check rule was found.
- **OKATO** (2, 5, 8 or 11 digits) and **OKTMO** (8 or 11 digits): format only. Their control
  numbers are published in a separate column and are not written as part of the code.
- **OMS policy**: 16 digits, Luhn. The FFOMS rule for the unified policy number (double the number
  formed by the odd-position digits from the right, add the remaining digits, sum the digits,
  complement to 10) is arithmetically the same as Luhn.
- **Bank card**: 13–19 digits, Luhn; no payment-system detection.
- **KIO**: 5 digits, no check digit. Foreign organizations with an INN starting `9909` are
  covered by `validateInn` and `innInfo`.
- **Passport**: 10 digits (series 4 + number 6), no series semantics; `formatPassport` prints
  `45 09 123456` like `formatSnils`. **Driver's licence** and **STS**: 2 digits, 2 digits or 2
  letters of the plate alphabet, 6 digits. **PTS**: paper (2 digits, 2 letters, 6 digits) or
  electronic (15 digits), reported as `kind`.
- **Licence plate**: type 1 of GOST R 50577 only (letter, 3 digits, 2 letters, region of 2 digits
  or 3 digits starting with 1–9; `000` is invalid). The plate alphabet is А В Е К М Н О Р С Т У Х;
  Latin twins are mapped to Cyrillic in `normalized`. `region` is the plate region code as
  written, not a subject code.
- **VIN**: 17 characters of `0-9A-Z` without I, O, Q; Cyrillic look-alikes are mapped to Latin
  first. The ISO 3779 / 49 CFR 565 check digit (position 9) is checked only with `{ checkDigit:
  true }`, because only North American VINs must have one.
- **KPP**: the reason code `00` is now `wrong_format`; digits and Latin letters stay allowed (ADR
  0005). `kppInfo` reports `foreign: true` for numeric reasons 51–99 (01–50 and letters are
  Russian organizations).
- **No new error codes**: every new validator uses `empty`, `not_digits`, `wrong_length`,
  `checksum` or `wrong_format`, so `RequisitesError` and `messages` are unchanged. Normalization
  and error precedence follow ADR 0004; letter-bearing values are also upper-cased.

## Amendment (2026-12-14, OKPO, OKATO and OKTMO implemented)

- "Cycling 1–10" applies to both passes: after weight 10 comes 1. For a 10-digit OKPO the second
  pass uses 3, 4, …, 10, 1 over the nine leading digits (fixture value `1984634645`); weight 11
  would give a different digit.
- The Rosstat method is a private helper `rosstatKey` in `src/requisites/checksum.ts` (Python:
  `_rosstat_key`), so a confirmed 14-digit rule can reuse it.
- Collisions: a single-digit typo goes undetected only when the original or the typo has
  first-pass remainder 10, so that the second pass (or the 10 → 0 rule) yields the same digit.
  `fixtures/requisites-classifiers.json` lists such pairs, including one for the reference
  `47296611` (`46296611`), and the suites check this condition for generated values.
- Python names the error type of the format-only validators `FormatError` (`Literal["empty",
  "not_digits", "wrong_length"]`), like `KppError` and `BikError`; TypeScript spells the union
  inline, as the spec does.
- Real OKPO samples (8, 10 and 14 digits) from open sources are still to be added to the fixture
  by the maintainer; the 14-digit ones decide whether a check rule can be added.

## Consequences

A 14-digit OKPO with a typo is accepted; when real samples confirm a rule, adding the check is a
minor change. The KPP change can turn a previously valid `XXXX00XXX` into `wrong_format`; no
such KPP is issued, so the changeset notes it as a fix.

## Amendment: licence plate details (issue #25)

Date: 2026-12-14.

- **Normalization.** ADR 0004's `normalize` runs first, so dashes, NBSP and full-width digits are
  handled as in every other validator (`С-555-ММ-78` → `С555ММ78`); then `|` is removed, the value
  is upper-cased and the Latin twins are mapped to Cyrillic. Spec §4.3 named only spaces and
  `|`; removing dashes too follows Q54 ("one behaviour across validators").
- **Errors.** `empty` when nothing is left after normalization; any other mismatch, including
  `000`, a letter outside the alphabet, a 1- or 4-digit region, a 3-digit region starting with
  `0`, other plate layouts and a trailing `RUS`, is `wrong_format`. The 2-digit region is not
  range-checked (`00` passes): the list of plate codes changes with new regions.
- **Digits.** Only ASCII digits (after the full-width mapping) are accepted; the Python pattern
  uses `[0-9]`, not `\d`, which would match other Unicode digits.
- **Shared alphabet.** The alphabet and the Latin → Cyrillic mapping live in
  `src/requisites/plate-letters.ts` (`PLATE_LETTERS`, `toPlateLetters`), private to the module,
  for reuse by the driver's licence, STS and PTS validators.
- **Size.** `{ validatePlate }` measures 353 B of its 400 B budget; the limit stays at 400 B.

## Amendment: OMS policy, bank card and KIO details (issue #23)

Date: 2026-12-15.

- **Luhn only.** `validateOmsPolicy` and `validateCard` check the length and the Luhn sum and
  nothing else: all-zero values such as `0000000000000000` pass, and the first digits (region of
  the ЕНП, issuer of the card) are not checked. A rule beyond the published one could reject real
  values.
- **What Luhn misses.** Every single-digit change is detected. Every swap of two different
  adjacent digits is detected except `09` ↔ `90`: the doubled digit contributes 0 for 0 and
  9 (18 → 9) for 9, the same as undoubled. `fixtures/requisites-luhn.json` lists such pairs and
  both suites check this for every reference and for generated values.
- **Helper.** `luhn` is a private helper in `src/requisites/checksum.ts` (Python: `_luhn`).
  The TypeScript version uses `⌊2.2·c⌋` for the doubled digit: it equals `2c` for `c < 5` and
  `2c + 1 ≡ 2c − 9 (mod 10)` for `c ≥ 5`, and only the sum mod 10 matters.
- **Types.** Python's `validate_kio` returns `ValidationResult[FormatError]`, like
  `validate_okato`; TypeScript spells the union inline.
- **Test data.** The fixture has no personal data: ЕНП values are synthetic (computed by the rule)
  and card numbers are public test numbers of payment systems or synthetic. Whether to add real
  ЕНП numbers (published samples or with consent) is left to the maintainer.
- **Size.** `{ validateOmsPolicy, validateCard, validateKio }` measures 343 B of its 350 B budget.
  To get there the three validators are arrow-function constants, and `normalize` maps
  full-width digits with `String(code - 0xff10)` instead of `String.fromCharCode(code - 0xfee0)`
  (same result, about 7 B less in every `./requisites` entry).

## Amendment: passport, driver's licence, STS and PTS details (issue #24)

Date: 2026-12-15.

- **Normalization.** ADR 0004's `normalize` runs first (whitespace, NBSP, dashes, full-width
  digits). The driver's licence, STS and PTS are then upper-cased and the Latin twins mapped to
  Cyrillic, as for plates. Nothing else is removed: `№` or a dot in the input makes the value
  invalid (`not_digits` for the passport, `wrong_format` for the others).
- **Errors.** The passport keeps the digit-validator precedence: `empty` → `not_digits` →
  `wrong_length`. For the other three every mismatch (wrong length, a letter outside the plate
  alphabet, a mixed digit-letter series, a Latin letter without a Cyrillic twin) is
  `wrong_format`. A paper PTS with a digit series (`9999123456`) is `wrong_format`: paper PTS
  series are letters; any 15 digits are an electronic PTS.
- **One function for two documents.** `validateSts` is the same function as
  `validateDriverLicense` (`validateSts === validateDriverLicense`); both documents share the
  layout and a separate function costs bytes in the 500 B budget. Python has two functions.
- **Shared helper.** The five functions share one private `check(v, pattern, mismatch?)` instead
  of `validateDigits`, which keeps the `./requisites documents` import at 496 B of its 500 B
  budget; the passport passes its own mismatch rule (`not_digits` or `wrong_length`).
- **Tree-shaking of the patterns.** `new RegExp(`…${PLATE_LETTERS}…`)` was kept by the bundler in
  every import of `russkit/requisites`, even marked `@__PURE__`, because the template literal
  interpolation might have side effects; the plate pattern was part of the classifiers import.
  `plate-letters.ts` now exports `plateRegExp(src)`, where `L` stands for one plate letter; called
  with a string literal and `@__PURE__`, it is dropped from imports that do not use the pattern.
  `validatePlate` uses it too (its import grows from 353 B to 366 B of 400 B).
- **Python types.** `validate_passport` returns `ValidationResult[FormatError]` (the same codes as
  OKATO and OKTMO); `validate_driver_license` and `validate_sts` return
  `ValidationResult[DocumentError]` with `DocumentError = Literal["empty", "wrong_format"]`;
  `validate_pts` returns `PtsResult` with `kind: PtsKind | None`, `PtsKind = Literal["paper",
  "electronic"]`. Patterns use `[0-9]`, not `\d`.

## Amendment: VIN details (issue #26)

Date: 2026-12-15.

- **Normalization.** ADR 0004's `normalize` runs first (whitespace, NBSP, dashes, full-width
  digits), then the value is upper-cased and the Cyrillic look-alikes А В Е К М Н О Р С Т У Х are
  mapped to A B E K M H O P C T Y X (Q49). Cyrillic `О` thus becomes `O` and is rejected.
- **Errors.** `empty` when nothing is left; any length other than 17 or a character outside
  `0-9A-HJ-NPR-Z` (including I, O, Q, other Cyrillic letters, non-ASCII digits) is
  `wrong_format` (no `wrong_length`, as in the spec signature); `checksum` only with
  `{ checkDigit: true }`, after the format check.
- **Check digit.** A character's value is its index in
  `0123456789_ABCDEFGHI_JKLMNOPQR__STUVWXYZ` mod 10, which encodes the 49 CFR 565
  transliteration in one string; the fixture carries this table, the weights and the alphabet.
- **Collisions.** Every weight except position 9's is coprime to 11, so a single-character change
  outside position 9 goes undetected exactly when the new character has the same value as the
  old one. The groups are `0`, `1AJ`, `2BKS`, `3CLT`, `4DMU`, `5ENV`, `6FW`, `7GPX`, `8HY`,
  `9RZ`; `fixtures/requisites-vin.json` lists them with examples, and both suites check that every
  other change at any position yields `checksum`.
- **No WMI semantics.** The validator does not decode the manufacturer, year or region; with
  `checkDigit: true` it does not check that the WMI is North American either.
- **Size.** `{ validateVin }` measures 441 B of its 450 B budget; it reuses `PLATE_LETTERS` from
  `plate-letters.ts` for the look-alike mapping.
