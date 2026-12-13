"""Number-to-text helpers shared by the modules; they reproduce JavaScript's output."""

from __future__ import annotations

import math
from decimal import Decimal

# JavaScript's `\s`: what the TypeScript implementation strips. Python's `\s` differs (it matches
# U+001C..U+001F and U+0085 but not U+FEFF), so the class is spelled out.
JS_WHITESPACE = (
    "\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009"
    "\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"
)


def js_string(x: float) -> str:
    """Return `String(x)` as JavaScript prints a number.

    The digits are the shortest that round-trip (Python's `repr` and JavaScript agree on them);
    the layout follows JavaScript: no `.0` on integers, and plain digits for 1e-6 <= |x| < 1e21,
    exponent form (`1e+21`, `1.5e-7`) outside that range.
    """
    if math.isnan(x):
        return "NaN"
    if math.isinf(x):
        return "Infinity" if x > 0 else "-Infinity"
    if x == 0:
        return "0"
    sign, digit_tuple, exponent = Decimal(repr(x)).as_tuple()
    digits = "".join(map(str, digit_tuple)).rstrip("0")
    assert isinstance(exponent, int)
    # `x = 0.digits × 10^n`, as in ECMA-262 Number::toString.
    k = len(digits)
    n = exponent + len(digit_tuple)
    if k <= n <= 21:
        text = digits + "0" * (n - k)
    elif 0 < n <= 21:
        text = f"{digits[:n]}.{digits[n:]}"
    elif -6 < n <= 0:
        text = f"0.{'0' * -n}{digits}"
    else:
        e = n - 1
        mantissa = digits if k == 1 else f"{digits[0]}.{digits[1:]}"
        text = f"{mantissa}e{'+' if e >= 0 else '-'}{abs(e)}"
    return "-" + text if sign else text


def decimal_text(d: Decimal) -> str:
    """Plain decimal text of a `Decimal` (no exponent), e.g. `Decimal("1E+2")` → `"100"`."""
    return format(d, "f")
