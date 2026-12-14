# 18. Words: numerals in cases and ordinals

Date: 2026-12-14. Status: accepted.

## Context

`docs/spec.md` §10 sketches `numberToWords(5, { case: 'genitive' })` → «пяти» and asks for
ordinal numerals («двадцать первое мая»). `numberToWords` is in the typical import of
`russkit/words` (1.45 of 1.5 kB) and is used by `amountInWords`; an option cannot be
tree-shaken. The spec says nothing about animacy, how composite numerals decline, ordinals of
round numbers (2000 → «двухтысячный»), or `ё`.

## Decision

- **Separate functions.** `declineNumber(n, grammaticalCase, { gender, animate })` and
  `ordinalToWords(n, { gender, plural, case, animate })`. `numberToWords` is unchanged; the
  spec's sketch is replaced. This follows the size principle of §5 over the sketch.
- **Cases** are `Case = 'nominative' | 'genitive' | 'dative' | 'accusative' | 'instrumental' |
  'prepositional'`, one type shared with `russkit/names`.
- **Every word of a cardinal declines** («двух тысяч трехсот сорока пяти»). Scale nouns take the
  singular of the case after 1 and the plural of the case after 2 or more; сорок, девяносто, сто
  have the oblique form -а; ноль declines as a noun.
- **Accusative.** Inanimate: as the nominative, except одна → одну. Animate (`animate: true`):
  only the simple numerals 1–4 change (одного/одну/одно, двух, трех, четырех); composite
  numerals ending in 1–4 keep the nominative form («двадцать два студента»), as the norm
  prescribes. Ordinals: masculine singular and plural accusative follow animacy.
- **Ordinals.** Only the last word is ordinal; preceding words stay nominative cardinals. A
  trailing scale word fuses with its multiplier in the genitive: «тысячный», «двухтысячный»,
  «двадцатиоднотысячный» (1 → `одно` inside a compound), «сорокатысячный», «девяностотысячный»,
  «стотысячный», «трехсоттысячный», «миллионный». 0 → «нулевой». Range 0 ≤ n < 10^21.
- **`е`, not `ё`**, in трех, четырех, трехсот, четырехсот, трехсотый and their compounds, with no
  option: the existing output has no `ё`, and the legal and accounting documents this module
  serves write `е`.
- «минус» is not declined (`минус двух`). Invalid input and an unknown case throw `RangeError`,
  as in ADR 0007.

## Amendment (2026-12-14, `declineNumber` implementation)

- **Animate один in composites.** The decision above keeps every composite numeral ending in 1–4
  in the nominative. That is the norm for 2–4 («вижу двадцать два студента»), but один in a
  composite numeral agrees with its singular noun like an adjective, animacy included: «вижу
  двадцать одного студента», «сто одного участника»; «двадцать один студента» is not Russian. So
  with `animate: true` a final один (masculine) also becomes одного; одна → одну as in the
  inanimate accusative, одно stays. Composites ending in 2–4 keep the nominative as decided.
- **Variant forms.** Where the norm allows two forms, the code writes one: instrumental
  «тысячей» (not «тысячью»), «восемью», «восемьюдесятью», «восемьюстами» (not «восьмью…»).
- **Accusative of тысяча.** The scale noun follows the case like any noun: «одну тысячу»,
  «двадцать одну тысячу»; миллион and larger are inanimate and keep the nominative.
- **Derivation.** Oblique forms are derived from the nominative spelling word by word: a small
  table for один/одна/одно, два/две, три, четыре, восемь, ноль, тысяча; -а for сорок, девяносто,
  сто; both parts for 50–80 and 200–900; -ь → -и/-ью for the rest. A scale noun is singular when
  its nominative form is (after 1), plural otherwise.

## Consequences

Callers of `amountInWords` and `numberToWords` pay nothing for cases. `declineNumber(n,
'nominative')` equals `numberToWords(n)`, which the tests assert. Callers who want `ё` post-process
the text.
