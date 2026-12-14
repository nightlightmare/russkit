"""The grammatical case type shared by `russkit.words` and `russkit.names`."""

from __future__ import annotations

from typing import Literal

Case = Literal["nominative", "genitive", "dative", "accusative", "instrumental", "prepositional"]
"""A grammatical case (падеж): именительный, родительный, дательный, винительный, творительный,
предложный."""
