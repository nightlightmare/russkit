/**
 * A grammatical case (падеж): именительный, родительный, дательный, винительный, творительный,
 * предложный. Shared by `russkit/words` and `russkit/names`.
 */
export type Case =
  | 'nominative'
  | 'genitive'
  | 'dative'
  | 'accusative'
  | 'instrumental'
  | 'prepositional'
