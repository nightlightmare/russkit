"""Russian and Kazakh (+7) phone numbers: parsing, validation, formatting, input masks, regions."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Literal

from ._phone_regions_data import ABC_REGIONS

__all__ = [
    "AsYouType",
    "ParsedPhone",
    "PhoneCountry",
    "PhoneStyle",
    "PhoneType",
    "format_as_you_type",
    "format_phone",
    "is_valid_phone",
    "parse_phone",
    "phone_region",
]

PhoneCountry = Literal["RU", "KZ"]
"""Country of a +7 number."""
PhoneType = Literal["mobile", "landline", "unknown"]
"""Line type of a +7 number."""
PhoneStyle = Literal["e164", "national", "international", "mask"]
"""Output style of `format_phone`."""


@dataclass(frozen=True)
class ParsedPhone:
    """A parsed +7 number."""

    e164: str
    """`+79123456789`"""
    national: str
    """`8 (912) 345-67-89`"""
    international: str
    """`+7 912 345-67-89`"""
    type: PhoneType
    country: PhoneCountry
    """`KZ` for +7 6xx and 7xx."""


@dataclass(frozen=True)
class AsYouType:
    """Result of `format_as_you_type`."""

    value: str
    """The formatted input field value: `+7 (912) 345`."""
    digits: str
    """The national number typed so far, at most 10 digits."""
    complete: bool
    """Whether `digits` is a complete number in the +7 plan."""


_FULL_WIDTH = str.maketrans("０１２３４５６７８９", "0123456789")
_NON_DIGITS = re.compile(r"[^0-9]")
_PLUS = re.compile("[^0-9０-９]*[+＋]")
_NATIONAL = re.compile(r"(?:78|[78])?([0-9]{10})")
_NATIONAL_AFTER_PLUS = re.compile(r"78?([0-9]{10})")

# ABC code → FNS subject code, from the numbering-plan registry (scripts/phone-data.mjs).
_ABC_REGIONS = {
    ABC_REGIONS[i : i + 3]: ABC_REGIONS[i + 3 : i + 5] for i in range(0, len(ABC_REGIONS), 5)
}

# Group boundaries of the national number: (XXX) XXX-XX-XX.
_ENDS = (3, 6, 8, 10)
# Separators of the `national` and `mask` styles, and of the `international` style.
_MASK = (" (", ") ", "-", "-")
_INTERNATIONAL = (" ", " ", "-", "-")


def _digits_of(text: str) -> str:
    """Map full-width digits to ASCII and return the digits of `text` in order."""
    return _NON_DIGITS.sub("", text.translate(_FULL_WIDTH))


def _has_plus(text: str) -> bool:
    """Whether `text` has a `+` (ASCII or full-width) before its first digit."""
    return _PLUS.match(text) is not None


def _national_number(text: str) -> str | None:
    """Extract the 10-digit national number from free-form input (ADR 0010)."""
    pattern = _NATIONAL_AFTER_PLUS if _has_plus(text) else _NATIONAL
    match = pattern.fullmatch(_digits_of(text))
    return match[1] if match else None


def _classify(n: str) -> tuple[PhoneCountry, PhoneType] | None:
    """Country and type by the first digits of the national number (ADR 0011)."""
    first = n[:1]
    if first == "9":
        return "RU", "mobile"
    if first and first in "348":
        return "RU", "landline"
    if first and first in "67":
        if re.match("7(?:0|47|7)", n):
            return "KZ", "mobile"
        return "KZ", "landline" if re.match("7[12]", n) else "unknown"
    return None


def _groups(prefix: str, n: str, separators: tuple[str, ...]) -> str:
    """Write `prefix` and the groups of the (possibly partial) national number `n`.

    Each group follows its separator; nothing is written after the last digit.
    """
    s = prefix
    start = 0
    for separator, end in zip(separators, _ENDS, strict=True):
        if start >= len(n):
            break
        s += separator + n[start:end]
        start = end
    return s


def parse_phone(text: str) -> ParsedPhone | None:
    """Parse a Russian or Kazakh (+7) number written in any common way.

    Accepts `8 912 345 67 89`, `+7(912)3456789`, `79123456789`, `9123456789`, `+7 8 912…`.
    Characters other than digits are dropped. Returns `None` for incomplete, overlong, foreign
    or out-of-plan numbers.

    >>> parse_phone("8 (912) 345-67-89").e164
    '+79123456789'
    """
    n = _national_number(text)
    c = _classify(n) if n else None
    if n is None or c is None:
        return None
    return ParsedPhone(
        e164="+7" + n,
        national=_groups("8", n, _MASK),
        international=_groups("+7", n, _INTERNATIONAL),
        type=c[1],
        country=c[0],
    )


def format_phone(text: str, style: PhoneStyle = "e164") -> str | None:
    """Format a number in the given style; `None` when `parse_phone` returns `None`.

    Styles: `e164` (default) `+79123456789`, `national` `8 (912) 345-67-89`, `international`
    `+7 912 345-67-89`, `mask` `+7 (912) 345-67-89`.
    """
    if style not in ("e164", "national", "international", "mask"):
        raise ValueError(f"Invalid style: {style}")
    p = parse_phone(text)
    if p is None:
        return None
    if style == "mask":
        return _groups("+7", p.e164[2:], _MASK)
    return str(getattr(p, style))


def is_valid_phone(
    text: str,
    *,
    country: PhoneCountry | Literal["any"] = "any",
    type: Literal["mobile", "any"] = "any",
) -> bool:
    """Whether `text` is a valid +7 number, optionally of the given country and type.

    >>> is_valid_phone("+7 495 123-45-67", country="RU", type="mobile")
    False
    """
    p = parse_phone(text)
    return (
        p is not None
        and (country == "any" or p.country == country)
        and (type == "any" or p.type == type)
    )


def format_as_you_type(partial: str) -> AsYouType:
    """Format a phone input field value while the user types.

    A leading `8` stays as the trunk prefix (`8 (912) 3`); anything else becomes `+7 (912) 3`.
    Separators are only written before a digit, so deleting a character always leaves a partial
    mask. A `+` followed by another country code is returned as `+` and its digits, unformatted.

    >>> format_as_you_type("+7912345")
    AsYouType(value='+7 (912) 345', digits='912345', complete=False)
    """
    plus = _has_plus(partial)
    d = _digits_of(partial)
    if plus and d and d[0] != "7":
        return AsYouType(value="+" + d, digits="", complete=False)
    prefix = ("8" if d[0] == "8" and not plus else "+7") if d else "+" if plus else ""
    if plus or d[:1] in ("7", "8"):
        d = d[1:]
    if len(d) > 10 and d[0] == "8":
        d = d[1:]
    d = d[:10]
    return AsYouType(
        value=_groups(prefix, d, _MASK),
        digits=d,
        complete=len(d) == 10 and _classify(d) is not None,
    )


def phone_region(text: str) -> str | None:
    """Return the FNS subject code of a Russian landline number by its ABC code (ADR 0021).

    The code belongs to the subject that holds at least two thirds of its numbers in the
    numbering-plan registry, so a minority of numbers may be in a neighbouring subject
    (Moscow-oblast numbers in 495). `None` for mobile and non-geographic (8xx) numbers,
    Kazakhstan, codes shared by several subjects and input `parse_phone` rejects.

    >>> phone_region("+7 (495) 123-45-67")
    '77'
    >>> phone_region("+7 912 345-67-89") is None
    True
    """
    n = _national_number(text)
    return _ABC_REGIONS.get(n[:3]) if n else None
