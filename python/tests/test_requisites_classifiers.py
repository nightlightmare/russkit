from __future__ import annotations

import importlib
from collections.abc import Callable
from typing import Any, get_args

import pytest
from hypothesis import given, settings
from hypothesis import strategies as st

from russkit.requisites import (
    FormatError,
    ValidationResult,
    messages,
    validate_okato,
    validate_okpo,
    validate_oktmo,
)

from .fixtures import Case, check, load, params

MODULE = importlib.import_module("russkit.requisites")
FIXTURE = load("requisites-classifiers")
WEIGHTS: dict[str, int] = {k: v for k, v in FIXTURE["weights"].items() if k != "description"}
REFERENCES: list[str] = FIXTURE["references"]["values"]
COLLISIONS: list[dict[str, str]] = FIXTURE["collisions"]["values"]


# Independent reference implementation used to build valid values (it does not use russkit).
def okpo_remainder(digits: str, start: int) -> int:
    """First-pass (`start = 1`) or second-pass (`start = 3`) OKPO remainder over `digits`."""
    total = sum(int(c) * ((start - 1 + i) % WEIGHTS["cycle"] + 1) for i, c in enumerate(digits))
    return total % WEIGHTS["modulus"]


def okpo_check_digit(digits: str) -> int:
    r = okpo_remainder(digits, WEIGHTS["first"])
    return (okpo_remainder(digits, WEIGHTS["second"]) if r == 10 else r) % 10


def make_okpo(base: str) -> str:
    return base + str(okpo_check_digit(base))


def mutations(v: str) -> list[str]:
    """Every value that differs from `v` in exactly one digit."""
    return [v[:i] + d + v[i + 1 :] for i in range(len(v)) for d in "0123456789" if d != v[i]]


def full_width(s: str) -> str:
    return s.translate(str.maketrans("0123456789", "０１２３４５６７８９"))


def digits(min_size: int, max_size: int | None = None) -> st.SearchStrategy[str]:
    return st.text(alphabet="0123456789", min_size=min_size, max_size=max_size or min_size)


def ok(v: str) -> ValidationResult[str]:
    return ValidationResult(True, normalized=v)


def err(code: str) -> ValidationResult[str]:
    return ValidationResult(False, error=code)


@params(FIXTURE["cases"])
def test_shared_fixture(case: Case) -> None:
    check(MODULE, case)


def test_rosstat_reference_remainder() -> None:
    assert okpo_remainder("4729661", 1) == 1


@pytest.mark.parametrize("value", REFERENCES)
def test_every_mutation_of_a_reference_breaks_the_checksum_except_collisions(value: str) -> None:
    assert validate_okpo(value) == ok(value)
    known = {c["typo"] for c in COLLISIONS}
    for m in mutations(value):
        assert (m, validate_okpo(m)) == (m, ok(m) if m in known else err("checksum"))


@pytest.mark.parametrize("c", COLLISIONS, ids=lambda c: c["note"])
def test_known_collisions(c: dict[str, str]) -> None:
    assert validate_okpo(c["original"]).valid
    assert validate_okpo(c["typo"]).valid
    assert 10 in {okpo_remainder(x[:-1], 1) for x in (c["original"], c["typo"])}


@given(st.one_of(digits(7), digits(9)))
def test_generated_okpo_is_valid(base: str) -> None:
    v = make_okpo(base)
    assert validate_okpo(v) == ok(v)


@settings(max_examples=300)
@given(st.one_of(digits(7), digits(9)))
def test_a_mutation_stays_valid_only_through_a_remainder_10_collision(base: str) -> None:
    v = make_okpo(base)
    for m in mutations(v):
        valid = validate_okpo(m).valid
        assert valid is (okpo_check_digit(m[:-1]) == int(m[-1]))
        collision = m[-1] == v[-1] and 10 in {okpo_remainder(x[:-1], 1) for x in (v, m)}
        assert (m, valid and not collision) == (m, False)


@given(st.one_of(digits(7), digits(9)), st.integers(min_value=1, max_value=9))
def test_a_changed_check_digit_is_rejected(base: str, k: int) -> None:
    v = make_okpo(base)
    assert validate_okpo(base + str((int(v[-1]) + k) % 10)) == err("checksum")


@given(digits(14))
def test_any_14_digits_are_accepted(v: str) -> None:
    assert validate_okpo(v) == ok(v)


@given(digits(1, 20).filter(lambda v: len(v) not in (8, 10, 14)))
def test_other_okpo_lengths_are_rejected(v: str) -> None:
    assert validate_okpo(v) == err("wrong_length")


@given(digits(1, 16))
def test_okato_and_oktmo_accept_exactly_their_lengths(v: str) -> None:
    assert validate_okato(v) == (ok(v) if len(v) in (2, 5, 8, 11) else err("wrong_length"))
    assert validate_oktmo(v) == (ok(v) if len(v) in (8, 11) else err("wrong_length"))


Validator = Callable[[str], ValidationResult[Any]]

VALUES: list[tuple[Validator, str]] = [
    (validate_okpo, "47296611"),
    (validate_okpo, "1234567890"),
    (validate_okpo, "12345678901234"),
    (validate_okato, "45286560000"),
    (validate_oktmo, "45382000001"),
]


@pytest.mark.parametrize(("fn", "v"), VALUES)
def test_normalization(fn: Validator, v: str) -> None:
    assert fn(f"{v[:2]} {v[2:5]}-{v[5:]}") == ok(v)
    assert fn(f"{v[:2]} {v[2:5]}–{v[5:]}\t") == ok(v)
    assert fn(f"−{full_width(v)}　") == ok(v)


@pytest.mark.parametrize(("fn", "v"), VALUES)
def test_error_precedence(fn: Validator, v: str) -> None:
    assert fn("") == err("empty")
    assert fn("  - ") == err("empty")
    assert fn(f"{v}x") == err("not_digits")
    assert fn(f"{v[1:]}.") == err("not_digits")
    assert fn(f"{v}0") == err("wrong_length")


@given(st.text())
def test_validators_never_raise_and_return_known_codes(a: str) -> None:
    for r in (validate_okpo(a), validate_okato(a), validate_oktmo(a)):
        if r.valid:
            assert r.normalized is not None
            assert r.normalized.isascii()
            assert r.normalized.isdigit()
        else:
            assert r.error in messages


def test_format_error_type() -> None:
    assert get_args(FormatError) == ("empty", "not_digits", "wrong_length")


def test_readme_examples() -> None:
    assert validate_okpo("47296611") == ok("47296611")
    assert validate_okpo("4729 6612") == err("checksum")
    assert validate_okpo("12345678901234") == ok("12345678901234")
    assert validate_okato("45 286 560 000") == ok("45286560000")
    assert validate_oktmo("453820").error == "wrong_length"
