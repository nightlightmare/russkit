# Stage 2 design pass: deeper modules and the demo site

Date: 2026-12-14. Scope: `docs/spec.md` §10 "Stage 2" and issue #7 (words, requisites, phone,
names), plus the GitHub Pages demo from §10 "Stage 5". This is the full question log of the
design pass. The maintainer pre-approved every recommended answer; where a recommendation would
have broken a library principle of `docs/spec.md`, the compliant option was adopted instead, and
the entry says so (**Principle override**).

The library principles these answers are checked against (from `docs/spec.md` and the ADRs):

- **P1 zero dependencies**, pure functions, every runtime (Node 20+, Bun, Deno, browsers, SSR).
- **P2 size budgets**: the spec budget of a module applies to its typical import; the full subpath
  has its own, larger size-limit entry (ADR 0002). Existing typical imports must not grow.
- **P3 separate imports**: modules are imported by subpath; heavy or stale-prone data lives in its
  own subpath (§5, §10).
- **P4 codes, not texts**: validators return error codes; `messages` gives Russian texts (§5).
- **P5 validators never throw**; formatting/spelling functions throw `RangeError` for invalid
  input (ADR 0007, 0008).
- **P6 parity**: every feature exists in TypeScript and in the Python port, tested by shared
  fixtures (ADR 0013–0015).
- **P7 exactness**: no floating-point arithmetic on money; exact `bigint`/decimal text (§4.2).

Measured on `main` (cebb5bb, `pnpm size`): `./words` typical 1.45 kB of 1.5 kB, all exports
1.5 kB of 1.6 kB; `./requisites` 1.08 kB of 1.2 kB; `./phone` 727 B of 1 kB; `./plural` 311 B;
root 3.39 kB. There is almost no headroom in the existing typical imports, which drives most
size decisions below.

Each entry: **Q** the question, **Options**, **A** the adopted answer, **Why** one line.

## A. Cross-cutting

**1. Q:** Where do the stage 2 features live: new subpaths or the existing ones?
Options: (a) one new subpath per feature (`russkit/ordinals`, `russkit/dates`…); (b) inside the
existing module whose domain they belong to, as separate tree-shakable exports; new subpaths only
for new domains or heavy data.
**A:** (b). Words features go into `russkit/words`, identifiers into `russkit/requisites`, the
landline region into `russkit/phone`. New subpaths: `russkit/names` (new domain, needs rule data),
`russkit/phone-operators` (heavy, stale-prone data, required by §10), `russkit/regions` (shared
name table, Q60).
**Why:** P3 is about weight and domains, not about function count; tree-shaking already keeps
unused exports out (`sideEffects: false`).

**2. Q:** How are size budgets set for features added to an existing subpath?
Options: (a) raise the module budget; (b) keep the typical import's budget and contents frozen,
add one size-limit entry per new feature (its own typical import), and raise only the "all
exports" entry.
**A:** (b). The typical imports of `./words` (`{ amountInWords, numberToWords }`) and
`./requisites` (the ten v0.1 exports) stay exactly as they are, at 1.5 kB and 1.2 kB. Each new
feature gets an entry named `./<module> <feature>` with its own `import` list and limit (table in
spec §5). The "all exports" entries grow to the sum of what they contain. The limits are upper
bounds set before implementation; a slice may lower its limit to measured + ~10 % but may raise it
only with an ADR 0002 amendment.
**Why:** P2's "typical import + full subpath" rule, applied per feature, makes a regression in
any feature visible without punishing callers who do not use it. Recorded in ADR 0017.

**3. Q:** Do the existing functions change behaviour?
Options: (a) extend `numberToWords`, `validateInn`, `validateKpp`, `parsePhone` in place; (b) add
new functions and leave the existing ones alone, except where the spec asks for a change of an
existing function.
**A:** (b), with one exception the spec asks for: `validateKpp` checks the reason code (Q47).
`numberToWords` does not get a `case` option (Q5), `validateInn` does not get `region` (Q50),
`ParsedPhone` does not get `region` (Q63).
**Why:** extending them would pull new tables into the frozen typical imports (P2) and change
fixture outputs for existing callers.

**4. Q:** What does "AbortSignal and cleanup" mean for stage 2?
Options: (a) add `signal` options; (b) nothing in the library is asynchronous or holds
resources, so no signals; only the data-refresh script (dev tooling) is asynchronous.
**A:** (b). Every public function is synchronous and pure; nothing to abort or clean up. The
data scripts (Q67) use `fetch` with `AbortSignal.timeout(60_000)` per request and fail the job on
timeout.
**Why:** an option nobody can use is API surface without value (P1).

**4a. Q:** SSR and runtime support?
**A:** Unchanged: no globals, no `Intl`, no I/O, no top-level side effects; every new export runs
in Node 20+, Bun, Deno, browsers and edge runtimes. The only environment-dependent input is a
`Date` passed to `dateToWords`, read through its local calendar fields (Q22); the docs tell SSR
users to pass `'YYYY-MM-DD'` strings. The smoke script gets one check per new export group, and
one per new subpath.
**Why:** P1.

**4b. Q:** Python parity: which features get a Python port?
Options: (a) everything; (b) everything except dev tooling and the site.
**A:** (b). Every public function of stage 2 ships in TypeScript and Python in the same pull
request, with a shared fixture file. The data scripts are Node only; they also write the Python
data module (Q69). The site is TypeScript only.
**Why:** P6; ADR 0013 already requires a behaviour change to land in both implementations.

**4c. Q:** Fixture files: grow `fixtures/words.json` and `fixtures/requisites.json`, or add
files?
Options: (a) one file per module (ADR 0014 as written); (b) one file per feature,
`fixtures/<module>-<feature>.json`, with the module files unchanged.
**A:** (b): `words-cases.json`, `words-ordinals.json`, `words-dates.json`,
`words-decimals.json`, `words-vat.json`, `requisites-classifiers.json`,
`requisites-luhn.json`, `requisites-documents.json`, `requisites-plates.json`,
`requisites-vin.json`, `requisites-info.json`, `regions.json`, `phone-region.json`,
`phone-operators.json`, `names.json`. Both loaders already take any name.
**Why:** slices run in parallel; one shared JSON file per module would make every pair of them
conflict. Amends ADR 0014 (recorded in ADR 0017).

**4d. Q:** Coverage thresholds for new code?
**A:** `src/requisites/**` keeps 100 % lines (new validators included); `src/names/**`,
`src/regions/**`, `src/phone-operators/**` get ≥ 95 % (lines, branches, functions, statements)
like `words` and `phone`. Python: the new modules fall under the package-wide 95 %; the 100 %
report keeps `requisites.py` and adds nothing else.
**Why:** §6.5 rule ("100 % for requisites and plural, ≥ 95 % for the rest").

**4e. Q:** Versioning and changesets?
**A:** Each slice adds a `minor` changeset (new exports, pre-1.0). The monthly data refresh adds
a `patch` changeset. Python: each slice adds an "Unreleased" entry to `python/CHANGELOG.md`.
**Why:** existing flow (ADR 0016, `release.yml`).

**4f. Q:** Where does the shared `Case` type live (words and names both need it)?
Options: (a) each module declares its own; (b) a private `src/shared/case.ts` re-exported as a
type by both.
**A:** (b). `type Case = 'nominative' | 'genitive' | 'dative' | 'accusative' | 'instrumental' |
'prepositional'`, exported as `Case` from `russkit/words` and `russkit/names` (type-only, zero
bytes). The root entry re-exports it once (identical type, no collision). Python: `Case` Literal
in a private `_case.py`, re-exported by `words` and `names`.
**Why:** one vocabulary; English case names match the existing English option values (`'m'`,
`'digits'`).

## B. Words: numerals by case

**5. Q:** API for numerals in cases. The spec sketches `numberToWords(5, { case: 'genitive' })`.
Options: (a) a `case` option on `numberToWords`; (b) a separate function
`declineNumber(n, grammaticalCase, opts?)`.
**A:** (b) — **Principle override.** The recommended (a) is the spec's sketch, but
`numberToWords` is in the frozen typical import (1.45 of 1.5 kB) and is called by `amountInWords`;
a `case` option cannot be tree-shaken out, and the oblique-case tables cost several hundred bytes.
So: `declineNumber(n: number | bigint, grammaticalCase: Case, opts?: { gender?: Gender; animate?:
boolean }): string`. `declineNumber(n, 'nominative', opts)` equals `numberToWords(n, opts)`.
**Why:** P2. The spec example is updated to `declineNumber(30, 'genitive')` → «тридцати».

**6. Q:** Name of the function.
Options: `numberToWordsInCase`, `numberInCase`, `declineNumber`.
**A:** `declineNumber`, matching `declineName` (Q74); the case is positional because it is
required.
**Why:** "decline" is the term the spec and the names module use; short.

**7. Q:** Which cases?
**A:** All six (`Case`, Q4f). No vocative, no locative-2/partitive (numerals do not have them).
**Why:** legal texts need genitive, dative, instrumental and prepositional («в течение тридцати
дней», «не более чем двумстам», «с тремя участниками», «о двадцати»).

**8. Q:** Accusative and animacy.
Options: (a) accusative = nominative always; (b) an `animate` option (default `false`).
**A:** (b). Inanimate accusative equals the nominative, except `одна` → `одну` (feminine).
Animate accusative changes only the _simple_ numerals 1–4: `одного`/`одну`/`одно`, `двух`,
`трёх`→`трех`, `четырех`. Composite numerals ending in 1–4 keep the nominative form («двадцать
два студента» in the accusative), as the literary norm prescribes; numerals from 5 up are
unaffected. `animate` is ignored for other cases.
**Why:** correct for both kinds of noun; the composite rule is the one that implementations most
often get wrong. Recorded in ADR 0018.
_Amended during implementation (ADR 0018, amendment): a final masculine один of a composite
numeral also follows animacy («двадцать одного студента»); 2–4 keep the nominative as above._

**9. Q:** How do the words of a composite numeral decline?
**A:** Every word declines (the literary norm): «двух тысяч трехсот сорока пяти» (gen),
«двум тысячам тремстам сорока пяти» (dat), «двумя тысячами тремястами сорока пятью» (instr),
«о двух тысячах трехстах сорока пяти» (prep, without the preposition). Scale nouns
(тысяча, миллион…) take the singular of the case after 1 and the plural of the case after 2+:
«одной тысячи», «двух тысяч», «пяти тысяч»; in the nominative and accusative they follow the
plural rule as today. сорок/девяносто/сто have the short oblique forms сорока/девяноста/ста.
`ноль` declines as a noun (ноля, нолю, ноль, нолем, ноле).
**Why:** this is what «прописью в падеже» means in legal texts; the colloquial "decline only the
last word" is an error.

**10. Q:** `ё` or `е` in трёх, четырёх, трёхсот, четырёхсот (and ordinals: трёхсотый)?
Options: (a) `ё`; (b) `е`; (c) an option.
**A:** (b) `е`, no option. The existing output has no `ё` anywhere, and Russian legal and
accounting documents (and 1C's «Число прописью») write `е`. Callers who need `ё` replace
`/трех|четырех/` themselves; the README says so.
**Why:** consistency with the existing output and with the documents the module exists for;
an option costs bytes in every import. Recorded in ADR 0018.

**11. Q:** Negative numbers, zero, range, invalid input in `declineNumber`.
**A:** As `numberToWords` (ADR 0007): «минус» stays undeclined (`минус двух`), `-0` is zero,
|n| < 10^21, fractions/NaN/±Infinity throw `RangeError`; an unknown case throws `RangeError`; an
unknown gender falls back to masculine.
**Why:** one contract for all numeral functions (P5).

**12. Q:** Budget.
**A:** `./words declineNumber` (`{ declineNumber }`) ≤ 1.4 kB. It reuses the nominative tables
and derives oblique forms by rule (5–20 and 30: -ь → -и/-ью; 50–80: both parts decline;
200–900: двух/трех/четырех/пяти… + сот/стам/стами/стах), not by a full table.
**Why:** P2; a full 6 × 40 table would be ~1 kB gzipped on its own.

## C. Words: ordinals

**13. Q:** API.
**A:** `ordinalToWords(n: number | bigint, opts?: { gender?: Gender; plural?: boolean; case?:
Case; animate?: boolean }): string`. Defaults: masculine, singular, nominative, inanimate.
`ordinalToWords(21, { gender: 'n' })` → «двадцать первое»; `ordinalToWords(2027, { case:
'genitive' })` → «две тысячи двадцать седьмого».
**Why:** the case is optional here (most uses are nominative), unlike `declineNumber`, whose only
purpose is the case. Python: `ordinal_to_words(n, *, gender="m", plural=False, case="nominative",
animate=False)`.

**14. Q:** Is `plural` an option or a fourth gender (`gender: 'pl'`)?
**A:** A separate boolean `plural`; `gender` is ignored when `plural` is true.
**Why:** keeps `Gender` the same type across the module.

**15. Q:** Which words become ordinal?
**A:** Only the last word of the numeral; the preceding words stay cardinal nominative:
«две тысячи двадцать седьмой», «сто первый».
**Why:** the norm.

**16. Q:** Round numbers ending in a scale word (1000, 21 000, 2 000 000, 300 000).
Options: (a) support only n < 1000 and round thousands below 10 000; (b) the full range with the
compound rule; (c) throw for compounds.
**A:** (b). A trailing scale word fuses with its multiplier in the genitive into one word:
1000 → «тысячный», 2000 → «двухтысячный», 21 000 → «двадцатиоднотысячный», 300 000 →
«трехсоттысячный», 100 000 → «стотысячный», 40 000 → «сорокатысячный», 90 000 →
«девяностотысячный», 1 000 000 → «миллионный», 1 500 000 → «один миллион пятисоттысячный» (only
the last group fuses). Multiplier stems: 1 → (none when alone) / `одно` in compounds, 2 → `двух`,
3 → `трех`, 4 → `четырех`, 5–20, 30 → genitive (`пяти`, `двадцати`), 40 → `сорока`, 90 →
`девяносто`, 100 → `сто`, 200–900 → `двухсот`…`девятисот`. Range |n| < 10^21, n ≥ 0;
0 → «нулевой». Negative, fractions, NaN → `RangeError`.
**Why:** years like «двухтысячного года» need the compound rule, and once it exists the full range
costs only the stem table.
_Clarified during implementation (ADR 0018, ordinals amendment): a last group of 1 adds nothing
after higher groups too (1 001 000 → «один миллион тысячный»); the ordinal keeps its own small
genitive table instead of importing `declineNumber`'s, to stay within Q18's budget._

**17. Q:** Ordinal case endings.
**A:** Regular adjective endings by stem type: hard (`-ый/-ой`: первый, второй, шестой,
седьмой, восьмой, сороковой), soft (`третий`: третьего, третьей, третье, третьи). Accusative
masculine and plural follow animacy (`animate`); feminine accusative `-ую`.
**Why:** третий is the only soft ordinal; второй/шестой/седьмой/восьмой/сороковой are stressed
`-ой` in the nominative masculine only.

**18. Q:** Budget.
**A:** `./words ordinalToWords` ≤ 1.5 kB (includes the cardinal tables for the leading words and
the genitive stems shared with `declineNumber`).
**Why:** P2.

## D. Words: dates

**19. Q:** API.
**A:** `dateToWords(date: Date | string, opts?: { day?: 'words' | 'digits'; year?: 'words' |
'digits'; case?: Case }): string`. Default: day and year in words, nominative:
`dateToWords('2027-01-01')` → «первое января две тысячи двадцать седьмого года».
`{ year: 'digits' }` → «первое января 2027 года»; `{ day: 'digits', year: 'digits' }` →
«1 января 2027 года»; `{ case: 'genitive' }` → «первого января две тысячи двадцать седьмого года».
**Why:** these are the forms used in contracts and powers of attorney.

**20. Q:** What declines with `case`?
**A:** Only the day ordinal (neuter). The month is always genitive («января»), the year ordinal is
always genitive with «года». With `day: 'digits'` the case has no visible effect.
**Why:** the norm: «к первому января две тысячи двадцать седьмого года».

**21. Q:** Capitalization.
**A:** Never capitalized (no option); dates appear mid-sentence. Callers capitalize the first
letter themselves.
**Why:** unlike an amount, a date is rarely the start of a line; saves an option.

**22. Q:** Input types and time zones.
Options: (a) only strings; (b) `Date` read with UTC getters; (c) `Date` read with local getters,
strings as calendar dates.
**A:** (c). A string must be `YYYY-MM-DD` exactly (no time part, no time zone); it is a calendar
date and needs no time zone. A `Date` is read with `getFullYear`/`getMonth`/`getDate`, the date
the user sees locally. An invalid `Date`, an impossible date (`2027-02-30`), a year outside
1–9999 or any other string format throws `RangeError`. Leap years follow the proleptic Gregorian
calendar.
**Why:** a date in a contract is a calendar date; UTC getters would print the previous day for a
`new Date(2027, 0, 1)` east of UTC. The README warns SSR users to pass strings. ADR 0022.

**23. Q:** «года» or «г.»?
**A:** Always «года».
**Why:** words output; abbreviations belong to typographic formatting (stage 3 `text`).

**24. Q:** Budget.
**A:** `./words dateToWords` ≤ 1.7 kB (ordinals plus 12 month names). Raised to 1.75 kB during
implementation (measured 1.74 kB; ADR 0002 amendment).
**Why:** P2.

## E. Words: decimal fractions and percents

**25. Q:** API.
**A:** `decimalToWords(value: number | string | bigint, opts?: { unit?: { forms: Forms; gender:
Gender } }): string` and `percentToWords(value: number | string | bigint): string`
(= `decimalToWords` with the unit процент, m). `percentToWords('12.5')` → «двенадцать целых пять
десятых процента»; `percentToWords(22)` → «двадцать два процента»; `decimalToWords('0.25')` →
«ноль целых двадцать пять сотых».
**Why:** the unit option covers «тонны», «гектара», «доли» without one function per unit.

**26. Q:** Input parsing.
**A:** As amounts (ADR 0008): strings exact (whitespace removed, one `.` or `,`, optional sign),
numbers via `String(n)`, exponent forms/NaN/±Infinity → `RangeError`. Fraction digits are kept
**as written**, no rounding: `'5.50'` → «пять целых пятьдесят сотых». At most 6 fraction digits
(up to «миллионных»); more → `RangeError`. |integer part| < 10^21.
**Why:** a legal text must repeat the figure exactly; trailing zeros are significant in strings.
Numbers have no trailing zeros, so `5.5` is «пять целых пять десятых».

**27. Q:** Wording of the parts.
**A:** Integer part feminine with «целая/целых/целых» («одна целая», «две целых», «пять целых»;
«ноль целых»). Fraction part feminine with the denominator «десятая/десятых», «сотая/сотых»,
«тысячная», «десятитысячная», «стотысячная», «миллионная» (forms `[-ая, -ых, -ых]`). A value
without a fraction part has no «целых»: «двенадцать процентов».
**Why:** the prescriptive norm («две целых», not «две целые», is the accepted form in business
texts).

**28. Q:** Form of the unit after the number.
**A:** With a fraction part: `forms[1]` (`few`, which is the genitive singular: «процента»,
«тонны»). Without: `plural`'s rule on the integer (`forms[formIndex(n)]`).
**Why:** matches `plural`'s "fractions take few" (spec §4.1), and `few` equals the genitive
singular for every countable noun.

**29. Q:** Common fractions (½, ¾) and «полтора»?
**A:** Out of scope; decimal fractions only.
**Why:** not in §10; documents write decimal percentages.

**30. Q:** Budget.
**A:** `./words decimalToWords` (`{ decimalToWords, percentToWords }`) ≤ 1.6 kB.
**Why:** P2.

## F. Words: amount with VAT

**31. Q:** API.
**A:** `amountWithVat(amount: number | string | bigint, opts: AmountOptions & { rate: number |
string | null; vat?: 'included' | 'added' }): string`. Python: `amount_with_vat(amount, /, *,
rate, vat="included", currency=…, minor=…, capitalize=…, zero_minor=…)`.
**Why:** one call for the invoice line «Сумма прописью, в том числе НДС».

**32. Q:** Default rate?
Options: (a) 22 % (the general rate since 2026-01-01, Federal Law No. 425-FZ of 2025-11-28);
(b) no default, `rate` required.
**A:** (b). `rate` is required; `null` means «без НДС».
**Why:** the rate changed in 2026 and differs by goods (22, 10, 0, 5 and 7 for simplified-tax
payers); a default would silently produce wrong invoices for some callers and go stale in old
installs.

**33. Q:** Text template.
**A:** `{amount}, в том числе НДС {rate} % — {vat}` with U+00A0 between the rate and `%`, an
em dash with spaces, and both amounts written with the same `AmountOptions`; only the first
letter of the whole text is capitalized. Example: `amountWithVat('12200', { rate: 22 })` →
«Двенадцать тысяч двести рублей 00 копеек, в том числе НДС 22 % — две тысячи двести рублей 00
копеек». `rate: null` → «Двенадцать тысяч двести рублей 00 копеек, без НДС». `rate: 0` →
«…, в том числе НДС 0 % — ноль рублей 00 копеек». The rate is printed with a decimal comma
(`'7.5'` → «7,5 %»).
**Why:** the most common invoice wording; a non-breaking space keeps «22 %» on one line (GOST
8.417 writes a space before %). ADR 0022.
_Amended during implementation (ADR 0022, amendment): the printed rate is normalized (`'7.50'`
→ «7,5»); negative amounts get a VAT of the same sign; an unknown `vat` throws._

**34. Q:** Calculation and rounding.
**A:** Exact, in minor units with `bigint`: `included` (default): `vat = round(total · rate / (100

- rate))`, the amount printed is `total`; `added`: `vat = round(net · rate / 100)`, the amount
  printed is `net + vat`. Round half up away from zero (ADR 0008). `rate` is a non-negative
  decimal with at most 2 fraction digits (`22`, `'7.5'`); anything else → `RangeError`.
  **Why:** P7; 22/122 is the "calculated rate" used for included VAT.

**35. Q:** Return the VAT amount as a number too?
**A:** No; string only. Arithmetic helpers belong to stage 3 `russkit/money`.
**Why:** keeps the function single-purpose; avoids a result object.

**36. Q:** Budget.
**A:** `./words amountWithVat` ≤ 1.8 kB.
**Why:** P2; it is `amountInWords` plus the template and the rational arithmetic.

## G. Requisites: classifier codes (OKPO, OKATO, OKTMO)

**37. Q:** OKPO.
**A:** `validateOkpo(v): ValidationResult<CommonError>`. 8 digits (legal entities) or 10 digits
(sole proprietors), last digit is a check digit computed by the Rosstat method: weights
1, 2, 3, … (cycling 1–10) on the preceding digits, sum mod 11; if the remainder is 10, weights
3, 4, 5, … (cycling) and mod 11 again; if still 10, the digit is 0. Reference: `47296611`
(sum 133, remainder 1). 14-digit OKPO (separate subdivisions) are accepted by format only, without
a check digit, because no authoritative check rule was found.
**Why:** catches typos where a rule is documented; does not reject real 14-digit codes on a
guess. Recorded in ADR 0019.

**38. Q:** OKATO and OKTMO: check digits?
**A:** `validateOkato(v)`: 2, 5, 8 or 11 digits; `validateOktmo(v)`: 8 or 11 digits. Format only
(`empty`, `not_digits`, `wrong_length`). The classifiers do define control numbers, but they are
published as a separate column and are **not** part of the code written in documents and payment
orders, so a check would reject every real code.
**Why:** a false `checksum` error on valid input is worse than no check.

## H. Requisites: Luhn identifiers and KIO

**39. Q:** OMS policy.
**A:** `validateOmsPolicy(v): ValidationResult<CommonError>`: 16 digits (the unified policy
number, ЕНП), Luhn check on all 16 digits. The FFOMS rule (double the number formed by the digits
in odd positions from the right, add the other digits, sum the digits, complement to 10) is
arithmetically identical to Luhn. Older policy formats (series + number, temporary certificates)
are `wrong_length`.
**Why:** the 16-digit number is the only format issued since 2011.

**40. Q:** Bank card number.
**A:** `validateCard(v): ValidationResult<CommonError>`: 13–19 digits, Luhn. No payment-system
detection (Mir 2200–2204 etc.).
**Why:** detection tables change and are not part of §10; the Luhn check is what forms need.

**41. Q:** KIO (code of a foreign organization).
**A:** `validateKio(v): ValidationResult<'empty' | 'not_digits' | 'wrong_length'>`: 5 digits,
no check digit. Foreign organizations registered since 2011 have an INN starting with `9909`,
which `validateInn` already checks; `innInfo` reports `foreign: true` for it (Q50).
**Why:** the KIO has no published control number.

**42. Q:** Shared Luhn helper?
**A:** Yes: `luhn(d: string): boolean` in `src/requisites/checksum.ts` (private), used by both.
**Why:** one implementation, smaller bundle.

## I. Requisites: identity and vehicle documents

**43. Q:** Passport of a Russian citizen.
**A:** `validatePassport(v): ValidationResult<'empty' | 'not_digits' | 'wrong_length'>`: 10
digits (4-digit series + 6-digit number), normalized without spaces; `formatPassport(v)` →
`45 09 123456` (any input that normalizes to 10 digits, otherwise unchanged, as `formatSnils`).
No checks of the series (region and year digits) and no database lookups.
**Why:** §10: "format, without database lookups"; series semantics change with new regions.

**44. Q:** Driver's licence and STS.
**A:** `validateDriverLicense(v)` and `validateSts(v)`: `ValidationResult<'empty' |
'wrong_format'>`; 10 characters: 2 digits, then 2 digits or 2 Cyrillic letters from the plate
alphabet (Q45), then 6 digits (`99 99 123456`, `77 АВ 123456`). Latin look-alikes are mapped to
Cyrillic in `normalized`, lower case is upper-cased; normalized without spaces. No formatter:
the normalized value is what is stored, and display layouts vary.
**Why:** both documents use the series + number layout; the letter series still circulate.

**45. Q:** PTS.
**A:** `validatePts(v): ValidationResult<'empty' | 'wrong_format'>`: either a paper PTS (2
digits, 2 Cyrillic letters from the plate alphabet, 6 digits) or an electronic PTS (ЭПТС, 15
digits). The result carries `kind: 'paper' | 'electronic'` when valid.
**Why:** both are in use; paper PTS stopped being issued in 2022 but remain valid.

## J. Requisites: licence plates

**46. Q:** Plate types, alphabet, normalized form.
**A:** `validatePlate(v): ValidationResult<'empty' | 'wrong_format'> & { region?: string }` for
the type 1 plate of GOST R 50577 (private cars): letter, 3 digits, 2 letters, region code
(2 digits, or 3 digits starting with 1–9). Letters: the 12 Cyrillic letters with Latin
look-alikes, А В Е К М Н О Р С Т У Х; their Latin twins A B E K M H O P C T Y X are accepted and
mapped to Cyrillic; lower case is upper-cased; spaces and the `|` separator some forms use are
removed. Number `000` is invalid (not issued). `normalized` is `А123ВС77`; `region` is the plate
region code as written (`'77'`, `'777'`), not a subject code (plate codes such as 77/97/99/177/…
all mean Moscow). Other plate types (taxi, trailers, motorcycles, diplomatic, military) are
out of scope.
**Why:** type 1 is what forms ask for; a plate-code → subject table is new data not in §10.

## K. Requisites: KPP reason codes and derived information

**47. Q:** "KPP validation that takes the registration reason code into account."
Options: (a) a new error code `wrong_reason`; (b) reuse `wrong_format`; (c) only report the
reason in `kppInfo`.
**A:** (b) + (c). `validateKpp` additionally rejects the reason code `00` with `wrong_format`
(no such code exists; digits and Latin letters stay allowed, ADR 0005). `kppInfo` reports the
reason and whether it belongs to a foreign organization (numeric 51–99; 01–50 and letter codes
are Russian organizations).
**Why:** no change to the error union or `messages` (P4 stays intact, no type change for
exhaustive switches); the only reliable rule is the range split, so validation stays
conservative. ADR 0019.

**48. Q:** VIN.
**A:** `validateVin(v, opts?: { checkDigit?: boolean }): ValidationResult<'empty' |
'wrong_format' | 'checksum'>`: 17 characters from `0-9A-Z` without `I`, `O`, `Q`; upper-cased;
spaces/dashes removed. With `checkDigit: true` the 9th character must equal the ISO 3779 / 49 CFR
565 check digit (transliteration A=1…Z=9, weights 8,7,6,5,4,3,2,10,0,9,8,7,6,5,4,3,2, sum mod 11,
10 → `X`). Default `false`.
**Why:** the check digit is mandatory only for North American VINs; European and Russian VINs
would fail it.

**49. Q:** Cyrillic look-alikes in a VIN (users type `А` for `A`)?
**A:** Mapped to Latin like the plate mapping in reverse (А→A, В→B, Е→E, К→K, М→M, Н→H, О→O,
Р→P, С→C, Т→T, У→Y, Х→X), then `О` is rejected as `O`.
**Why:** a common input mistake with no ambiguity.

**50. Q:** Region and entity type from INN, OGRN, KPP: shape.
Options: (a) add fields to the validators' results; (b) separate `…Info` functions returning
`null` for invalid input.
**A:** (b):

- `innInfo(v)` → `{ kind: 'legal' | 'individual'; region: string; taxOffice: string; foreign:
  boolean } | null` (region = first 2 digits, taxOffice = first 4, foreign = 10-digit INN
  starting with `9909`);
- `ogrnInfo(v)` (13 or 15 digits) → `{ kind: 'legal' | 'individual'; region: string; year:
  number } | null`; kind from the first digit (1, 5 → legal on 13 digits; 3 → individual on 15
  digits), region = digits 4–5, year = 2000 + digits 2–3; other first digits (state registration
  record numbers) → `null`;
- `kppInfo(v)` → `{ region: string; taxOffice: string; reason: string; foreign: boolean } | null`.
  Each runs the matching validator first.
  **Why:** P2 (the validators are in the frozen typical import) and Q3; `null` matches
  `parsePhone`'s style for "not parseable".

**51. Q:** What does `region` mean?
**A:** The two-digit **subject code** (код субъекта РФ) used by the FNS, as a string (`'77'`,
`'02'`). `99` (interregional inspections) is returned as is and has no name in
`russkit/regions`. Names come from `regionName` (Q60).
**Why:** codes are stable and cheap; names are optional data.

**52. Q:** Should `validateOgrn` start rejecting first digits other than 1/5?
**A:** No (behaviour unchanged); `ogrnInfo` returns `null` for them.
**Why:** Q3; a GRN with a valid control digit is still a well-formed 13-digit number.

**53. Q:** New error codes and `messages`?
**A:** None. All new validators use existing codes (`empty`, `not_digits`, `wrong_length`,
`checksum`, `wrong_format`), so `RequisitesError` and `messages` are unchanged.
**Why:** P4; no type change for callers.

**54. Q:** Normalization for the new validators.
**A:** ADR 0004's `normalize` (whitespace, dashes, full-width digits) for all; the letter-bearing
ones (plates, VIN, driver's licence, STS, PTS) also upper-case and map look-alikes as above.
Error precedence as ADR 0004: `empty` → `not_digits`/`wrong_format` → `wrong_length` →
`checksum`.
**Why:** one behaviour across validators.

**55. Q:** Python mapping.
**A:** `validate_okpo`, `validate_okato`, `validate_oktmo`, `validate_oms_policy`,
`validate_card`, `validate_kio`, `validate_passport`, `format_passport`,
`validate_driver_license`, `validate_sts`, `validate_pts` (`PtsResult` with `kind`),
`validate_plate` (`PlateResult` with `region`), `validate_vin(v, *, check_digit=False)`,
`inn_info`, `ogrn_info`, `kpp_info` (frozen dataclasses `InnInfo`, `OgrnInfo`, `KppInfo`, or
`None`).
**Why:** ADR 0015.

**56. Q:** Budgets.
**A:** `./requisites classifiers` (`{ validateOkpo, validateOkato, validateOktmo }`) ≤ 400 B;
`./requisites luhn` (`{ validateOmsPolicy, validateCard, validateKio }`) ≤ 350 B;
`./requisites documents` (`{ validatePassport, formatPassport, validateDriverLicense,
validateSts, validatePts }`) ≤ 500 B; `./requisites plate` (`{ validatePlate }`) ≤ 400 B;
`./requisites vin` (`{ validateVin }`) ≤ 450 B; `./requisites info` (`{ innInfo, ogrnInfo,
kppInfo }`) ≤ 800 B; `./requisites, all exports` ≤ 3 kB. The v0.1 typical import stays ≤ 1.2 kB.
**Why:** P2.

**57. Q:** Test strategy for requisites.
**A:** Shared fixtures with reference values per identifier; mutation tests (every single-digit
change breaks a checked code, documented collisions excepted) for OKPO, OMS, card, VIN;
fast-check/hypothesis generators of valid OKPO, OMS, card numbers and VINs (computing the check
digit) → always valid; look-alike and case normalization tables; the README examples as tests.
Real-world samples follow issue #5.
**Why:** §6.3 pattern.

**58. Q:** Which reference values need real-world data?
**A:** OKPO 14-digit samples, real ЕНП numbers and real ЭПТС numbers cannot be generated from a
rule; slices use synthetic values computed by the documented rules and list the real samples as
`Needs: maintainer`.
**Why:** no personal data in the repository; a maintainer decides on sources.

## L. Regions

**59. Q:** Where do subject names live?
Options: (a) in `requisites`; (b) in `phone`; (c) a new tiny subpath `russkit/regions` used by
both docs and callers.
**A:** (c). `russkit/regions` exports `regions: Readonly<Record<string, string>>` (subject code →
Russian name, «Республика Башкортостан», «г. Москва») and `regionName(code: string): string |
undefined`.
**Why:** P3: names are ~1.5 kB of data that most validators' callers never need; one table serves
requisites and phone. ADR 0020.

**60. Q:** Which codes?
**A:** The FNS subject codes: 01–89 and 91–95 as listed in the FNS reference (SOUN/SSRF) at the
time of implementation, with official names as in Article 65 of the Constitution. `99` and other
service codes are not regions. The table is static (changes need a release).
**Why:** a code system the requisites already use. `Needs: maintainer` to confirm the list.
**Amended during implementation (ADR 0020):** 01–89 and 91–95 is 94 codes for 89 subjects; the
table holds 01–79, 83, 86, 87, 89 and 90–95 (`90` is Запорожская область in the FNS codes); the
former okrug codes 80–82, 84, 85, 88 have no name.

**61. Q:** Budget and Python.
**A:** `./regions` ≤ 1.6 kB. Python: `russkit.regions` with `regions` (`MappingProxyType`) and
`region_name`.
**Why:** P2, P6.

## M. Phone: landline region

**62. Q:** API.
**A:** `phoneRegion(input: string): string | null` in `russkit/phone`: the subject code for a
Russian landline number whose 3-digit ABC code belongs to exactly one subject (495, 499 → `'77'`;
812 → `'78'`). `null` for mobile (9xx), non-geographic 8xx, Kazakhstan, unparsable input, and
ABC codes shared by several subjects.
**Why:** mobile numbers are portable across regions (MNP since 2013) and DEF ranges are covered
by `russkit/phone-operators`.
**Amended during implementation (ADR 0021):** "exactly one subject" became "a subject that holds
at least two thirds of the code's numbering capacity"; in the registry 495 is about 11 %
Московская область, so the literal rule would give `null` for 495.

**63. Q:** Add `region` to `ParsedPhone`?
**A:** No (Q3, P2).
**Why:** the table would enter `parsePhone`'s import.

**64. Q:** Data source and freshness.
**A:** Generated once per slice from the ABC-3xx/4xx/8xx files of the numbering-plan registry
(Q67) by `scripts/phone-data.mjs`, reduced to "ABC code → subject code" where all ranges of the
code map to one subject; committed as a compact string in `src/phone/regions.ts`. Refreshed by the
same monthly workflow as the operators data (Q70).
**Amended during implementation (ADR 0021):** the registry host answers 403 outside Russia and
uses the Russian Trusted Root CA; the script takes `--input <dir>` for files downloaded by hand,
and the first table came from a 2020 copy of the registry (`Needs: maintainer` — re-run).
**Why:** ABC codes change rarely; one pipeline for both data sets.

**65. Q:** Budget.
**A:** `./phone region` (`{ phoneRegion }`) ≤ 1 kB; the existing `./phone` typical import entry
gets an explicit `import` of the v0.3 exports so its 1 kB stays a like-for-like measure, and a
`./phone, all exports` entry ≤ 1.5 kB is added.
**Why:** P2.

## N. Phone operators (`russkit/phone-operators`)

**66. Q:** API.
**A:** `phoneOperator(input: string): { operator: string; region: string; inn?: string } |
null` — the operator the number range was **allocated** to and the registry's region text
(Russian, e.g. «г. Москва и Московская область»), for RU mobile (DEF 9xx) numbers. `null`
otherwise. Also `dataVersion: string` (the registry date, `YYYY-MM-DD`).
**Why:** the registry's region text does not map to one subject, so it is returned verbatim;
`dataVersion` lets callers show how fresh the data is.

**67. Q:** Data source.
**A:** The open numbering-plan registry of the Ministry of Digital Development (formerly
published by Rossvyaz as `DEF-9xx.csv`; the URL has moved over the years). The script takes the
URL from one constant and fails loudly on a non-200 response or an unexpected header row.
`Needs: maintainer` — confirm the current canonical URL and that the licence allows
redistribution in an MIT package.
**Why:** the URL is not stable; failing loudly beats silently shipping empty data.

**68. Q:** Ported numbers?
**A:** Not handled; the README states that the result is the allocation, not the current
operator, which may differ after porting.
**Why:** porting data is not public.

**69. Q:** Encoding, size, Python.
**A:** Ranges sorted by start, merged where adjacent ranges have the same operator and region;
operators and regions de-duplicated into string tables; ranges stored as delta-encoded base-36
text; binary search at lookup. The script writes `src/phone-operators/data.ts` and
`python/src/russkit/_phone_operators_data.py` from the same intermediate JSON, so both
implementations read identical data. Budget: `./phone-operators` ≤ 60 kB min+gzip, set to
measured + 15 % in the slice (ADR 0002 amendment). Not re-exported from the root entry
(Node would load the data on `import 'russkit'`); Python's `russkit/__init__.py` does not import
it either.
**Why:** P3: heavy and stale-prone data is opt-in by subpath only. Exception to ADR 0001
recorded in ADR 0021.

**70. Q:** Monthly refresh.
**A:** `.github/workflows/phone-data.yml`: `schedule: cron '0 4 2 * *'` and `workflow_dispatch`;
runs `pnpm data:phone`; if the generated files changed, it adds a `patch` changeset and a Python
changelog line and opens (or updates) one pull request from the branch `data/phone` with
`gh pr create`, using the workflow's `GITHUB_TOKEN` with `contents: write` and
`pull-requests: write`. The normal CI and review apply; merging releases npm through the
existing flow. `Needs: maintainer` — enable "Allow GitHub Actions to create and approve pull
requests"; note that PRs opened with `GITHUB_TOKEN` do not trigger CI, so the maintainer either
re-runs CI by closing/reopening the PR or provides a fine-grained token secret
(`PHONE_DATA_TOKEN`) with contents and pull-request write on this repository.
**Why:** a reviewed PR keeps data changes visible; no auto-merge of third-party data. ADR 0021.

**71. Q:** What if the registry is unreachable or the format changes?
**A:** The job fails (red run, GitHub notifies); nothing is committed. A sanity check rejects a
data set that shrinks by more than 10 % in ranges.
**Why:** never publish truncated data.

**72. Q:** Tests.
**A:** Shared fixture `phone-operators.json` with known allocations taken from the committed
data (start, end and middle of several ranges, a gap → `null`); a unit test of the encoder
round trip (decode(encode(x)) = x) in the script's own test; property: every range start and end
resolves to its operator.
**Why:** data-driven module; tests must not depend on the network.

**73. Q:** Python release for data updates?
**A:** The data PR updates the Python data module too; Python releases stay manual (ADR 0016), so
the Python data is as fresh as the last `py-v*` tag.
**Why:** keeps ADR 0016 unchanged.

## O. Names (`russkit/names`)

**74. Q:** API.
**A:** `declineName(name: { last?: string; first?: string; middle?: string }, grammaticalCase:
Case, opts?: { gender?: 'm' | 'f' }): { last?: string; first?: string; middle?: string }`, the
same keys as given. `declineName({ last: 'Иванов', first: 'Иван', middle: 'Иванович' },
'dative')` → `{ last: 'Иванову', first: 'Ивану', middle: 'Ивановичу' }`. Also
`detectGender(name): 'm' | 'f' | null`.
**Why:** names are stored as separate fields in almost every system; the object keeps the parts
unambiguous. Joining is the caller's order (`[last, first, middle].join(' ')`).

**75. Q:** A string input («Иванов Иван Иванович»)?
**A:** Not accepted; the README shows how to split when the order is known.
**Why:** word order varies («Иван Иванович Иванов»); guessing it is out of scope.

**76. Q:** Gender detection.
**A:** `opts.gender` wins. Otherwise: the patronymic (`-ич` → m; `-на` → f; `оглы`/`улы` → m,
`кызы`/`гызы` → f), then the last name (`-ов/-ев/-ин/-ын/-ский/-цкий/-ой` → m, `-ова/-ева/-ина/
-ына/-ская/-цкая` → f), then the first name (a dictionary of common names plus endings; `-а/-я`
→ f except a list such as Никита, Илья, Кузьма, Фома, Лука, Савва, Даня, Саша). If still unknown,
the name is declined with gender-neutral rules: endings that do not depend on gender are
declined, last names that decline only for men (consonant endings: Шмидт, Гусь) stay unchanged.
**Why:** mailings must never throw on an odd name; neutral rules are the safe default.

**77. Q:** Rule source.
**A:** A compact rule set derived from the open-source `petrovich-rules` data (MIT), reduced to
suffix rules and an exceptions list, with attribution in `LICENSE`'s third-party notice section
and in the source header. `Needs: maintainer` — approve vendoring MIT-licensed rule data with
attribution.
**Why:** a proven rule corpus; writing rules from scratch would miss many exceptions. ADR 0023.

**78. Q:** Indeclinable and special cases.
**A:** Indeclinable last names (`-ых/-их`, `-ко`, `-аго/-яго`, `-ово`, vowel endings like
Гёте/Шоу, Ге) stay unchanged; double last names (Римский-Корсаков) decline each part; Turkic
patronymics (`Гусейн оглы`, `Гусейн кызы`) stay unchanged, as in official usage («Мамедову Ахмеду
Гусейн оглы»). Capitalization of
each part is preserved (`ИВАНОВ` → `ИВАНОВУ`, `иванов` → `иванову`). `ё` is preserved where the
input has it. Empty or missing parts are returned as given.
**Why:** the common rules of official correspondence.

**79. Q:** Errors.
**A:** Never throws for strings; an unknown case or gender throws `RangeError` (programming
error).
**Why:** P5 analogue: data never throws, misuse does.

**80. Q:** Budget and tests.
**A:** `./names` ≤ 3 kB (`{ declineName }`), `./names, all exports` ≤ 3.2 kB. Shared fixture
`names.json` with 500+ cases (all six cases of 80+ full names covering every rule group and each
exception class); property tests: nominative is the identity, output never contains spaces that
were not in the input, declining a name twice in the same case is stable for nominative input.
Python: `russkit.names.decline_name(name: Mapping[str, str], case, *, gender=None) -> dict`
(returns a plain `dict` with the same keys) and `detect_gender`.
**Why:** P2, P6; names are the module with the most edge cases.
_Implemented:_ `opts.gender` also accepts `null`, extra keys are kept, and the rule derivation
from petrovich is recorded in ADR 0023, amendment.

**81. Q:** Is `names` re-exported from the root?
**A:** Yes (3 kB, tree-shakable), as ADR 0001 requires. `regions` too. Root size limit = sum of
the full-subpath limits it re-exports (phone-operators excluded).
**Why:** ADR 0001.

## P. Docs

**82. Q:** README and spec.
**A:** The README stays Russian (CLAUDE.md); each slice adds its section and table rows with
sizes; the English section at the end gets one line per new subpath. `docs/spec.md` §4 gains
§4.5 (names), §4.6 (regions), §4.7 (phone-operators) and the new exports of §4.2–§4.4; §5 gains
the budget table; §6 gains the test plan; §10 points to this log. New domain terms go into
`GLOSSARY.md` in each slice (subject code, ABC/DEF code, allocation, ЕНП, Luhn, KIO, ordinal,
case, animacy).
**Why:** existing definition of done (issue template).

## Q. Demo site (GitHub Pages)

**83. Q:** Stack.
Options: (a) a framework (React, Svelte); (b) vanilla TypeScript with Vite, as llmmend's `site/`.
**A:** (b). `site/vite.config.mjs` with `root` = generated pages, `base: '/russkit/'`, and
aliases `russkit/<module>` → `src/<module>/index.ts`, so the site always runs the current code.
`vite` is a root devDependency; no runtime dependencies.
**Why:** mirrors llmmend (maintainer's request); the demo of a zero-dependency library should
weigh little. ADR 0024.

**84. Q:** Pages and URLs.
**A:** Three static pages generated by `site/pages.mjs`, each with its own `<title>`, meta
description, canonical URL and Open Graph tags, for search traffic (§10 "an SEO page in its own
right"): `/russkit/` — «Проверка реквизитов» (INN, KPP, OGRN, OGRNIP, SNILS, BIK, settlement and
correspondent accounts); `/russkit/summa-propisyu/` — «Сумма прописью»; `/russkit/telefon/` —
«Форматирование телефонов» (parse, all four styles, an as-you-type input). A tab bar links the
pages. `sitemap.xml` and `robots.txt` are emitted.
**Why:** one page per search intent, as llmmend does per tab.

**85. Q:** UI language.
**A:** Russian only (`lang="ru"`), including error messages from `messages`; the footer links to
the repository and npm/PyPI.
**Why:** the audience is Russian-speaking developers (§10, CLAUDE.md).

**86. Q:** Privacy and state.
**A:** Everything runs in the browser; nothing is sent anywhere. No URL state for requisites
(SNILS is personal data); the amount page keeps its input in the URL hash so a result can be
shared. Optional GoatCounter (cookie-free) counter only when the repository variable
`GOATCOUNTER` is set, as in llmmend.
**Why:** a requisites checker must not leak what people paste into it.

**87. Q:** Deployment and CI.
**A:** `.github/workflows/pages.yml` as llmmend's: on push to `main` and `workflow_dispatch`,
`pnpm site:build`, `actions/upload-pages-artifact` from `site/dist`, `actions/deploy-pages` in the
`github-pages` environment with `pages: write` and `id-token: write` only on the deploy job;
`concurrency: pages`. `ci.yml` runs `pnpm site:build` in the `check` job on pull requests. Site
URL: https://nightlightmare.github.io/russkit/. `Needs: maintainer` — set Settings → Pages →
Source to "GitHub Actions"; optionally create the `GOATCOUNTER` variable and add the site URL
to the repository's About. `package.json` `homepage` stays the README; the README gets a «Демо»
link.
_Reversed by promo Q52 (`docs/design/promo.md`): `package.json` `homepage` is now the docs site,
https://nightlightmare.github.io/russkit/._
**Why:** the same proven setup; a broken site build fails the PR, not the deploy.

**88. Q:** Which features does the demo show, and does it depend on stage 2?
**A:** Only shipped v0.1–v0.4 features, so it can ship in parallel with stage 2. Stage 2 slices
may add their feature to the demo afterwards (not part of their acceptance criteria).
**Why:** no blocking dependency.

**89. Q:** Site tests and quality bars.
**A:** `pnpm site:build` must pass in CI; a small Vitest test of the pure view helpers in
`site/src` (formatting results into text) is included in `test/` but excluded from coverage
thresholds (coverage `include` stays `src/**`). No browser automation: the pages are checked by
hand in the PR (Chrome, Firefox, Safari on desktop and one mobile browser).
**Why:** the site is not shipped in the package; keep its CI cost low.

**90. Q:** Is the site published in npm?
**A:** No: `files` is `["dist"]`; `site/` and `site/dist` are outside it. `.gitignore` adds
`site/dist` and `site/.pages`.
**Why:** package boundaries (ADR 0013).

## R. Slices

**91. Q:** How is the work cut?
**A:** Seventeen PR-sized slices in `.scratch/stage-2/` (one feature each): 01 declineNumber, 02
ordinals (depends 01), 03 dates (depends 02), 04 decimals and percents, 05 VAT, 06 classifiers,
07 Luhn and KIO, 08 documents, 09 plates, 10 VIN, 11 KPP reasons and info functions, 12 regions,
13 phone region (with the data script), 14 phone-operators (depends 13), 15 monthly data refresh
(depends 14), 16 names, 17 demo site. Everything else is independent and can run in parallel.
Slices touching `package.json` `size-limit`, `tsdown.config.ts`, `scripts/smoke.mjs` and the
README will conflict textually; the later PR rebases (each adds its own lines).
**Why:** one reviewable feature per PR.
