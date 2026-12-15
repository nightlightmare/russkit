from __future__ import annotations

import importlib

from hypothesis import assume, given
from hypothesis import strategies as st

from russkit.requisites import ValidationResult, messages, validate_vin

from .fixtures import Case, check, load, params

MODULE = importlib.import_module("russkit.requisites")
FIXTURE = load("requisites-vin")
TABLE: str = FIXTURE["check"]["transliteration"]
WEIGHTS: list[int] = FIXTURE["check"]["weights"]
ALPHABET: str = FIXTURE["check"]["alphabet"]
GROUPS: list[str] = FIXTURE["collisions"]["groups"]
CYRILLIC = "АВЕКМНОРСТУХ"
LATIN = "ABEKMHOPCTYX"


# Independent reference implementation of the check digit, built from the fixture tables.
def value(c: str) -> int:
    return TABLE.index(c) % 10


def check_digit(vin: str) -> str:
    return "0123456789X"[sum(value(c) * w for c, w in zip(vin, WEIGHTS, strict=True)) % 11]


char = st.sampled_from(ALPHABET)


def chars(n: int) -> st.SearchStrategy[str]:
    return st.text(char, min_size=n, max_size=n)


any_vin = chars(17)


def _north_american(parts: tuple[str, str, str]) -> str:
    a, b, c = parts
    return f"{a}{b}{check_digit(f'{a}{b}0{c}')}{c}"


north_american = st.tuples(st.sampled_from("12345"), chars(7), chars(8)).map(_north_american)


@params(FIXTURE["cases"])
def test_fixture_case(case: Case) -> None:
    check(MODULE, case)


def test_tables() -> None:
    assert "".join(str(value(c)) for c in ALPHABET) == "012345678912345678123457923456789"
    assert WEIGHTS == [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2]
    grouped = "".join(GROUPS)
    assert len(grouped) == len(ALPHABET)
    assert set(grouped) == set(ALPHABET)
    for g in GROUPS:
        assert len({value(c) for c in g}) == 1


def test_documented_collisions() -> None:
    for a, b in FIXTURE["collisions"]["cases"]:
        assert validate_vin(a, check_digit=True).valid
        assert validate_vin(b, check_digit=True).valid


@given(north_american)
def test_accepts_generated_north_american_vins(vin: str) -> None:
    assert validate_vin(vin, check_digit=True) == ValidationResult(True, normalized=vin)


@given(any_vin, st.booleans())
def test_accepts_any_17_characters_without_check_digit(vin: str, lower: bool) -> None:
    value_ = vin.lower() if lower else vin
    assert validate_vin(value_) == ValidationResult(True, normalized=vin)
    assert validate_vin(value_, check_digit=False) == ValidationResult(True, normalized=vin)


@given(any_vin)
def test_checks_the_digit_only_when_asked(vin: str) -> None:
    expected = (
        ValidationResult(True, normalized=vin)
        if vin[8] == check_digit(vin)
        else ValidationResult(False, error="checksum")
    )
    assert validate_vin(vin, check_digit=True) == expected


@given(north_american, st.integers(0, 16), char)
def test_single_character_changes(vin: str, at: int, c: str) -> None:
    assume(c != vin[at])
    changed = vin[:at] + c + vin[at + 1 :]
    collision = at != 8 and value(c) == value(vin[at])
    group = next(g for g in GROUPS if c in g)
    assert collision == (at != 8 and vin[at] in group)
    expected = (
        ValidationResult(True, normalized=changed)
        if collision
        else ValidationResult(False, error="checksum")
    )
    assert validate_vin(changed, check_digit=True) == expected


@given(any_vin, st.lists(st.booleans(), min_size=17, max_size=17))
def test_maps_cyrillic_look_alikes(vin: str, swap: list[bool]) -> None:
    out = []
    for i, ch in enumerate(vin):
        k = LATIN.find(ch)
        c = CYRILLIC[k] if k >= 0 and swap[i] else ch
        out.append(c.lower() if i % 2 else c)
    assert validate_vin("".join(out)) == ValidationResult(True, normalized=vin)


@given(
    any_vin, st.lists(st.sampled_from(["", " ", "-", " ", " - ", "\t"]), min_size=18, max_size=18)
)
def test_ignores_whitespace_and_dashes(vin: str, seps: list[str]) -> None:
    spaced = "".join(seps[i] + ch for i, ch in enumerate(vin)) + seps[17]
    assert validate_vin(spaced) == ValidationResult(True, normalized=vin)


@given(any_vin, st.integers(0, 16), st.sampled_from("IOQioqОо_.*ДЖЯ١"), st.booleans())
def test_rejects_bad_characters(vin: str, at: int, c: str, cd: bool) -> None:
    bad = vin[:at] + c + vin[at + 1 :]
    assert validate_vin(bad, check_digit=cd) == ValidationResult(False, error="wrong_format")


@given(st.text(char, min_size=1, max_size=30).filter(lambda s: len(s) != 17), st.booleans())
def test_rejects_other_lengths(vin: str, cd: bool) -> None:
    assert validate_vin(vin, check_digit=cd) == ValidationResult(False, error="wrong_format")


def test_messages() -> None:
    assert messages["wrong_format"] == "Неверный формат"
    assert messages["checksum"] == "Неверное контрольное число"
