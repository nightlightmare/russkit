"""Plural forms after a number: «1 файл», «2 файла», «5 файлов», «1,5 файла»."""

from __future__ import annotations

import math
import re
from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal, localcontext
from typing import Literal, Protocol, TypedDict

from ._number import js_string

__all__ = [
    "Forms",
    "NumberFormat",
    "Pluralizer",
    "Units",
    "create_plural",
    "plural",
    "pluralize",
    "units",
]

Forms = tuple[str, str, str]
"""Word forms after a number: `(one, few, many)`, e.g. `("файл", "файла", "файлов")`."""

_NBSP = "\u00a0"


class NumberFormat(TypedDict, total=False):
    """Options of `pluralize(format=...)`: the subset of `Intl.NumberFormat` options russkit uses.

    The defaults are those of `Intl.NumberFormat("ru-RU")`: 0 to 3 fraction digits (rounded
    half away from zero) and thousands grouped with a non-breaking space.
    """

    minimum_fraction_digits: int
    maximum_fraction_digits: int
    use_grouping: bool


def _form_index(n: int | float | Decimal) -> Literal[0, 1, 2]:
    """Pick the form index for `n`: 0 = one, 1 = few, 2 = many.

    The absolute value is used. Fractions take "few"; integers ending in 11–14 take "many";
    NaN and ±infinity take "many". A `Decimal` with fraction digits (`Decimal("1.0")`) counts as
    a fraction, as it is printed with them.
    """
    if isinstance(n, float):
        if not math.isfinite(n):
            return 2
        if not n.is_integer():
            return 1
        n = int(n)
    elif isinstance(n, Decimal):
        if not n.is_finite():
            return 2
        exponent = n.as_tuple().exponent
        assert isinstance(exponent, int)
        if exponent < 0:
            return 1
        n = int(n)
    tail = abs(n) % 100
    last = tail % 10
    if 10 < tail < 15:
        return 2
    if last == 1:
        return 0
    return 1 if 1 < last < 5 else 2


def plural(n: int | float | Decimal, forms: Forms) -> str:
    """Return the form of the word that agrees with `n`.

    >>> plural(5, ("файл", "файла", "файлов"))
    'файлов'
    """
    return forms[_form_index(n)]


def _plain(n: int | float | Decimal) -> str:
    """Print `n` as is, like JavaScript's `String(n)`, with a decimal comma."""
    if isinstance(n, float):
        text = js_string(n)
    elif isinstance(n, Decimal):
        text = format(n.copy_abs() if n.is_zero() else n, "f")
    else:
        text = str(n)
    return text.replace(".", ",")


def _format(n: int | float | Decimal, options: NumberFormat) -> str:
    """Format `n` as `Intl.NumberFormat("ru-RU", options)` does."""
    unknown = set(options) - set(NumberFormat.__annotations__)
    if unknown:
        raise TypeError(f"Unknown format options: {', '.join(sorted(unknown))}")
    low = options.get("minimum_fraction_digits")
    high = options.get("maximum_fraction_digits")
    for digits in (low, high):
        if digits is not None and not 0 <= digits <= 100:
            raise ValueError(f"Fraction digits out of range: {digits}")
    if low is None:
        low = 0 if high is None else min(0, high)
    if high is None:
        high = max(low, 3)
    if low > high:
        raise ValueError(f"minimum_fraction_digits {low} > maximum_fraction_digits {high}")
    if isinstance(n, float):
        if math.isnan(n):
            return f"не{_NBSP}число"
        # Intl rounds the shortest decimal text of a double, not its exact binary value.
        value = Decimal(repr(n)) if math.isfinite(n) else Decimal(n)
    else:
        value = Decimal(n)
    if value.is_nan():
        return f"не{_NBSP}число"
    sign = "-" if value.is_signed() else ""
    if value.is_infinite():
        return sign + "∞"
    with localcontext() as ctx:
        ctx.prec = max(value.adjusted() + 1, 1) + high + 1
        rounded = abs(value).quantize(Decimal(1).scaleb(-high), rounding=ROUND_HALF_UP)
    integer, _, fraction = format(rounded, "f").partition(".")
    fraction = fraction.rstrip("0").ljust(low, "0")
    if options.get("use_grouping", True):
        integer = f"{int(integer):,}".replace(",", _NBSP)
    return sign + integer + ("," + fraction if fraction else "")


def pluralize(
    n: int | float | Decimal,
    forms: Forms,
    *,
    format: bool | NumberFormat = False,
    hide_number: bool = False,
) -> str:
    """Return `n` followed by the agreeing form of the word.

    Without `format`, the number is printed as is, with a decimal comma. `format=True` groups
    thousands with a non-breaking space («1 234 файла») and rounds to at most 3 fraction digits;
    a `NumberFormat` dict sets the fraction digits and grouping. When formatting, the form agrees
    with the displayed number: `format={"minimum_fraction_digits": 1}` gives «1,0 файла».
    `hide_number` returns the word alone.

    >>> pluralize(1.5, ("файл", "файла", "файлов"))
    '1,5 файла'
    """
    if format is False:
        text = _plain(n)
        word = forms[_form_index(n)]
    else:
        text = _format(n, {} if format is True else format)
        # The form follows the displayed number: a decimal comma means a fraction ("few"),
        # otherwise the last two digits decide.
        word = forms[1 if "," in text else _form_index(int(re.sub(r"[^0-9]", "", text)[-2:] or 0))]
    return word if hide_number else f"{text} {word}"


class Pluralizer(Protocol):
    """A function returned by `create_plural`: `pluralize` with the forms bound."""

    def __call__(
        self,
        n: int | float | Decimal,
        *,
        format: bool | NumberFormat = False,
        hide_number: bool = False,
    ) -> str:
        """Return `n` followed by the agreeing form of the bound word."""
        ...


def create_plural(forms: Forms) -> Pluralizer:
    """Bind `forms` once for a frequently used word.

    >>> files = create_plural(("файл", "файла", "файлов"))
    >>> files(3)
    '3 файла'
    """

    def bound(
        n: int | float | Decimal,
        *,
        format: bool | NumberFormat = False,
        hide_number: bool = False,
    ) -> str:
        return pluralize(n, forms, format=format, hide_number=hide_number)

    return bound


@dataclass(frozen=True)
class Units:
    """Ready-made forms for units of time and frequent nouns."""

    second: Forms = ("секунда", "секунды", "секунд")
    minute: Forms = ("минута", "минуты", "минут")
    hour: Forms = ("час", "часа", "часов")
    day: Forms = ("день", "дня", "дней")
    week: Forms = ("неделя", "недели", "недель")
    month: Forms = ("месяц", "месяца", "месяцев")
    year: Forms = ("год", "года", "лет")
    ruble: Forms = ("рубль", "рубля", "рублей")
    kopeck: Forms = ("копейка", "копейки", "копеек")
    item: Forms = ("штука", "штуки", "штук")
    person: Forms = ("человек", "человека", "человек")


units = Units()
"""Ready-made forms: `pluralize(3, units.day)` → `'3 дня'`."""
