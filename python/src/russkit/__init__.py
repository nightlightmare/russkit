"""Russian dev toolkit: plural forms, amount in words, requisites, +7 phones, regions, names.

Every public name of `russkit.plural`, `russkit.words`, `russkit.requisites`, `russkit.phone`,
`russkit.regions` and `russkit.names` is re-exported here; the submodules remain the recommended
imports. `Case` is the same type in `russkit.words` and `russkit.names` and is listed once.
"""

from .names import *  # noqa: F403
from .names import __all__ as _names
from .phone import *  # noqa: F403
from .phone import __all__ as _phone
from .plural import *  # noqa: F403
from .plural import __all__ as _plural
from .regions import *  # noqa: F403
from .regions import __all__ as _regions
from .requisites import *  # noqa: F403
from .requisites import __all__ as _requisites
from .words import *  # noqa: F403
from .words import __all__ as _words

__all__ = [
    *[name for name in _names if name != "Case"],
    *_phone,
    *_plural,
    *_regions,
    *_requisites,
    *_words,
]
