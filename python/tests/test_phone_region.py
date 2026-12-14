from __future__ import annotations

import importlib
import json
import re
from pathlib import Path

import pytest
from hypothesis import given
from hypothesis import strategies as st

from russkit.phone import parse_phone, phone_region
from russkit.regions import region_name

from .fixtures import Case, check, load, params

MODULE = importlib.import_module("russkit.phone")
FIXTURE = load("phone-region")
SAME = FIXTURE["sameNumber"]
DATA = json.loads(
    (Path(__file__).resolve().parents[2] / "scripts" / "data" / "phone-regions.json").read_text(
        "utf-8"
    )
)
CODES: dict[str, str] = DATA["codes"]

national_numbers = st.builds(
    lambda a, b: a + b,
    st.sampled_from("346789"),
    st.text(alphabet="0123456789", min_size=9, max_size=9),
)


@params(FIXTURE["cases"])
def test_fixture_case(case: Case) -> None:
    check(MODULE, case)


@pytest.mark.parametrize("text", SAME["inputs"])
def test_same_number(text: str) -> None:
    assert phone_region(text) == SAME["region"]


def test_maps_every_abc_code_of_the_generated_table_and_only_those() -> None:
    for abc in range(300, 900):
        assert phone_region(f"+7 {abc} 123-45-67") == CODES.get(str(abc)), abc


def test_subject_codes_have_a_name() -> None:
    for subject in CODES.values():
        assert region_name(subject) is not None


@given(national_numbers)
def test_depends_only_on_the_abc_code(n: str) -> None:
    r = phone_region("+7" + n)
    p = parse_phone("+7" + n)
    assert r == CODES.get(n[:3])
    assert r is None or (p is not None and p.country == "RU" and p.type == "landline")


@given(
    st.sampled_from(["9", "6", "7", "800"]), st.text(alphabet="0123456789", min_size=9, max_size=9)
)
def test_none_for_mobile_kazakh_and_toll_free(prefix: str, rest: str) -> None:
    assert phone_region("8" + (prefix + rest)[:10]) is None


@given(st.text())
def test_never_raises(text: str) -> None:
    r = phone_region(text)
    assert r is None or re.fullmatch(r"\d\d", r)
    p = parse_phone(text)
    assert r == phone_region(p.e164 if p else "")
