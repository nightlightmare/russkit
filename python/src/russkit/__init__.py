"""Russian dev toolkit: plural forms, amount in words, requisites validation, +7 phones, regions.

Every public name of `russkit.plural`, `russkit.words`, `russkit.requisites`, `russkit.phone`
and `russkit.regions` is re-exported here; the submodules remain the recommended imports.
"""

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

__all__ = [*_phone, *_plural, *_regions, *_requisites, *_words]
