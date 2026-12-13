# 12. Phone: output styles and as-you-type formatting

Date: 2026-12-13. Status: accepted.

## Context

`docs/spec.md` §4.4 shows `national` (`8 (912) 345-67-89`) and `international`
(`+7 912 345-67-89`), and the README example `formatAsYouType('+7912345').value` →
`'+7 (912) 345'`. It does not define the `mask` style, the default `style` of `formatPhone`,
what `digits` and `complete` contain, or how a partial value looks.

## Decision

- `formatPhone` styles: `e164` `+79123456789`, `national` `8 (912) 345-67-89`,
  `international` `+7 912 345-67-89`, `mask` `+7 (912) 345-67-89` (the complete
  `formatAsYouType` value). Kazakhstan numbers use the same layout and the same trunk `8`.
- `formatPhone` defaults to `e164`, the form to store and compare. Display code names its style.
- `formatAsYouType(partial)`:
  - drops junk like `parsePhone`; a leading `8` (without `+`) is the trunk prefix and is kept:
    `8 (912) 3`. A leading `7` or `+7` becomes `+7`; any other first digit starts the code:
    `9` → `+7 (9`.
  - separators are written only before a digit, never after the last one (`+7 (912`, not
    `+7 (912) `). Backspace therefore always removes a digit, and deleting any character and
    formatting again gives a partial mask.
  - after `+7`, an eleventh digit following an `8` drops that eight (`+7 8 912 345 67 89` →
    `+7 (912) 345-67-89`). Until then `+7 8…` is read as an 8xx code, since `+7 800…` is common.
  - digits past a full mask are ignored.
  - `digits` is the national number typed so far, at most 10 digits, without the `7`/`8`
    prefix; `'+7' + digits` is the E.164 form once complete. `complete` is true when there are
    10 digits and the code is in the +7 plan (ADR 0011).
  - a `+` followed by another country code returns `{ value: '+' + digits typed, digits: '',
    complete: false }`, unformatted.
  - the result is stable: formatting a returned `value` again gives the same result.
- Extra type exports beyond §4: `PhoneStyle`, `PhoneCountry`, `PhoneType`.

## Consequences

A 10-digit national number typed with a leading `8` (`800…`) is read as trunk 8 by
`formatAsYouType` but as the code 800 by `parsePhone` (ADR 0010); in an input field the leading 8
is almost always the trunk prefix. Caret position is left to the UI layer.
