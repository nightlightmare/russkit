from __future__ import annotations

import importlib
import re
from typing import Any

import pytest
from hypothesis import given
from hypothesis import strategies as st

from russkit.phone import (
    AsYouType,
    format_as_you_type,
    format_phone,
    is_valid_phone,
    parse_phone,
)

from .fixtures import Case, check, load, params

MODULE = importlib.import_module("russkit.phone")
FIXTURE = load("phone")
SAME = FIXTURE["sameNumber"]
AS_YOU_TYPE = FIXTURE["asYouType"]
PARTIAL_MASK = re.compile(FIXTURE["partialMask"]["pattern"])

# A 10-digit national number with a code from the +7 plan (3, 4, 8, 9 RU; 6, 7 KZ).
national_numbers = st.builds(
    lambda a, b: a + b,
    st.sampled_from("346789"),
    st.text(alphabet="0123456789", min_size=9, max_size=9),
)


def prefixes(s: str) -> list[str]:
    return [s[: i + 1] for i in range(len(s))]


def deletions(s: str) -> list[str]:
    return [s[:i] + s[i + 1 :] for i in range(len(s))]


@params(FIXTURE["cases"])
def test_shared_fixture(case: Case) -> None:
    check(MODULE, case)


def test_same_number_inputs() -> None:
    bad = [v for v in SAME["inputs"] if format_phone(v) != SAME["e164"]]
    assert bad == []


def test_100_plus_formats_of_the_same_number() -> None:
    inputs = {p + b for p in SAME["prefixes"] for b in SAME["bodies"]}
    assert len(inputs) >= 100
    bad = [v for v in inputs if format_phone(v) != SAME["e164"]]
    assert bad == []


@pytest.mark.parametrize("kind", ["mobile", "landline", "unknown"])
def test_kazakhstan_codes(kind: str) -> None:
    for code in FIXTURE["kazakhstan"][kind]:
        for v in (f"+7 {code} 123 45 67", f"8 ({code}) 123-45-67"):
            p = parse_phone(v)
            assert p is not None
            assert (v, p.country, p.type) == (v, "KZ", kind)


def test_invalid_style() -> None:
    with pytest.raises(ValueError, match="style"):
        format_phone("79123456789", "dots")  # type: ignore[arg-type]


@pytest.mark.parametrize("typed", AS_YOU_TYPE["typed"], ids=lambda t: t["input"])
def test_mask_step_by_step(typed: dict[str, Any]) -> None:
    assert [format_as_you_type(s).value for s in prefixes(typed["input"])] == typed["values"]


@pytest.mark.parametrize("text", AS_YOU_TYPE["prefixesStayPartial"])
def test_every_prefix_gives_a_partial_mask(text: str) -> None:
    bad = [p for p in prefixes(text) if not PARTIAL_MASK.match(format_as_you_type(p).value)]
    assert bad == []


def test_backspace_removes_the_last_digit() -> None:
    steps: list[str] = []
    v = format_as_you_type(AS_YOU_TYPE["backspace"]["input"]).value
    while v:
        v = format_as_you_type(v[:-1]).value
        steps.append(v)
    assert steps == AS_YOU_TYPE["backspace"]["values"]


@given(national_numbers)
def test_round_trip_every_style(n: str) -> None:
    e164 = "+7" + n
    p = parse_phone(e164)
    assert p is not None
    assert p.e164 == e164
    for v in (p.national, p.international, format_phone(e164, "mask"), n, "8" + n):
        assert v is not None
        assert parse_phone(v) == p


@given(st.text())
def test_never_raises(s: str) -> None:
    p = parse_phone(s)
    assert p is None or re.fullmatch(r"\+7[346789][0-9]{9}", p.e164)


@given(national_numbers)
def test_as_you_type_agrees_with_format_phone(n: str) -> None:
    assert format_as_you_type("+7" + n) == AsYouType(
        value=format_phone(n, "mask") or "", digits=n, complete=True
    )
    p = parse_phone(n)
    assert p is not None
    assert format_as_you_type("8" + n).value == p.national


@given(st.text(alphabet="+78901234 ()-a"))
def test_any_input_gives_a_stable_partial_mask(s: str) -> None:
    r = format_as_you_type(s)
    assert PARTIAL_MASK.match(r.value)
    assert format_as_you_type(r.value) == r
    assert len(r.digits) <= 10
    assert r.complete == (len(r.digits) == 10 and parse_phone(r.value) is not None)


@given(national_numbers, st.sampled_from(["+7", "8", ""]))
def test_deleting_any_character_keeps_a_partial_mask(n: str, prefix: str) -> None:
    edited = [d for s in prefixes(prefix + n) for d in deletions(format_as_you_type(s).value)]
    assert [d for d in edited if not PARTIAL_MASK.match(format_as_you_type(d).value)] == []


def test_is_valid_phone_options_are_keyword_only() -> None:
    assert is_valid_phone("+7 701 123 45 67", country="KZ", type="mobile")
    with pytest.raises(TypeError):
        is_valid_phone("+7 701 123 45 67", "KZ")  # type: ignore[call-arg]
