"""Numbers and money amounts in Russian words: «одна тысяча двести тридцать четыре рубля»."""

from __future__ import annotations

import contextlib
import math
import re
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from types import MappingProxyType
from typing import Literal

from ._case import Case
from ._number import JS_WHITESPACE, js_string
from .plural import Forms, _form_index

__all__ = [
    "Case",
    "CurrencyCode",
    "CurrencyDef",
    "CurrencyUnit",
    "Gender",
    "MinorStyle",
    "VatMode",
    "amount_in_words",
    "amount_in_words_from_minor",
    "amount_with_vat",
    "currencies",
    "date_to_words",
    "decimal_to_words",
    "decline_number",
    "number_to_words",
    "ordinal_to_words",
    "percent_to_words",
]

Gender = Literal["m", "f", "n"]
"""Grammatical gender of the counted noun: masculine, feminine, neuter."""
CurrencyCode = Literal["RUB", "USD", "EUR", "CNY", "KZT", "BYN"]
"""Codes of the built-in currencies (ISO 4217)."""
MinorStyle = Literal["digits", "words", "none"]
"""How the minor units are written: «56 копеек», «пятьдесят шесть копеек» or not at all."""
VatMode = Literal["included", "added"]
"""Whether the amount already contains the VAT or the VAT is added on top of it."""

_ONES = ["_", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"]
_TEENS = [
    "десять",
    "одиннадцать",
    "двенадцать",
    "тринадцать",
    "четырнадцать",
    "пятнадцать",
    "шестнадцать",
    "семнадцать",
    "восемнадцать",
    "девятнадцать",
]
_TENS = [
    "_",
    "_",
    "двадцать",
    "тридцать",
    "сорок",
    "пятьдесят",
    "шестьдесят",
    "семьдесят",
    "восемьдесят",
    "девяносто",
]
_HUNDREDS = [
    "_",
    "сто",
    "двести",
    "триста",
    "четыреста",
    "пятьсот",
    "шестьсот",
    "семьсот",
    "восемьсот",
    "девятьсот",
]
# Only 1 and 2 agree in gender: один/одна/одно, два/две/два.
_ONE_TWO: dict[str, tuple[str, ...]] = {"f": ("одна", "две"), "n": ("одно", "два")}

# Scale words for 1000^1, 1000^2, …: тысяча is feminine, the rest masculine. Short scale up to
# квинтиллион (10^18), so numbers below 10^21 can be spelled.
_SCALES: tuple[Forms, ...] = (
    ("тысяча", "тысячи", "тысяч"),
    *(
        (s, s + "а", s + "ов")
        for s in ["миллион", "миллиард", "триллион", "квадриллион", "квинтиллион"]
    ),
)
_LIMIT = 1000 ** (len(_SCALES) + 1)


def _spell_triad(n: int, gender: str) -> list[str]:
    """Spell a group of three digits (1..999); `gender` applies to 1 and 2."""
    hundreds, tens, ones = n // 100, n // 10 % 10, n % 10
    words = [_HUNDREDS[hundreds]] if hundreds else []
    if tens == 1:
        return [*words, _TEENS[ones]]
    if tens:
        words.append(_TENS[tens])
    if ones:
        words.append(_ONE_TWO[gender][ones - 1] if gender in _ONE_TWO and ones < 3 else _ONES[ones])
    return words


def _spell(n: int, gender: str) -> str:
    """Spell a non-negative integer; `gender` applies to the last group only."""
    if not n:
        return "ноль"
    if n >= _LIMIT:
        raise ValueError(f"Invalid number: {n}")
    words: list[str] = []
    scale = -1
    while n:
        n, value = divmod(n, 1000)
        if value:
            # тысяча is feminine; миллион and larger are masculine whatever the noun is.
            group_gender = gender if scale < 0 else "f" if scale == 0 else "m"
            forms = [_SCALES[scale][_form_index(value)]] if scale >= 0 else []
            words[:0] = [*_spell_triad(value, group_gender), *forms]
        scale += 1
    return " ".join(words)


def _to_int(n: int | float | Decimal) -> int:
    """`n` as an exact integer; `ValueError` for fractions, NaN and ±infinity."""
    if isinstance(n, int):
        return n
    if isinstance(n, float) and math.isfinite(n) and n.is_integer():
        return int(n)
    if isinstance(n, Decimal) and n.is_finite() and n == n.to_integral_value():
        return int(n)
    if isinstance(n, float | Decimal):
        raise ValueError(f"Invalid number: {n}")
    raise TypeError(f"Expected an int, float or Decimal, got {type(n).__name__}")


def number_to_words(n: int | float | Decimal, *, gender: Gender = "m") -> str:
    """Spell an integer in Russian words.

    The gender (default masculine) applies to the last group and picks один/одна/одно,
    два/две. Negative numbers get «минус». Integers up to 10^21 − 1 (квинтиллионы); a float or
    `Decimal` must be integral.

    >>> number_to_words(2, gender="f")
    'две'
    >>> number_to_words(1_000_001)
    'один миллион один'

    Raises:
        ValueError: for fractions, NaN, ±infinity and |n| ≥ 10^21.

    """
    value = _to_int(n)
    return ("минус " if value < 0 else "") + _spell(abs(value), gender)


_CASES: tuple[str, ...] = (
    "nominative",
    "genitive",
    "dative",
    "accusative",
    "instrumental",
    "prepositional",
)
# Genitive, dative, instrumental and prepositional of the words no rule derives.
_ONE = ("одного", "одному", "одним", "одном")
_TWO = ("двух", "двум", "двумя", "двух")
_IRREGULAR: dict[str, tuple[str, ...]] = {
    "один": _ONE,
    "одно": _ONE,
    "одна": ("одной", "одной", "одной", "одной"),
    "два": _TWO,
    "две": _TWO,
    "три": ("трех", "трем", "тремя", "трех"),
    "четыре": ("четырех", "четырем", "четырьмя", "четырех"),
    "восемь": ("восьми", "восьми", "восемью", "восьми"),
    "ноль": ("ноля", "нолю", "нолем", "ноле"),
    "тысяча": ("тысячи", "тысяче", "тысячей", "тысяче"),
}
_COMPOUND = re.compile(r"(.+?)(десят|сот|ста|сти)")
_HUNDREDS_OBLIQUE = ("сот", "стам", "стами", "стах")


def _oblique(word: str, slot: int) -> str:
    """Return the oblique form of a nominative numeral word.

    `slot` is 0..3 for the genitive, dative, instrumental and prepositional.
    """
    if word in _IRREGULAR:
        return _IRREGULAR[word][slot]
    # сорок, девяносто, сто: one form -а for every oblique case.
    if word in ("сорок", "девяносто", "сто"):
        return word.removesuffix("о") + "а"
    # 50–80 and 200–900: both parts decline (пятидесяти, пятьюдесятью; двухсот, двумстам).
    compound = _COMPOUND.fullmatch(word)
    if compound:
        head, tail = compound[1], compound[2]
        if tail == "десят":
            return _oblique(head, slot) + ("десятью" if slot == 2 else "десяти")
        return _oblique(head, slot) + _HUNDREDS_OBLIQUE[slot]
    # 5–20 and 30: -ь → -и, -ью.
    if word.endswith("ь"):
        return word[:-1] + ("ью" if slot == 2 else "и")
    # A scale noun after 2 or more (тысячи, тысяч, миллиона, миллионов): the plural of the case.
    stem = re.sub(r"(и|а|ов)$", "", word)
    if stem != word or stem == "тысяч":
        return stem + ("" if stem == "тысяч" and slot == 0 else ("ов", "ам", "ами", "ах")[slot])
    # миллион and larger after 1: the singular of the case.
    return word + ("а", "у", "ом", "е")[slot]


def decline_number(
    n: int | float | Decimal,
    case: Case,
    /,
    *,
    gender: Gender = "m",
    animate: bool = False,
) -> str:
    """Spell an integer in Russian words in a grammatical case.

    Every word declines, as the literary norm prescribes: «двух тысяч трехсот сорока пяти». The
    gender (default masculine) applies to the last group, as in `number_to_words`. In the
    accusative, `animate=True` (a noun like «студент») turns один, два, три, четыре into
    одного, двух, трех, четырех, but only when the numeral is one of them alone (or, for один,
    ends a composite one): «двадцать два студента». «минус» does not decline; `е` is written
    for `ё` (трех, четырех).

    >>> decline_number(30, "genitive")
    'тридцати'
    >>> decline_number(2345, "instrumental", gender="f")
    'двумя тысячами тремястами сорока пятью'
    >>> decline_number(2, "accusative", animate=True)
    'двух'

    Raises:
        ValueError: for fractions, NaN, ±infinity, |n| ≥ 10^21 and an unknown case.

    """
    if case not in _CASES:
        raise ValueError(f"Invalid case: {case}")
    c = _CASES.index(case)
    value = _to_int(n)
    words = _spell(abs(value), gender).split(" ")
    if c == 3:
        # The accusative is the nominative, except одна → одну, тысяча → тысячу and animacy.
        last = len(words) - 1
        words = [
            "одну"
            if word == "одна"
            else "тысячу"
            if word == "тысяча"
            else _oblique(word, 0)
            if animate and i == last and (word == "один" or 1 < abs(value) < 5)
            else word
            for i, word in enumerate(words)
        ]
    elif c:
        slot = c - 1 - (c > 3)
        words = [_oblique(word, slot) for word in words]
    return ("минус " if value < 0 else "") + " ".join(words)


# Ordinals no rule derives, by the cardinal word; the others drop -ь (пятый) or take the
# genitive (пятидесятый, двухсотый).
_ORDINALS: dict[str, str] = {
    "ноль": "нулевой",
    "один": "первый",
    "два": "второй",
    "три": "третий",
    "четыре": "четвертый",
    "шесть": "шестой",
    "семь": "седьмой",
    "восемь": "восьмой",
    "сорок": "сороковой",
    "сто": "сотый",
    "девяносто": "девяностый",
}
# Genitives no rule derives, as they appear inside a compound (одно, сто: стотысячный).
_GENITIVES: dict[str, str] = {
    "один": "одно",
    "два": "двух",
    "две": "двух",
    "три": "трех",
    "четыре": "четырех",
    "восемь": "восьми",
    "сорок": "сорока",
    "сто": "сто",
    "девяносто": "девяносто",
}
# Adjective endings of a hard stem (первый) and of the soft третий (третьего).
_HARD = ("ый", "ого", "ому", "ым", "ом", "ая", "ой", "ую", "ое", "ые", "ых", "ыми")
_SOFT = ("ий", "ьего", "ьему", "ьим", "ьем", "ья", "ьей", "ью", "ье", "ьи", "ьих", "ьими")
# For the masculine, feminine, neuter and plural: the index into _HARD of each case; the
# accusative is the inanimate one.
_ENDINGS = (
    (0, 1, 2, 0, 3, 4),
    (5, 6, 6, 7, 6, 6),
    (8, 1, 2, 8, 3, 4),
    (9, 10, 3, 9, 11, 10),
)


def _genitive(word: str) -> str:
    """Return the genitive stem of a cardinal word inside a compound: двух, пятидесяти."""
    if word in _GENITIVES:
        return _GENITIVES[word]
    # 50–80 and 200–900: both parts (пяти-десяти, двух-сот).
    compound = _COMPOUND.fullmatch(word)
    if compound:
        return _genitive(compound[1]) + ("десяти" if compound[2] == "десят" else "сот")
    return word[:-1] + "и"


def ordinal_to_words(
    n: int | float | Decimal,
    /,
    *,
    gender: Gender = "m",
    plural: bool = False,
    case: Case = "nominative",
    animate: bool = False,
) -> str:
    """Spell an ordinal numeral in Russian words.

    Only the last word is ordinal; the words before it stay nominative cardinals: «две тысячи
    двадцать седьмой». A round number fuses its last group with the scale word: «двухтысячный»,
    «двадцатиоднотысячный», «один миллион пятисоттысячный». `gender` is ignored with
    `plural=True`, and `animate` only changes the masculine and plural accusative. `е` is
    written for `ё`.

    >>> ordinal_to_words(21, gender="n")
    'двадцать первое'
    >>> ordinal_to_words(2027, case="genitive")
    'две тысячи двадцать седьмого'
    >>> ordinal_to_words(2000)
    'двухтысячный'

    Raises:
        ValueError: for negative numbers, fractions, NaN, ±infinity, n ≥ 10^21 and an unknown
            case.

    """
    if case not in _CASES:
        raise ValueError(f"Invalid case: {case}")
    c = _CASES.index(case)
    value = _to_int(n)
    if not 0 <= value < _LIMIT:
        raise ValueError(f"Invalid number: {n}")
    # 0 masculine, 1 feminine, 2 neuter, 3 plural.
    kind = 3 if plural else {"f": 1, "n": 2}.get(gender, 0)
    # The animate accusative of the masculine and the plural is the genitive.
    if c == 3 and animate and kind in (0, 3):
        c = 1
    # Strip the trailing zero groups: `scale` of them; `group` is the last non-zero group.
    scale, rest = 0, value
    while rest and not rest % 1000:
        rest //= 1000
        scale += 1
    group = rest % 1000
    if scale:
        # The group in the genitive fused with the scale word: двадцатиоднотысячный,
        # стотысячный; миллионный for a group of 1.
        head = _spell((rest - group) * 1000**scale, "m").split(" ") if rest > group else []
        multiplier = "".join(map(_genitive, _spell_triad(group, "m"))) if group > 1 else ""
        word = multiplier + _SCALES[scale - 1][0].removesuffix("а") + "ный"
    else:
        head = _spell(value, "m").split(" ")
        last = head.pop()
        word = (
            _ORDINALS.get(last)
            or (last[:-1] if last.endswith("ь") else _genitive(last).removesuffix("и")) + "ый"
        )
    i = _ENDINGS[kind][c]
    ending = (_SOFT if word.endswith("ий") else _HARD)[i]
    # второй, шестой, седьмой, восьмой, сороковой, нулевой keep their stressed -ой.
    if not i and word.endswith("ой"):
        ending = "ой"
    return " ".join([*head, word[:-2] + ending])


@dataclass(frozen=True)
class CurrencyUnit:
    """A major or minor currency unit: its forms and gender."""

    forms: Forms
    gender: Gender


@dataclass(frozen=True)
class CurrencyDef:
    """A currency: the major and minor units, and the number of minor digits."""

    major: CurrencyUnit
    minor: CurrencyUnit
    minor_units: int


_KOPECK = CurrencyUnit(("копейка", "копейки", "копеек"), "f")
_CENT = CurrencyUnit(("цент", "цента", "центов"), "m")

currencies: Mapping[CurrencyCode, CurrencyDef] = MappingProxyType(
    {
        "RUB": CurrencyDef(CurrencyUnit(("рубль", "рубля", "рублей"), "m"), _KOPECK, 2),
        "USD": CurrencyDef(
            CurrencyUnit(("доллар США", "доллара США", "долларов США"), "m"), _CENT, 2
        ),
        "EUR": CurrencyDef(CurrencyUnit(("евро", "евро", "евро"), "n"), _CENT, 2),
        "CNY": CurrencyDef(
            CurrencyUnit(("юань", "юаня", "юаней"), "m"),
            CurrencyUnit(("фэнь", "фэня", "фэней"), "m"),
            2,
        ),
        "KZT": CurrencyDef(
            CurrencyUnit(("тенге", "тенге", "тенге"), "m"),
            CurrencyUnit(("тиын", "тиына", "тиынов"), "m"),
            2,
        ),
        "BYN": CurrencyDef(
            CurrencyUnit(("белорусский рубль", "белорусских рубля", "белорусских рублей"), "m"),
            _KOPECK,
            2,
        ),
    }
)
"""Built-in currencies (read-only). Евро is neuter and indeclinable; тенге is masculine."""

# Sign, integer digits, optional fraction after a dot or a comma. U+2212 is the minus sign.
_AMOUNT = re.compile(r"(?:\+|([-−]))?([0-9]+)(?:[.,]([0-9]+))?")
_WHITESPACE = re.compile(f"[{re.escape(JS_WHITESPACE)}]")


def _text(amount: object, what: str = "amount") -> str:
    """Return the decimal text of an amount (or a rate), as TypeScript reads `String(amount)`."""
    if isinstance(amount, str):
        return amount
    if isinstance(amount, bool):
        raise TypeError(f"Expected a number for the {what}, got bool")
    if isinstance(amount, int):
        return str(amount)
    if isinstance(amount, float):
        return js_string(amount)
    if isinstance(amount, Decimal):
        return format(amount, "f") if amount.is_finite() else str(amount)
    raise TypeError(f"Expected a Decimal, int, str or float {what}, got {type(amount).__name__}")


def _parse_decimal(value: object, what: str) -> tuple[bool, str, str]:
    """Read a decimal from its text: (negative sign, integer digits, fraction digits or "")."""
    match = _AMOUNT.fullmatch(_WHITESPACE.sub("", _text(value)))
    if not match:
        raise ValueError(f"Invalid {what}: {value}")
    return bool(match[1]), match[2], match[3] or ""


def _to_minor_units(amount: object, minor_units: int, integer: bool) -> int:
    """Scale a decimal amount by 10^`minor_units` into an exact count of minor units.

    Extra fraction digits are rounded half up, away from zero. With `integer`, any fraction is
    rejected instead.
    """
    sign, whole, fraction = _parse_decimal(amount, "amount")
    if integer and fraction:
        raise ValueError(f"Invalid amount: {amount}")
    total = int(whole + fraction[:minor_units].ljust(minor_units, "0"))
    if fraction[minor_units : minor_units + 1] > "4":
        total += 1
    return -total if sign else total


def _say(value: int, unit: CurrencyUnit, digits: str = "") -> str:
    """`value` in words (or as `digits`) followed by the agreeing form of the unit."""
    return f"{digits or _spell(value, unit.gender)} {unit.forms[_form_index(value)]}"


def _definition(currency: CurrencyCode | CurrencyDef) -> CurrencyDef:
    """Return the definition of a currency code, or a custom definition as is."""
    if isinstance(currency, CurrencyDef):
        return currency
    if isinstance(currency, str) and currency in currencies:
        return currencies[currency]
    raise ValueError(f"Invalid currency: {currency}")


def _words(total: int, definition: CurrencyDef, minor: MinorStyle, zero_minor: bool) -> str:
    """`total` minor units of `definition` in words, not capitalized."""
    major, rest = divmod(abs(total), 10**definition.minor_units)
    text = ("минус " if total < 0 else "") + _say(major, definition.major)
    if definition.minor_units and minor != "none" and (rest or zero_minor):
        digits = "" if minor == "words" else str(rest).zfill(definition.minor_units)
        text += " " + _say(rest, definition.minor, digits)
    return text


def _write(
    amount: object,
    currency: CurrencyCode | CurrencyDef,
    minor: MinorStyle,
    capitalize: bool,
    zero_minor: bool,
    from_minor: bool,
) -> str:
    definition = _definition(currency)
    total = _to_minor_units(amount, 0 if from_minor else definition.minor_units, from_minor)
    text = _words(total, definition, minor, zero_minor)
    return text[0].upper() + text[1:] if capitalize else text


def amount_in_words(
    amount: Decimal | int | str | float,
    /,
    *,
    currency: CurrencyCode | CurrencyDef = "RUB",
    minor: MinorStyle = "digits",
    capitalize: bool = True,
    zero_minor: bool = True,
) -> str:
    """Write a money amount in words, as on invoices and contracts.

    The amount is in major units (rubles), whatever its type: `100` and `Decimal("100")` are both
    100 rubles. Strings are parsed exactly (`"1 234,56"`); a float is read from its shortest
    decimal text (`0.1 + 0.2` is 30 kopecks), so prefer `Decimal` or `str` for money. Extra
    fraction digits are rounded half up. Negative amounts get «минус». For a count of minor
    units (kopecks) use `amount_in_words_from_minor`.

    >>> amount_in_words(Decimal("1234.56"))
    'Одна тысяча двести тридцать четыре рубля 56 копеек'
    >>> amount_in_words("1000000.00", minor="words")
    'Один миллион рублей ноль копеек'

    Raises:
        ValueError: for an unparsable amount, an unknown currency or |amount| ≥ 10^21.

    """
    return _write(amount, currency, minor, capitalize, zero_minor, from_minor=False)


def amount_in_words_from_minor(
    amount: int | str,
    /,
    *,
    currency: CurrencyCode | CurrencyDef = "RUB",
    minor: MinorStyle = "digits",
    capitalize: bool = True,
    zero_minor: bool = True,
) -> str:
    """Like `amount_in_words`, but `amount` is an integer count of minor units (kopecks, cents).

    The currency's `minor_units` digits are its fraction.

    >>> amount_in_words_from_minor(123456)
    'Одна тысяча двести тридцать четыре рубля 56 копеек'

    Raises:
        ValueError: for anything but an integer, an unknown currency or a too large amount.

    """
    return _write(amount, currency, minor, capitalize, zero_minor, from_minor=True)


# Denominator stems for 1–6 fraction digits; with целая they take the feminine (-ая, -ых, -ых).
_STEMS = ("цел", "десят", "сот", "тысячн", "десятитысячн", "стотысячн", "миллионн")
_PERCENT = CurrencyUnit(("процент", "процента", "процентов"), "m")


_MONTHS = (
    "января",
    "февраля",
    "марта",
    "апреля",
    "мая",
    "июня",
    "июля",
    "августа",
    "сентября",
    "октября",
    "ноября",
    "декабря",
)
_ISO_DATE = re.compile(r"([0-9]{4})-([0-9]{2})-([0-9]{2})")


def _parse_date(text: str) -> date:
    """Parse an exact `YYYY-MM-DD` string; `ValueError` for anything else."""
    match = _ISO_DATE.fullmatch(text)
    if match:
        with contextlib.suppress(ValueError):
            return date(*map(int, match.groups()))
    raise ValueError(f"Invalid date: {text}")


def date_to_words(
    value: date | str,
    /,
    *,
    day: Literal["words", "digits"] = "words",
    year: Literal["words", "digits"] = "words",
    case: Case = "nominative",
) -> str:
    """Write a calendar date in Russian words, as in contracts and powers of attorney.

    The day is a neuter ordinal in `case`, the month is genitive and the year is a genitive
    ordinal with «года»; `day="digits"` and `year="digits"` keep the numbers. Never capitalized.
    A string must be exactly `YYYY-MM-DD`; a `datetime` is read through its date part.

    >>> date_to_words("2027-01-01")
    'первое января две тысячи двадцать седьмого года'
    >>> date_to_words("2027-01-01", case="genitive", year="digits")
    'первого января 2027 года'

    Raises:
        ValueError: for an impossible date (`"2027-02-30"`), the year 0000, any other string
            format and an unknown case.
        TypeError: for anything but a `str` or a `datetime.date`.

    """
    if isinstance(value, str):
        value = _parse_date(value)
    elif not isinstance(value, date):
        raise TypeError(f"Invalid date type: {type(value).__name__}")
    # Spelled even for digits, so that an unknown case always raises.
    words = ordinal_to_words(value.day, gender="n", case=case)
    return " ".join(
        (
            str(value.day) if day == "digits" else words,
            _MONTHS[value.month - 1],
            str(value.year) if year == "digits" else ordinal_to_words(value.year, case="genitive"),
            "года",
        )
    )


def _feminine(n: int, stem: str) -> str:
    """`n` (feminine) followed by the feminine adjective `stem` agreeing with it."""
    return f"{_spell(n, 'f')} {stem}{'ых' if _form_index(n) else 'ая'}"


def decimal_to_words(
    value: Decimal | int | str | float, /, *, unit: CurrencyUnit | None = None
) -> str:
    """Write a decimal fraction in words, digits as written.

    Trailing zeros are kept and nothing is rounded: `"5.50"` is «пять целых пятьдесят сотых»,
    and a `Decimal` keeps the digits of its exponent. The integer part takes «целая/целых», the
    fraction its denominator (десятая … миллионная). The `unit` (a `CurrencyUnit`: forms and
    gender) follows in its `few` form (the genitive singular) after a fraction, and in the
    agreeing form after an integer, which is spelled in the unit's gender. Input is read like an
    amount: strings exactly (`"1 234,5"`), a float from its shortest decimal text.

    >>> decimal_to_words("0.25")
    'ноль целых двадцать пять сотых'
    >>> decimal_to_words(Decimal("5.50"))
    'пять целых пятьдесят сотых'
    >>> decimal_to_words(2, unit=CurrencyUnit(("тонна", "тонны", "тонн"), "f"))
    'две тонны'

    Raises:
        ValueError: for an unparsable value, more than 6 fraction digits or |value| ≥ 10^21.

    """
    sign, whole_digits, fraction = _parse_decimal(value, "number")
    if len(fraction) > 6:
        raise ValueError(f"Invalid number: {value}")
    whole = int(whole_digits)
    if fraction:
        text = f"{_feminine(whole, _STEMS[0])} {_feminine(int(fraction), _STEMS[len(fraction)])}"
    else:
        text = _spell(whole, unit.gender if unit else "m")
    if sign and (whole or fraction.strip("0")):
        text = "минус " + text
    return f"{text} {unit.forms[1 if fraction else _form_index(whole)]}" if unit else text


def percent_to_words(value: Decimal | int | str | float, /) -> str:
    """`decimal_to_words` with the unit процент.

    >>> percent_to_words("12.5")
    'двенадцать целых пять десятых процента'
    >>> percent_to_words(22)
    'двадцать два процента'

    Raises:
        ValueError: as `decimal_to_words`.

    """
    return decimal_to_words(value, unit=_PERCENT)


# Integer digits and at most two fraction digits after a dot or a comma.
_RATE = re.compile(r"([0-9]+)(?:[.,]([0-9]{1,2}))?")


def amount_with_vat(
    amount: Decimal | int | str | float,
    /,
    *,
    rate: Decimal | int | str | float | None,
    vat: VatMode = "included",
    currency: CurrencyCode | CurrencyDef = "RUB",
    minor: MinorStyle = "digits",
    capitalize: bool = True,
    zero_minor: bool = True,
) -> str:
    r"""Write a money amount in words followed by its VAT, as on invoices.

    `rate` is required: the VAT rate in percent, a non-negative decimal with at most 2 fraction
    digits (`22`, `"7.5"`, `Decimal("7.5")`), or `None` for «без НДС». With `vat="included"`
    (default) the amount contains the VAT, `round(amount · rate / (100 + rate))`; with
    `"added"` the VAT is `round(amount · rate / 100)` and the text shows `amount + VAT`. Exact,
    in minor units, rounded half up. Both amounts follow the same options; only the first letter
    of the text is capitalized. The rate is printed with a decimal comma and a no-break space
    before «%».

    >>> amount_with_vat("1100", rate=10, minor="none")
    'Одна тысяча сто рублей, в том числе НДС 10\xa0% — сто рублей'
    >>> amount_with_vat("100", rate=None)
    'Сто рублей 00 копеек, без НДС'

    Raises:
        ValueError: for an invalid rate or `vat`, and as `amount_in_words` does.

    """
    if vat not in ("included", "added"):
        raise ValueError(f"Invalid vat: {vat}")
    definition = _definition(currency)
    total = _to_minor_units(amount, definition.minor_units, integer=False)
    tail = ", без НДС"
    if rate is not None:
        match = _RATE.fullmatch(_text(rate, "rate"))
        if not match:
            raise ValueError(f"Invalid rate: {rate}")
        whole, fraction = match[1], match[2] or ""
        # The rate in hundredths of a percent: 7.5 % → 750; the VAT rounded half up.
        hundredths = int(whole + fraction.ljust(2, "0"))
        divisor = 10_000 if vat == "added" else 10_000 + hundredths
        tax = (2 * abs(total) * hundredths + divisor) // (2 * divisor)
        if total < 0:
            tax = -tax
        if vat == "added":
            total += tax
        fraction = fraction.rstrip("0")
        percent = str(int(whole)) + ("," + fraction if fraction else "")
        tail = f", в том числе НДС {percent}\u00a0% — {_words(tax, definition, minor, zero_minor)}"
    text = _words(total, definition, minor, zero_minor) + tail
    return text[0].upper() + text[1:] if capitalize else text
