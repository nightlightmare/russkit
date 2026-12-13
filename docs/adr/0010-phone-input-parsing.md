# 10. Phone: input parsing

Date: 2026-12-13. Status: accepted.

## Context

`docs/spec.md` §4.4 lists the accepted inputs (`8 912 345 67 89`, `+7(912)3456789`,
`79123456789`, `9123456789`, `+7 8 912…` with an extra eight) and says junk characters are
dropped. It does not say how digit counts are read, what a `+` means, or what happens to extra
digits, extensions and full-width digits.

## Decision

- Full-width digits `０`–`９` are mapped to ASCII (as in requisites, ADR 0004), then every
  non-digit is dropped. The remaining digits are read by count:
  - 10 digits: the national number (code + subscriber number) as is;
  - 11 digits: a `7` or `8` prefix, then the national number;
  - 12 digits: `78` (the extra trunk eight after the country code), then the national number;
  - anything else: `null`.
- A `+` (ASCII or full-width) before the first digit marks an international number: the prefix
  must then be `7` or `78`, so `+8 912…`, `+380…` and `+9123456789` are `null`. A `+` after the
  first digit is junk.
- Extra digits are not cut off: `+7 912 345 67 890` and `89123456789 доб. 123` are `null`.
  Extensions are not supported; callers strip them first.
- Numbers of other countries are `null`. There is no international-prefix handling (`00 7…`,
  `810 7…`).
- 10 digits are always national. A trunk-8 number with its last digit missing,
  `8 912 345 67 8`, is therefore read as `+7 891 234-56-78` (8xx is a valid code), and
  `+7 8 912 345 67 8` likewise. This is inherent to the accepted formats and is tested.

## Consequences

`parsePhone` never throws; anything it cannot read is `null`. A form that wants to reject the
ambiguous 10-digit case can require 11 digits or use `formatAsYouType`, which treats a leading 8
as the trunk prefix (ADR 0012).
