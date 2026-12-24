"""Validation of Russian requisites: INN, KPP, OGRN, SNILS, BIK, accounts, OKPO, OMS, VIN.

Validators never raise: they return a `ValidationResult` with the normalized value or an error
code. `messages` maps every code to a default Russian text. `inn_info`, `ogrn_info` and
`kpp_info` read the region, tax office, kind and year written in a valid number.
"""

from __future__ import annotations

import re
from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass
from types import MappingProxyType
from typing import Any, Generic, Literal, TypeVar

from ._number import JS_WHITESPACE

__all__ = [
    "AccountError",
    "BikError",
    "CommonError",
    "DocumentError",
    "FormatError",
    "InnInfo",
    "InnKind",
    "InnResult",
    "KppError",
    "KppInfo",
    "OgrnInfo",
    "PlateError",
    "PlateResult",
    "PtsKind",
    "PtsResult",
    "RequisitesError",
    "ValidationResult",
    "VinError",
    "format_passport",
    "format_snils",
    "inn_info",
    "kpp_info",
    "messages",
    "ogrn_info",
    "validate_account",
    "validate_bik",
    "validate_card",
    "validate_corr_account",
    "validate_driver_license",
    "validate_inn",
    "validate_kio",
    "validate_kpp",
    "validate_ogrn",
    "validate_ogrnip",
    "validate_okato",
    "validate_okpo",
    "validate_oktmo",
    "validate_oms_policy",
    "validate_passport",
    "validate_plate",
    "validate_pts",
    "validate_snils",
    "validate_sts",
    "validate_vin",
]

CommonError = Literal["empty", "not_digits", "wrong_length", "checksum"]
"""Error codes shared by the digit-only validators."""
KppError = Literal["empty", "wrong_format"]
"""Error codes of `validate_kpp`."""
BikError = Literal["empty", "not_digits", "wrong_length", "wrong_prefix"]
"""Error codes of `validate_bik`."""
PlateError = Literal["empty", "wrong_format"]
"""Error codes of `validate_plate`."""
VinError = Literal["empty", "wrong_format", "checksum"]
"""Error codes of `validate_vin`."""
FormatError = Literal["empty", "not_digits", "wrong_length"]
"""Error codes of the format-only digit validators: `validate_okato`, `validate_oktmo`,
`validate_kio`, `validate_passport`."""
DocumentError = Literal["empty", "wrong_format"]
"""Error codes of `validate_driver_license`, `validate_sts` and `validate_pts`."""
AccountError = Literal["empty", "not_digits", "wrong_length", "checksum", "invalid_bik"]
"""Error codes of `validate_account` and `validate_corr_account`."""
RequisitesError = Literal[
    "empty",
    "not_digits",
    "wrong_length",
    "checksum",
    "wrong_format",
    "wrong_prefix",
    "invalid_bik",
]
"""Every error code any validator returns; the keys of `messages`."""
InnKind = Literal["legal", "individual"]
"""`legal` for a 10-digit INN, `individual` for a 12-digit one."""
PtsKind = Literal["paper", "electronic"]
"""`paper` for a PTS with a letter series, `electronic` for a 15-digit ЭПТС."""

_E = TypeVar("_E", bound=str)


@dataclass(frozen=True)
class ValidationResult(Generic[_E]):
    """Result of a validator: `valid` with the `normalized` value, or an `error` code."""

    valid: bool
    normalized: str | None = None
    """The value to store: no whitespace or dashes, ASCII digits; set when `valid`."""
    error: _E | None = None
    """The reason the value is invalid; set when not `valid`."""


@dataclass(frozen=True)
class InnResult(ValidationResult[CommonError]):
    """Result of `validate_inn`; a valid result also carries the `kind`."""

    kind: InnKind | None = None


@dataclass(frozen=True)
class InnInfo:
    """What an INN says about its holder (`inn_info`)."""

    kind: InnKind
    region: str
    """The FNS subject code, digits 1–2 (`"77"`)."""
    tax_office: str
    """The tax office code, digits 1–4."""
    foreign: bool
    """A 10-digit INN starting `9909`: a foreign organization."""


@dataclass(frozen=True)
class OgrnInfo:
    """What an OGRN or OGRNIP says about the registration (`ogrn_info`)."""

    kind: InnKind
    region: str
    """The FNS subject code, digits 4–5."""
    year: int
    """The year the record was made: 2000 + digits 2–3."""


@dataclass(frozen=True)
class KppInfo:
    """What a KPP says about the registration (`kpp_info`)."""

    region: str
    """The FNS subject code, digits 1–2."""
    tax_office: str
    """The tax office code, digits 1–4."""
    reason: str
    """The registration reason code as written, characters 5–6 (`"01"`, `"AB"`)."""
    foreign: bool
    """A numeric reason code 51–99: a foreign organization."""


@dataclass(frozen=True)
class PlateResult(ValidationResult[PlateError]):
    """Result of `validate_plate`; a valid result also carries the plate `region` code."""

    region: str | None = None


@dataclass(frozen=True)
class PtsResult(ValidationResult[DocumentError]):
    """Result of `validate_pts`; a valid result also carries the `kind`."""

    kind: PtsKind | None = None


# Whitespace (as JavaScript's `\s`) and the hyphen/dash family: -, U+2010–U+2015, U+2212, U+FF0D.
_SEPARATORS = re.compile(f"[{re.escape(JS_WHITESPACE)}\\-\u2010-\u2015\u2212\uff0d]")
_FULL_WIDTH = str.maketrans("０１２３４５６７８９", "0123456789")
_DIGITS = re.compile(r"[0-9]+")

# The 12-digit INN weights; shorter keys use a suffix of this list.
_INN_WEIGHTS = (3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8)
_SNILS_WEIGHTS = (9, 8, 7, 6, 5, 4, 3, 2, 1)
_ACCOUNT_WEIGHTS = (7, 1, 3)


def _normalize(v: str) -> str:
    """Remove whitespace (NBSP included) and dashes; map full-width digits to ASCII."""
    return _SEPARATORS.sub("", v).translate(_FULL_WIDTH)


def _weighted_sum(d: str, weights: Sequence[int]) -> int:
    return sum(int(c) * w for c, w in zip(d, weights, strict=False))


def _validate_digits(
    v: str, lengths: Sequence[int], check: Callable[[str], bool | str]
) -> ValidationResult[Any]:
    """Normalize, then check `empty` → `not_digits` → `wrong_length` → `check`.

    `check` returns `True` when valid, `False` for `checksum`, or another error code.
    """
    d = _normalize(v)
    if not d:
        return ValidationResult(False, error="empty")
    if not _DIGITS.fullmatch(d):
        return ValidationResult(False, error="not_digits")
    if len(d) not in lengths:
        return ValidationResult(False, error="wrong_length")
    r = check(d)
    if r is True:
        return ValidationResult(True, normalized=d)
    return ValidationResult(False, error=r or "checksum")


def _inn_key(d: str, n: int) -> int:
    """Control digit over the first `n` digits: weighted sum mod 11 mod 10."""
    return _weighted_sum(d, _INN_WEIGHTS[11 - n :]) % 11 % 10


def validate_inn(v: str) -> InnResult:
    """Validate an INN: 10 digits for a legal entity, 12 for an individual or sole proprietor.

    A valid result carries `kind`.

    >>> validate_inn("7707083893")
    InnResult(valid=True, normalized='7707083893', error=None, kind='legal')
    """
    r = _validate_digits(
        v,
        (10, 12),
        lambda d: (
            _inn_key(d, 9) == int(d[9])
            if len(d) == 10
            else _inn_key(d, 10) == int(d[10]) and _inn_key(d, 11) == int(d[11])
        ),
    )
    if r.normalized is not None:
        kind: InnKind = "legal" if len(r.normalized) == 10 else "individual"
        return InnResult(True, normalized=r.normalized, kind=kind)
    return InnResult(False, error=r.error)


_KPP = re.compile(r"[0-9]{4}(?!00)[0-9A-Z]{2}[0-9]{3}")


def validate_kpp(v: str) -> ValidationResult[KppError]:
    """Validate the KPP format: 4 digits, 2 digits or Latin capitals (reason code), 3 digits.

    The reason code `00` does not exist and is `wrong_format`. KPP has no control number.
    Lower-case letters are upper-cased in `normalized`.
    """
    d = _normalize(v).upper()
    if not d:
        return ValidationResult(False, error="empty")
    if _KPP.fullmatch(d):
        return ValidationResult(True, normalized=d)
    return ValidationResult(False, error="wrong_format")


def _remainder(d: str, m: int) -> int:
    return int(d) % m


def validate_ogrn(v: str) -> ValidationResult[CommonError]:
    """Validate an OGRN (13 digits): the first 12 as a number mod 11 mod 10 = the 13th."""
    return _validate_digits(v, (13,), lambda d: _remainder(d[:12], 11) % 10 == int(d[12]))


def validate_ogrnip(v: str) -> ValidationResult[CommonError]:
    """Validate an OGRNIP (15 digits): the first 14 as a number mod 13 mod 10 = the 15th."""
    return _validate_digits(v, (15,), lambda d: _remainder(d[:14], 13) % 10 == int(d[14]))


def validate_snils(v: str) -> ValidationResult[CommonError]:
    """Validate a SNILS (11 digits, e.g. `112-233-445 95`).

    The control number is the sum of the first 9 digits weighted 9…1, taken mod 101, with 100
    written as 00. Numbers up to 001-001-998 predate the control number and are not checked.
    """
    return _validate_digits(
        v,
        (11,),
        lambda d: (
            int(d[:9]) < 1001999 or _weighted_sum(d, _SNILS_WEIGHTS) % 101 % 100 == int(d[9:])
        ),
    )


def format_snils(v: str) -> str:
    """Format a SNILS for display: `'11223344595'` → `'112-233-445 95'`.

    Does not check the control number. Input that does not normalize to 11 digits is returned
    unchanged.
    """
    d = _normalize(v)
    if len(d) == 11 and _DIGITS.fullmatch(d):
        return f"{d[:3]}-{d[3:6]}-{d[6:9]} {d[9:]}"
    return v


def validate_bik(v: str) -> ValidationResult[BikError]:
    """Validate a BIK: 9 digits, the first of which is `0`, `1` or `2`.

    `0` is a direct participant of the payment system, `1` an indirect one, `2` another Bank of
    Russia client. BIK has no control number.
    """
    return _validate_digits(v, (9,), lambda d: d[0] in "012" or "wrong_prefix")


def _check_account(
    account: str, bik: str, prefix: Callable[[str], str], keyless: str | None = None
) -> ValidationResult[AccountError]:
    """Check a 20-digit account against a 3-digit prefix derived from the BIK.

    Weights 7, 1, 3 repeat over the 23-digit key; the sum of the products must be divisible
    by 10. Accounts starting with `keyless` have no control key and skip the sum.
    """

    def check(d: str) -> bool | str:
        b = validate_bik(bik)
        if b.normalized is None:
            return "invalid_bik"
        if d[0] == keyless:
            return True
        key = prefix(b.normalized) + d
        return sum(int(c) * _ACCOUNT_WEIGHTS[i % 3] for i, c in enumerate(key)) % 10 == 0

    return _validate_digits(account, (20,), check)


def validate_account(account: str, bik: str) -> ValidationResult[AccountError]:
    """Validate a settlement account: the key is the last 3 digits of the BIK + the account.

    The account's own format is checked first, then the BIK (`invalid_bik`), then the checksum.
    Treasury accounts (starting with `0`) have no control key: only their format and the BIK are
    checked.
    """
    return _check_account(account, bik, lambda b: b[6:], keyless="0")


def validate_corr_account(account: str, bik: str) -> ValidationResult[AccountError]:
    """Validate a correspondent account: the key is `0` + digits 5–6 of the BIK + the account."""
    return _check_account(account, bik, lambda b: "0" + b[4:6])


_PLATE_LETTERS = "АВЕКМНОРСТУХ"
"""The plate alphabet: the 12 Cyrillic letters with Latin look-alikes (GOST R 50577)."""
_LATIN_TWINS = str.maketrans("ABEKMHOPCTYX", _PLATE_LETTERS)


def _to_plate_letters(v: str) -> str:
    """Upper-case and map the Latin twins A B E K M H O P C T Y X to Cyrillic."""
    return v.upper().translate(_LATIN_TWINS)


_L = f"[{_PLATE_LETTERS}]"
# Letter, 3 digits other than 000, 2 letters; region: 2 digits, or 3 digits starting with 1–9.
_PLATE = re.compile(f"{_L}(?!000)[0-9]{{3}}{_L}{{2}}([0-9]{{2}}|[1-9][0-9]{{2}})")


def validate_plate(v: str) -> PlateResult:
    """Validate a type 1 licence plate of GOST R 50577 (private cars): `А123ВС77`, `А123ВС777`.

    Latin twins of the plate letters are mapped to Cyrillic, lower case is upper-cased, and
    spaces, dashes and the `|` separator are removed. A valid result carries the plate `region`
    code as written (`'77'`, `'777'`), not a subject code.

    >>> validate_plate("a123bc 777")
    PlateResult(valid=True, normalized='А123ВС777', error=None, region='777')
    """
    d = _to_plate_letters(_normalize(v).replace("|", ""))
    if not d:
        return PlateResult(False, error="empty")
    m = _PLATE.fullmatch(d)
    if m:
        return PlateResult(True, normalized=d, region=m[1])
    return PlateResult(False, error="wrong_format")


_PASSPORT = re.compile("[0-9]{10}")
# 2 digits, 2 digits or 2 plate letters, 6 digits.
_SERIES = re.compile(f"[0-9]{{2}}([0-9]{{2}}|{_L}{{2}})[0-9]{{6}}")
# Paper: 2 digits, 2 plate letters, 6 digits; electronic: 15 digits.
_PTS = re.compile(f"[0-9]{{2}}{_L}{{2}}[0-9]{{6}}|[0-9]{{15}}")


def validate_passport(v: str) -> ValidationResult[FormatError]:
    """Validate a Russian internal passport: 10 digits (4-digit series, 6-digit number).

    Format only: the series is not checked against regions or issue years, and there is no
    database lookup.

    >>> validate_passport("45 09 123456")
    ValidationResult(valid=True, normalized='4509123456', error=None)
    """
    return _validate_digits(v, (10,), lambda _: True)


def format_passport(v: str) -> str:
    """Format a passport series and number: `"4509123456"` → `"45 09 123456"`.

    Input that does not normalize to 10 digits is returned unchanged.

    >>> format_passport("4509123456")
    '45 09 123456'
    """
    d = _normalize(v)
    return f"{d[:2]} {d[2:4]} {d[4:]}" if _PASSPORT.fullmatch(d) else v


def _check_series(v: str, pattern: re.Pattern[str]) -> ValidationResult[DocumentError]:
    d = _to_plate_letters(_normalize(v))
    if not d:
        return ValidationResult(False, error="empty")
    if pattern.fullmatch(d):
        return ValidationResult(True, normalized=d)
    return ValidationResult(False, error="wrong_format")


def validate_driver_license(v: str) -> ValidationResult[DocumentError]:
    """Validate a driver's licence number: `99 99 123456`, `77 АВ 123456`.

    2 digits, then 2 digits or 2 letters of the plate alphabet, then 6 digits. Latin twins are
    mapped to Cyrillic, lower case is upper-cased, spaces and dashes are removed.

    >>> validate_driver_license("77 ab 123456")
    ValidationResult(valid=True, normalized='77АВ123456', error=None)
    """
    return _check_series(v, _SERIES)


def validate_sts(v: str) -> ValidationResult[DocumentError]:
    """Validate a vehicle registration certificate (СТС) number.

    Same layout and normalization as `validate_driver_license`.
    """
    return _check_series(v, _SERIES)


def validate_pts(v: str) -> PtsResult:
    """Validate a vehicle passport (ПТС) number, paper or electronic.

    Paper: 2 digits, 2 letters of the plate alphabet, 6 digits (`77 АВ 123456`); electronic
    (ЭПТС): 15 digits. A valid result carries the `kind`.

    >>> validate_pts("164301000123456")
    PtsResult(valid=True, normalized='164301000123456', error=None, kind='electronic')
    """
    r = _check_series(v, _PTS)
    if r.normalized is None:
        return PtsResult(False, error=r.error)
    kind: PtsKind = "electronic" if len(r.normalized) > 10 else "paper"
    return PtsResult(True, normalized=r.normalized, kind=kind)


_VIN = re.compile("[0-9A-HJ-NPR-Z]{17}")
_LOOK_ALIKES = str.maketrans(_PLATE_LETTERS, "ABEKMHOPCTYX")
# Value of a VIN character: its index here mod 10 (digits as is, A=1…H=8, J=1…R=9, S=2…Z=9).
_VIN_VALUES = "0123456789_ABCDEFGHI_JKLMNOPQR__STUVWXYZ"
_VIN_WEIGHTS = (8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2)


def _vin_check_digit(d: str) -> str:
    """49 CFR 565 check digit: weighted sum of the character values mod 11, 10 → `X`."""
    s = sum(_VIN_VALUES.index(c) % 10 * w for c, w in zip(d, _VIN_WEIGHTS, strict=True))
    return "0123456789X"[s % 11]


def validate_vin(v: str, *, check_digit: bool = False) -> ValidationResult[VinError]:
    """Validate a VIN (ISO 3779): 17 characters of `0-9A-Z` without `I`, `O`, `Q`.

    Lower case is upper-cased, whitespace and dashes are removed, and the Cyrillic look-alikes
    А В Е К М Н О Р С Т У Х are mapped to Latin. With `check_digit=True` position 9 must also be
    the 49 CFR 565 check digit, which only North American VINs are required to have.

    >>> validate_vin("1M8GDM9AXKP042788", check_digit=True)
    ValidationResult(valid=True, normalized='1M8GDM9AXKP042788', error=None)
    """
    d = _normalize(v).upper().translate(_LOOK_ALIKES)
    if not d:
        return ValidationResult(False, error="empty")
    if not _VIN.fullmatch(d):
        return ValidationResult(False, error="wrong_format")
    if check_digit and _vin_check_digit(d) != d[8]:
        return ValidationResult(False, error="checksum")
    return ValidationResult(True, normalized=d)


def _rosstat_key(d: str, s: int = 0) -> int:
    """Rosstat check digit (OKPO method) of the digits `d` before it.

    Weights 1, 2, 3… cycling through 1–10, sum mod 11; on remainder 10, weights 3, 4, 5…
    (cycling, `s = 2`) and mod 11 again; still 10 → 0.
    """
    r = sum(int(c) * ((s + i) % 10 + 1) for i, c in enumerate(d)) % 11
    if r < 10:
        return r
    return 0 if s else _rosstat_key(d, 2)


def validate_okpo(v: str) -> ValidationResult[CommonError]:
    """Validate an OKPO: 8 digits (legal entity) or 10 (sole proprietor) with a check digit.

    The check digit follows the Rosstat method. 14-digit codes (separate subdivisions) are
    checked by format only, as no check rule is documented.

    >>> validate_okpo("47296611")
    ValidationResult(valid=True, normalized='47296611', error=None)
    """
    return _validate_digits(
        v, (8, 10, 14), lambda d: len(d) > 13 or _rosstat_key(d[:-1]) == int(d[-1])
    )


def validate_okato(v: str) -> ValidationResult[FormatError]:
    """Validate an OKATO code: 2, 5, 8 or 11 digits.

    Format only: the classifier's control number is published separately and is not part of
    the code.
    """
    return _validate_digits(v, (2, 5, 8, 11), lambda _: True)


def validate_oktmo(v: str) -> ValidationResult[FormatError]:
    """Validate an OKTMO code: 8 or 11 digits.

    Format only: the classifier's control number is published separately and is not part of
    the code.
    """
    return _validate_digits(v, (8, 11), lambda _: True)


def _luhn(d: str) -> bool:
    """Luhn check (ISO/IEC 7812-1).

    Every second digit from the right is doubled and replaced by its digit sum; valid when the
    total is divisible by 10.
    """
    total = 0
    for i, c in enumerate(reversed(d)):
        x = int(c) * (2 if i % 2 else 1)
        total += x - 9 if x > 9 else x
    return total % 10 == 0


def validate_oms_policy(v: str) -> ValidationResult[CommonError]:
    """Validate an OMS policy number: the 16-digit unified policy number (ЕНП) with Luhn.

    The FFOMS check-digit rule is arithmetically the same as Luhn. Older policy formats
    (series and number, temporary certificates) are `wrong_length`.

    >>> validate_oms_policy("7700 0000 0000 0008")
    ValidationResult(valid=True, normalized='7700000000000008', error=None)
    """
    return _validate_digits(v, (16,), _luhn)


def validate_card(v: str) -> ValidationResult[CommonError]:
    """Validate a bank card number: 13–19 digits with Luhn; no payment-system detection.

    >>> validate_card("4111 1111 1111 1112").error
    'checksum'
    """
    return _validate_digits(v, range(13, 20), _luhn)


def validate_kio(v: str) -> ValidationResult[FormatError]:
    """Validate a KIO (code of a foreign organization): 5 digits, no check digit."""
    return _validate_digits(v, (5,), lambda _: True)


messages: Mapping[RequisitesError, str] = MappingProxyType(
    {
        "empty": "Значение не заполнено",
        "not_digits": "Допустимы только цифры",
        "wrong_length": "Неверное количество цифр",
        "checksum": "Неверное контрольное число",
        "wrong_format": "Неверный формат",
        "wrong_prefix": "Неверные первые цифры",
        "invalid_bik": "Неверный БИК",
    }
)
"""Default Russian texts for every error code (read-only). Copy and override to customise:
`{**messages, "checksum": "..."}`."""


_LEGAL_OGRN = re.compile(r"[15][0-9]{12}")
_INDIVIDUAL_OGRN = re.compile(r"3[0-9]{14}")
_FOREIGN_REASON = re.compile(r"5[1-9]|[6-9][0-9]")


def inn_info(v: str) -> InnInfo | None:
    """Read an INN: `kind`, `region`, `tax_office` and `foreign`.

    `None` when `validate_inn` rejects the input. `foreign` is set for a 10-digit INN starting
    `9909`.
    """
    r = validate_inn(v)
    if r.normalized is None or r.kind is None:
        return None
    d = r.normalized
    return InnInfo(r.kind, d[:2], d[:4], len(d) == 10 and d.startswith("9909"))


def ogrn_info(v: str) -> OgrnInfo | None:
    """Read an OGRN (13 digits) or OGRNIP (15 digits): `kind`, `region` and `year`.

    13 digits starting 1 or 5 are `legal`, 15 digits starting 3 are `individual`; `None` for
    other first digits (state registration record numbers) and when the matching validator
    rejects the input.
    """
    d = validate_ogrn(v).normalized or validate_ogrnip(v).normalized
    if d is None:
        return None
    if _LEGAL_OGRN.fullmatch(d):
        kind: InnKind = "legal"
    elif _INDIVIDUAL_OGRN.fullmatch(d):
        kind = "individual"
    else:
        return None
    return OgrnInfo(kind, d[3:5], 2000 + int(d[1:3]))


def kpp_info(v: str) -> KppInfo | None:
    """Read a KPP: `region`, `tax_office`, `reason` and `foreign`.

    `None` when `validate_kpp` rejects the input. `foreign` is set for numeric reason codes
    51–99; 01–50 and letter codes belong to Russian organizations.
    """
    d = validate_kpp(v).normalized
    if d is None:
        return None
    reason = d[4:6]
    return KppInfo(d[:2], d[:4], reason, _FOREIGN_REASON.fullmatch(reason) is not None)
