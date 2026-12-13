/** Result of a validator: the normalized value, or an error code. */
export type ValidationResult<E extends string> =
  | { valid: true; normalized: string }
  | { valid: false; error: E }

/** Error codes shared by the digit-only validators. */
export type CommonError = 'empty' | 'not_digits' | 'wrong_length' | 'checksum'

/** Every error code any validator can return; the keys of `messages`. */
export type RequisitesError = CommonError | 'wrong_format' | 'wrong_prefix' | 'invalid_bik'
