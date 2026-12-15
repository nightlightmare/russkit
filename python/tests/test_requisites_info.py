from __future__ import annotations

import dataclasses
import importlib
import re

import pytest
from hypothesis import assume, given
from hypothesis import strategies as st

from russkit.requisites import (
    InnInfo,
    InnKind,
    KppInfo,
    OgrnInfo,
    inn_info,
    kpp_info,
    ogrn_info,
    validate_inn,
    validate_kpp,
    validate_ogrn,
    validate_ogrnip,
)

from .fixtures import Case, check, load, params

MODULE = importlib.import_module("russkit.requisites")
FIXTURE = load("requisites-info")
INN_WEIGHTS: list[int] = load("requisites")["weights"]["inn"]


def digits(n: int) -> st.SearchStrategy[str]:
    return st.text(alphabet="0123456789", min_size=n, max_size=n)


reason_code = st.text(alphabet="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ", min_size=2, max_size=2)


def inn_key(d: str, n: int) -> str:
    w = INN_WEIGHTS[11 - n :]
    return str(sum(int(x) * y for x, y in zip(d, w, strict=False)) % 11 % 10)


def make_inn10(base9: str) -> str:
    return base9 + inn_key(base9, 9)


def make_inn12(base10: str) -> str:
    d11 = base10 + inn_key(base10, 10)
    return d11 + inn_key(d11, 11)


def make_ogrn(base: str) -> str:
    """A valid OGRN (12 leading digits, mod 11) or OGRNIP (14, mod 13)."""
    return base + str(int(base) % (11 if len(base) == 12 else 13) % 10)


@params(FIXTURE["cases"])
def test_fixture_case(case: Case) -> None:
    check(MODULE, case)


def test_fixture_covers_the_reference_values() -> None:
    args = [c["args"][0] for c in FIXTURE["cases"]]
    for v in ("7707083893", "1027700132195", "304500116000157", "9909123454"):
        assert v in args
    for r in ("01", "43", "51", "AB", "00"):
        assert f"7736{r}001" in args


@given(st.one_of(st.text(), digits(10), digits(12)))
def test_inn_info_is_none_exactly_when_validate_inn_rejects(v: str) -> None:
    assert (inn_info(v) is None) == (not validate_inn(v).valid)


@given(st.one_of(digits(9).map(make_inn10), digits(10).map(make_inn12)))
def test_inn_info_of_any_valid_inn(inn: str) -> None:
    assert inn_info(inn) == InnInfo(
        kind="legal" if len(inn) == 10 else "individual",
        region=inn[:2],
        tax_office=inn[:4],
        foreign=len(inn) == 10 and inn.startswith("9909"),
    )


@given(digits(5), digits(6))
def test_inn_info_foreign_only_for_10_digits_starting_9909(a: str, b: str) -> None:
    legal = inn_info(make_inn10("9909" + a))
    individual = inn_info(make_inn12("9909" + b))
    assert legal is not None
    assert legal.foreign
    assert individual is not None
    assert not individual.foreign


@given(st.one_of(st.text(), digits(13), digits(15)))
def test_ogrn_info_is_none_when_both_validators_reject(v: str) -> None:
    rejected = not validate_ogrn(v).valid and not validate_ogrnip(v).valid
    assert not (rejected and ogrn_info(v) is not None)


@given(st.one_of(digits(12), digits(14)))
def test_ogrn_info_by_first_digit_and_length(base: str) -> None:
    v = make_ogrn(base)
    kind: InnKind | None
    if len(v) == 13:
        kind = "legal" if v[0] in "15" else None
    else:
        kind = "individual" if v[0] == "3" else None
    want = kind and OgrnInfo(kind=kind, region=v[3:5], year=2000 + int(v[1:3]))
    assert ogrn_info(v) == want


@given(st.one_of(st.text(), st.tuples(digits(4), reason_code, digits(3)).map("".join)))
def test_kpp_info_is_none_exactly_when_validate_kpp_rejects(v: str) -> None:
    assert (kpp_info(v) is None) == (not validate_kpp(v).valid)


@given(digits(4), reason_code, digits(3))
def test_kpp_info_fields(office: str, reason: str, number: str) -> None:
    assume(reason != "00")
    numeric = re.fullmatch(r"[0-9]{2}", reason) is not None
    assert kpp_info(office + reason + number) == KppInfo(
        region=office[:2],
        tax_office=office,
        reason=reason,
        foreign=numeric and int(reason) >= 51,
    )


def test_results_are_frozen() -> None:
    info = inn_info("7707083893")
    assert info is not None
    with pytest.raises(dataclasses.FrozenInstanceError):
        info.region = "50"  # type: ignore[misc]


def test_reference_values() -> None:
    assert inn_info("7707083893") == InnInfo("legal", "77", "7707", False)
    assert ogrn_info("1027700132195") == OgrnInfo("legal", "77", 2002)
    assert ogrn_info("304500116000157") == OgrnInfo("individual", "50", 2004)
    assert kpp_info("7736ab001") == KppInfo("77", "7736", "AB", False)
    assert kpp_info("773600001") is None
