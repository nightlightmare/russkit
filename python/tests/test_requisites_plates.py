from __future__ import annotations

import importlib

from hypothesis import given
from hypothesis import strategies as st

from russkit.requisites import PlateResult, messages, validate_plate

from .fixtures import Case, check, load, params

MODULE = importlib.import_module("russkit.requisites")
FIXTURE = load("requisites-plates")
CYRILLIC: str = FIXTURE["letters"]["cyrillic"]
LATIN: str = FIXTURE["letters"]["latin"]

digit = st.sampled_from("0123456789")


def digits(n: int) -> st.SearchStrategy[str]:
    return st.text(digit, min_size=n, max_size=n)


plate_number = digits(3).filter(lambda d: d != "000")
region_code = st.one_of(digits(2), st.tuples(st.sampled_from("123456789"), digits(2)).map("".join))
letter = st.integers(0, len(CYRILLIC) - 1)
spelling = st.tuples(st.booleans(), st.booleans())  # (latin, lower)


def typed(i: int, s: tuple[bool, bool]) -> str:
    c = (LATIN if s[0] else CYRILLIC)[i]
    return c.lower() if s[1] else c


@params(FIXTURE["cases"])
def test_fixture_case(case: Case) -> None:
    check(MODULE, case)


def test_alphabet() -> None:
    assert CYRILLIC == "АВЕКМНОРСТУХ"
    assert LATIN == "ABEKMHOPCTYX"


@given(
    st.tuples(letter, letter, letter),
    st.tuples(spelling, spelling, spelling),
    plate_number,
    region_code,
)
def test_accepts_any_type_1_plate_in_any_spelling(
    letters: tuple[int, int, int],
    spellings: tuple[tuple[bool, bool], ...],
    number: str,
    region: str,
) -> None:
    a, b, c = letters
    sa, sb, sc = spellings
    value = f"{typed(a, sa)}{number}{typed(b, sb)}{typed(c, sc)}{region}"
    assert validate_plate(value) == PlateResult(
        True, normalized=f"{CYRILLIC[a]}{number}{CYRILLIC[b]}{CYRILLIC[c]}{region}", region=region
    )


@given(
    st.tuples(letter, letter, letter),
    plate_number,
    region_code,
    st.lists(st.sampled_from([" ", "|", " ", " | "]), min_size=10, max_size=10),
)
def test_ignores_spaces_and_bars(
    letters: tuple[int, int, int], number: str, region: str, seps: list[str]
) -> None:
    a, b, c = letters
    value = f"{CYRILLIC[a]}{number}{CYRILLIC[b]}{CYRILLIC[c]}{region}"
    spaced = "".join(seps[i] + ch for i, ch in enumerate(value))
    assert validate_plate(spaced).normalized == value


@given(
    st.tuples(letter, letter, letter),
    plate_number,
    region_code,
    st.sampled_from("БГДЁЖЗИЙЛПФЦЧШЩЪЫЬЭЮЯDFGIJLNQRSUVWZ"),
    st.integers(0, 2),
)
def test_rejects_letters_outside_the_alphabet(
    letters: tuple[int, int, int], number: str, region: str, other: str, at: int
) -> None:
    ls = [CYRILLIC[i] for i in letters]
    ls[at] = other
    value = f"{ls[0]}{number}{ls[1]}{ls[2]}{region}"
    assert validate_plate(value) == PlateResult(False, error="wrong_format")
    assert validate_plate(value.lower()) == PlateResult(False, error="wrong_format")


@given(
    st.tuples(letter, letter, letter),
    plate_number,
    st.one_of(digits(1), digits(4), digits(2).map(lambda d: "0" + d)),
)
def test_rejects_bad_regions(letters: tuple[int, int, int], number: str, region: str) -> None:
    a, b, c = letters
    value = f"{CYRILLIC[a]}{number}{CYRILLIC[b]}{CYRILLIC[c]}{region}"
    assert validate_plate(value).error == "wrong_format"


def test_rejects_unicode_digits() -> None:
    # Python's `\d` would match Arabic-Indic digits; the plate pattern must not.
    assert validate_plate("А١٢٣ВС77").error == "wrong_format"


def test_messages() -> None:
    assert messages["wrong_format"] == "Неверный формат"
