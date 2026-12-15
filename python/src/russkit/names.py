"""Declension of Russian full names (ФИО) by case: «Иванову Ивану Ивановичу».

The rules are derived from petrovich-rules (https://github.com/petrovich/petrovich-rules),
Copyright (c) 2013 Petrovich Developers, MIT License; see the third-party notice in LICENSE. They
are the same strings as in the TypeScript module `src/names/rules.ts`, which documents the format
(ADR 0023).
"""

from __future__ import annotations

import functools
import re
from collections.abc import Callable, Mapping
from typing import Literal

from ._case import Case
from ._number import JS_WHITESPACE

__all__ = ["Case", "decline_name", "detect_gender"]

_CASES = ("nominative", "genitive", "dative", "accusative", "instrumental", "prepositional")
_KEYS = ("last", "first", "middle")

_LAST = (
    "a=дюма,тома,дега,люка,ферма,гамарра,петипа,шандра,скаля,каруана;"
    "m=заяц:--йца,--йцу,--йца,--йцем,--йце;"
    "m=вий,сой,цой,хой:-я,-ю,-я,-ем,-е;"
    "m=грин,дарвин,регин,цин:а,у,а,ом,е;"
    "fб,в,г,д,ж,з,й,к,л,м,н,п,р,с,т,ф,х,ц,ч,ш,щ,ъ,ь;"
    "fска,цка:-ой,-ой,-ую,-ой,-ой;"
    "fчая,жая,шая,щая:--ей,--ей,--ую,--ей,--ей;"
    "fая:--ой,--ой,--ую,--ой,--ой;"
    "fяя:--ей,--ей,--юю,--ей,--ей;"
    "mчий,ший,щий,жий,ний:--его,--ему,--его,-м,--ем;"
    "mобей:--ья,--ью,--ья,--ьём,--ье;"
    "mиной,уй,ей,ай,яй,юй:-я,-ю,-я,-ем,-е;"
    "aца:-ы,-е,-у,-ей,-е;"
    "aия:-и,-и,-ю,-ей,-и;"
    "aиа,аа,оа,уа,ыа,еа,юа,эа,о,е,э,и,ы,у,ю;"
    "mрих,рн,ян,ан,йн,ен,нн,он,ун,ах,ав,ив,шток:а,у,а,ом,е;"
    "mих,ых;"
    "fова,ева,на:-ой,-ой,-у,-ой,-ой;"
    "aга,ка,ха,ча,ща,жа,ша:-и,-е,-у,-ой,-е;"
    "aа:-ы,-е,-у,-ой,-е;"
    "mь:-я,-ю,-я,-ем,-е;"
    "aя:-и,-е,-ю,-ей,-е;"
    "mынец,сец,убец,ырец:--ца,--цу,--ца,--цом,--це;"
    "mнец,мец,робец,опец:--ца,--цу,--ца,--цем,--це;"
    "mобец,швец,ьвец:а,у,а,ем,е;"
    "mвец:--ца,--цу,--ца,--цом,--це;"
    "mаец,иец,еец:--йца,--йцу,--йца,--йцем,--йце;"
    "mгой,кой:-го,-му,-го,--им,-м;"
    "mой:-го,-му,-го,--ым,-м;"
    "mый,кий,хий:--ого,--ому,--ого,-м,--ом;"
    "mий:-я,-ю,-я,-ем,-и;"
    "mц,ч,ш,щ:а,у,а,ем,е;"
    "mв,н:а,у,а,ым,е;"
    "mб,г,д,ж,з,к,л,м,п,р,с,т,ф,х:а,у,а,ом,е"
)
_FIRST = (
    "m=лев:--ьва,--ьву,--ьва,--ьвом,--ьве;"
    "m=петр:---етра,---етру,---етра,---етром,---етре;"
    "m=павел:--ла,--лу,--ла,--лом,--ле;"
    "m=илья:-и,-е,-ю,-ёй,-е;"
    "m=шота;"
    "aе,и,о,у,ы,э,ю,иа,уа;"
    "fб,в,г,д,ж,з,й,к,л,м,н,п,р,с,т,ф,х,ц,ч,ш,щ,ъ;"
    "fь:-и,-и,,ю,-и;"
    "mь:-я,-ю,-я,-ем,-е;"
    "aжа,ча,ша,ща:-и,-е,-у,-ей,-е;"
    "aга,ка,ха:-и,-е,-у,-ой,-е;"
    "aца:-ы,-е,-у,-ей,-е;"
    "aа:-ы,-е,-у,-ой,-е;"
    "fия:-и,-и,-ю,-ей,-и;"
    "aя:-и,-е,-ю,-ей,-е;"
    "mий:-я,-ю,-я,-ем,-и;"
    "mй:-я,-ю,-я,-ем,-е;"
    "mж,ш,ч,щ,ц:а,у,а,ем,е;"
    "mб,в,г,д,з,к,л,м,н,п,р,с,т,ф,х:а,у,а,ом,е"
)
_MIDDLE = "aмич,ьич,кич:а,у,а,ом,е;aич:а,у,а,ем,е;aна:-ы,-е,-у,-ой,-е"
_PARTICLES = (
    " бонч абдул белиц гасан дюссар дюмон книппер корвин ван шолом тер призван мелик вар фон"
    " дер ла де да душ ле сент грум кара "
)
_MALE_NAMES = (
    " никита илья кузьма фома лука савва даня саша миша гоша паша дима вова лева юра жора"
    " валера гена боря ваня петя витя митя костя толя вася федя сережа леша алеша гриша тима"
    " сеня степа яша коля леня рома кеша данила гаврила ермила мустафа иса муса шота игорь"
    " лазарь шамиль рамиль эмиль камиль наиль марсель даниэль рафаэль михаэль рауль мигель"
    " джамиль олесь алесь шарль поль "
)
_FEMALE_NAMES = (
    " любовь руфь ассоль юдифь адель жизель гузель гюзель нинель асель рахиль эсфирь николь"
    " айгерим ширин кармен ирэн мириам марьям эстер агнес инес долорес айнур гульнур гаухар"
    " дильбар нилуфар саодат патимат рут ануш ингрид сольвейг "
)
_ANDROGYNOUS_NAMES = " женя валя слава шура саня "
_ANDROGYNOUS_LAST = " дарвин грин регин цин пэйлин бова шенгелая вий сой цой хой "


_Rule = tuple[str, bool, tuple[str, ...], tuple[str, ...] | None]
_Gender = Literal["m", "f"]
_Classify = Callable[[str], _Gender | None]

_SEPARATORS = re.compile(f"([{re.escape(JS_WHITESPACE)}-]+)")
_WORD_SEPARATORS = re.compile(f"[{re.escape(JS_WHITESPACE)}-]+")
_TURKIC = re.compile(f"(?:^|[{re.escape(JS_WHITESPACE)}-])(?:оглы|улы|кызы|гызы)\\Z")


@functools.cache
def _rules(data: str) -> tuple[_Rule, ...]:
    rules: list[_Rule] = []
    for rule in data.split(";"):
        head, _, mods = rule.partition(":")
        whole = head[1:2] == "="
        tests = tuple(head[2 if whole else 1 :].split(","))
        rules.append((head[0], whole, tests, tuple(mods.split(",")) if mods else None))
    return tuple(rules)


def _key(word: str) -> str:
    """Lower case with е for ё: the form rules and dictionaries are written in."""
    return word.lower().replace("ё", "е")


def _decline_word(word: str, data: str, gender: str, slot: int) -> str:
    k = _key(word)
    for g, whole, tests, mods in _rules(data):
        if (g in ("a", gender)) and any(k == t if whole else k.endswith(t) for t in tests):
            mod = mods[slot - 1] if mods else ""
            cut = mod.rfind("-") + 1
            if not mod or cut >= len(word):
                return word
            tail = mod[cut:]
            upper = word != k and word == word.upper()
            return word[: len(word) - cut] + (tail.upper() if upper else tail)
    return word


def _decline_part(value: str, data: str, gender: str, slot: int) -> str:
    tokens = _SEPARATORS.split(value)
    last_word = len(tokens) - (1 if tokens[-1] else 3)
    return "".join(
        t
        if i % 2 or (data == _LAST and i < last_word and f" {_key(t)} " in _PARTICLES)
        else _decline_word(t, data, gender, slot)
        for i, t in enumerate(tokens)
    )


def _scan(value: object, classify: _Classify) -> _Gender | None:
    if not isinstance(value, str):
        return None
    for word in reversed(_WORD_SEPARATORS.split(_key(value))):
        gender = classify(word) if word else None
        if gender:
            return gender
    return None


def _by_middle(w: str) -> _Gender | None:
    if re.search(r"^(?:оглы|улы)$|ич$", w):
        return "m"
    if re.search(r"^(?:кызы|гызы)$|на$", w):
        return "f"
    return None


def _by_last(w: str) -> _Gender | None:
    if f" {w} " in _ANDROGYNOUS_LAST:
        return None
    if re.search(r"(?:ова|ева|ина|ына|ая|ска)$", w):
        return "f"
    if re.search(r"(?:ов|ев|ин|ын|кий|хий|ний|ый|ой)$", w):
        return "m"
    return None


def _by_first(w: str) -> _Gender | None:
    padded = f" {w} "
    if padded in _ANDROGYNOUS_NAMES:
        return None
    if padded in _MALE_NAMES:
        return "m"
    if padded in _FEMALE_NAMES or re.search(r"[ая]$", w):
        return "f"
    if re.search(r"[бвгджзйклмнпрстфхцчшщ]$", w):
        return "m"
    return None


def detect_gender(name: Mapping[str, str]) -> _Gender | None:
    """Return the gender a full name tells: ``"m"``, ``"f"`` or ``None`` if unknown.

    Looks at the patronymic (``-ич``, ``оглы``, ``улы`` → ``"m"``; ``-на``, ``кызы``, ``гызы`` →
    ``"f"``), then the last name (``-ов``, ``-ин``, ``-ский``, ``-ой`` → ``"m"``; ``-ова``,
    ``-ина``, ``-ская`` → ``"f"``), then the first name (a dictionary and its ending; ``-а/-я``
    → ``"f"`` except names such as Никита, Илья, Саша).

    >>> detect_gender({"last": "Иванова"})
    'f'
    >>> detect_gender({"last": "Шмидт", "first": "Женя"}) is None
    True
    """
    return (
        _scan(name.get("middle"), _by_middle)
        or _scan(name.get("last"), _by_last)
        or _scan(name.get("first"), _by_first)
    )


def decline_name(
    name: Mapping[str, str], case: Case, /, *, gender: _Gender | None = None
) -> dict[str, str]:
    """Decline a full name: a new dict with the same keys as ``name``, each part in ``case``.

    The gender comes from ``gender``, else :func:`detect_gender`; if it is unknown, only the
    rules that do not depend on gender apply (a consonant-final last name such as Шмидт stays
    unchanged). Indeclinable names, Turkic patronymics («Гусейн оглы») and empty parts are
    returned as given; each part of a double last name declines; capitalization and ``ё`` are
    kept. Raises ``ValueError`` for an unknown case or gender.

    >>> decline_name({"last": "Иванов", "first": "Иван", "middle": "Иванович"}, "dative")
    {'last': 'Иванову', 'first': 'Ивану', 'middle': 'Ивановичу'}
    """
    if case not in _CASES:
        raise ValueError(f"Invalid case: {case}")
    if gender is not None and gender not in ("m", "f"):
        raise ValueError(f"Invalid gender: {gender}")
    out = dict(name)
    slot = _CASES.index(case)
    if not slot:
        return out
    g = gender or detect_gender(name) or ""
    for k, data in zip(_KEYS, (_LAST, _FIRST, _MIDDLE), strict=True):
        value = out.get(k)
        if isinstance(value, str) and not (
            k == "middle" and _TURKIC.search(_key(value.strip(JS_WHITESPACE)))
        ):
            out[k] = _decline_part(value, data, g, slot)
    return out
