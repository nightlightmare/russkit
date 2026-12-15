---
'russkit': minor
---

`russkit/requisites`: `validateOmsPolicy`, `validateCard` and `validateKio`. The OMS policy is the 16-digit unified policy number (ЕНП) with the Luhn check, which is what the FFOMS rule computes (`validateOmsPolicy('7700 0000 0000 0008')` is valid, `'7700000000000009'` gives `checksum`); older policy formats give `wrong_length`. A bank card number is 13–19 digits with the Luhn check (`validateCard('4111 1111 1111 1111')` is valid), without payment-system detection. The KIO (code of a foreign organization) is 5 digits, checked by format only. Same normalization and error codes as the other validators; the typical v0.1 import is unchanged.
