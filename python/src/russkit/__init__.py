"""Russian dev toolkit: plural forms, amount in words, requisites validation, +7 phones.

Every public name of `russkit.plural`, `russkit.words`, `russkit.requisites` and
`russkit.phone` is re-exported here; the submodules remain the recommended imports.
"""

from .phone import *  # noqa: F403
from .phone import __all__ as _phone
from .plural import *  # noqa: F403
from .plural import __all__ as _plural
from .requisites import *  # noqa: F403
from .requisites import __all__ as _requisites
from .words import *  # noqa: F403
from .words import __all__ as _words

__all__ = [*_phone, *_plural, *_requisites, *_words]
