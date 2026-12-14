---
'russkit': minor
---

`russkit/requisites`: `validateOkpo`, `validateOkato` and `validateOktmo`. OKPO is 8 digits (legal entity) or 10 (sole proprietor) with the Rosstat check digit (`validateOkpo('47296611')` is valid, `'47296612'` gives `checksum`); 14-digit codes of separate subdivisions are checked by format only. OKATO (2, 5, 8 or 11 digits) and OKTMO (8 or 11 digits) are checked by format only, since their control numbers are not written as part of the code. Same normalization and error codes as the other validators; the typical v0.1 import is unchanged in size.
