from __future__ import annotations

import dataclasses
import importlib
from collections.abc import Callable
from typing import Any

import pytest
from hypothesis import given, settings
from hypothesis import strategies as st

from russkit.requisites import (
    ValidationResult,
    format_snils,
    messages,
    validate_account,
    validate_bik,
    validate_corr_account,
    validate_inn,
    validate_kpp,
    validate_ogrn,
    validate_ogrnip,
    validate_snils,
)

from .fixtures import Case, check, load, params, snake

MODULE = importlib.import_module("russkit.requisites")
FIXTURE = load("requisites")
BIK = "044525225"
ACCOUNT = "40702810078000000000"
INN_WEIGHTS: list[int] = FIXTURE["weights"]["inn"]
ACCOUNT_WEIGHTS: list[int] = FIXTURE["weights"]["account"]

Validator = Callable[[str], ValidationResult[Any]]


def bound(call: str, extra: list[str]) -> Validator:
    fn = getattr(MODULE, snake(call))
    return lambda v: fn(v, *extra)


SINGLE = [
    (f"{ref['call']} {ref['value']}", bound(ref["call"], ref.get("extraArgs", [])), ref["value"])
    for ref in FIXTURE["references"]["values"]
]
single = pytest.mark.parametrize(
    ("fn", "value"), [s[1:] for s in SINGLE], ids=[s[0] for s in SINGLE]
)


def ok(v: str) -> dict[str, Any]:
    return {"valid": True, "normalized": v}


def as_dict(r: ValidationResult[Any]) -> dict[str, Any]:
    return {k: v for k, v in dataclasses.asdict(r).items() if v is not None}


# Independent reference implementations used to build valid values (they do not use russkit).
def inn_remainder(digits: str, n: int) -> int:
    weights = INN_WEIGHTS[11 - n :]
    return sum(int(digits[i]) * weights[i] for i in range(n)) % 11


def make_inn10(base9: str) -> str:
    return base9 + str(inn_remainder(base9, 9) % 10)


def make_inn12(base10: str) -> str:
    d11 = base10 + str(inn_remainder(base10, 10) % 10)
    return d11 + str(inn_remainder(d11, 11) % 10)


def account_key_sum(key: str) -> int:
    return sum(int(c) * ACCOUNT_WEIGHTS[i % 3] for i, c in enumerate(key))


def make_account(prefix: str, free19: str) -> str:
    """A valid 20-digit account: the control digit at position 9 (index 8), as banks do."""
    draft = f"{free19[:8]}0{free19[8:]}"
    # Position 9 of the account is index 11 of the key: weight 3, and 3·7 ≡ 1 (mod 10).
    x = (10 - account_key_sum(prefix + draft) % 10) % 10 * 7 % 10
    return f"{draft[:8]}{x}{draft[9:]}"


def mutations(v: str) -> list[str]:
    """Every value that differs from `v` in exactly one digit."""
    return [v[:i] + d + v[i + 1 :] for i in range(len(v)) for d in "0123456789" if d != v[i]]


def full_width(s: str) -> str:
    return s.translate(str.maketrans("0123456789", "０１２３４５６７８９"))


def digits(n: int) -> st.SearchStrategy[str]:
    return st.text(alphabet="0123456789", min_size=n, max_size=n)


@params(FIXTURE["cases"])
def test_shared_fixture(case: Case) -> None:
    check(MODULE, case)


@single
def test_every_mutation_of_a_reference_breaks_the_checksum(fn: Validator, value: str) -> None:
    for m in mutations(value):
        # An account starting with 0 is a treasury account, which has no control key.
        treasury = value == ACCOUNT and m[0] == "0"
        expected = ok(m) if treasury else {"valid": False, "error": "checksum"}
        assert (m, as_dict(fn(m))) == (m, expected)


@single
def test_normalization(fn: Validator, value: str) -> None:
    v = value
    assert as_dict(fn(f"{v[:3]} {v[3:5]}-{v[5:7]}\u00a0{v[7:]}\t")).items() >= ok(v).items()
    assert as_dict(fn(f" {full_width(v)} ")).items() >= ok(v).items()
    assert as_dict(fn(f"{v[:4]}–{v[4:]}")).items() >= ok(v).items()


@single
def test_error_codes(fn: Validator, value: str) -> None:
    v = value
    assert fn("").error == "empty"
    assert fn(" -\u00a0 ").error == "empty"
    assert fn(f"{v[1:]}x").error == "not_digits"
    assert fn(f"{v[1:]}.").error == "not_digits"
    assert fn(v[1:]).error == "wrong_length"
    assert fn(f"{v}0").error == "wrong_length"


@pytest.mark.parametrize(
    "c", FIXTURE["collisions"]["values"], ids=lambda c: f"{c['call']} {c['note']}"
)
def test_known_collisions(c: dict[str, str]) -> None:
    fn = getattr(MODULE, snake(c["call"]))
    assert fn(c["original"]).valid
    assert fn(c["typo"]).valid


def test_inn_has_no_kind_when_invalid() -> None:
    assert validate_inn("7707083890").kind is None
    assert validate_inn("7707083893").kind == "legal"


def test_messages_equal_the_fixture() -> None:
    assert dict(messages) == FIXTURE["messages"]
    with pytest.raises(TypeError):
        messages["empty"] = "x"  # type: ignore[index]
    assert {**messages, "checksum": "x"}["checksum"] == "x"


def test_results_are_frozen() -> None:
    r = validate_bik(BIK)
    with pytest.raises(dataclasses.FrozenInstanceError):
        r.valid = False  # type: ignore[misc]


@given(
    st.lists(
        st.sampled_from(["", " ", "-", "\u00a0", "\u2011", "\u202f"]), min_size=13, max_size=13
    )
)
def test_any_interleaving_of_separators(seps: list[str]) -> None:
    v = "1027700132195"
    assert as_dict(validate_ogrn("".join(c + s for c, s in zip(v, seps, strict=True)))) == ok(v)


@settings(max_examples=200)
@given(digits(9))
def test_every_mutation_of_an_inn10_breaks_it_except_collisions(base: str) -> None:
    inn = make_inn10(base)
    for m in mutations(inn):
        a, b = inn_remainder(inn, 9), inn_remainder(m, 9)
        # The check digit is (Σ mod 11) mod 10, so remainders 10 and 0 both give 0.
        collision = m[9] == inn[9] and a + b == 10 and a * b == 0
        assert validate_inn(m).valid is collision


@given(digits(19))
def test_every_mutation_of_an_account_breaks_it(free: str) -> None:
    account = make_account(BIK[-3:], free)
    for m in mutations(account):
        # Starting with 0 means a treasury account, valid with any digits.
        assert validate_account(m, BIK).valid is (m[0] == "0")


@given(digits(9))
def test_generated_inn10_is_valid_and_legal(base: str) -> None:
    inn = make_inn10(base)
    assert validate_inn(inn) == MODULE.InnResult(True, normalized=inn, kind="legal")


@given(digits(10))
def test_generated_inn12_is_valid_and_individual(base: str) -> None:
    inn = make_inn12(base)
    assert validate_inn(inn).kind == "individual"


@given(digits(7), digits(19))
def test_generated_accounts_are_valid(bik_tail: str, free: str) -> None:
    bik = "04" + bik_tail
    account = make_account(bik[-3:], free)
    assert as_dict(validate_account(account, bik)) == ok(account)
    corr = make_account("0" + bik[4:6], free)
    assert as_dict(validate_corr_account(corr, bik)) == ok(corr)


@given(
    digits(4),
    st.text(alphabet="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ", min_size=2, max_size=2),
    digits(3),
)
def test_kpp_rejects_only_the_reason_code_00(office: str, reason: str, number: str) -> None:
    kpp = office + reason + number
    want = {"valid": False, "error": "wrong_format"} if reason == "00" else ok(kpp)
    assert as_dict(validate_kpp(kpp)) == want
    assert validate_kpp(f"{office}00{number}").error == "wrong_format"


def test_reference_account_key_sum() -> None:
    assert account_key_sum(BIK[-3:] + "40702810078000000000") % 10 == 0


@given(st.text(), st.text())
def test_validators_never_raise_and_return_known_codes(a: str, b: str) -> None:
    results: list[ValidationResult[Any]] = [
        validate_inn(a),
        validate_kpp(a),
        validate_ogrn(a),
        validate_ogrnip(a),
        validate_snils(a),
        validate_bik(a),
        validate_account(a, b),
        validate_corr_account(a, b),
    ]
    for r in results:
        if r.valid:
            assert r.normalized is not None
            assert r.normalized.isascii()
            assert r.normalized.isalnum()
            assert r.error is None
        else:
            assert r.error in messages
            assert r.normalized is None
    assert isinstance(format_snils(a), str)
