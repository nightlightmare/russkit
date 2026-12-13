/** Country of a +7 number. */
export type PhoneCountry = 'RU' | 'KZ'

/** Line type of a +7 number. */
export type PhoneType = 'mobile' | 'landline' | 'unknown'

/**
 * Country and type by the first digits of the 10-digit national number, or `undefined` when the
 * code is outside the +7 plan (0, 1, 2, 5).
 *
 * - RU: 9xx mobile; 3xx, 4xx, 8xx landline (8xx includes toll-free 800).
 * - KZ: 70x, 747, 77x mobile; 71x, 72x landline; other 6xx and 7xx unknown.
 */
export function classify(n: string): [PhoneCountry, PhoneType] | undefined {
  const c = n[0]
  return c === '9'
    ? ['RU', 'mobile']
    : '348'.includes(c!)
      ? ['RU', 'landline']
      : '67'.includes(c!)
        ? ['KZ', /^7(0|47|7)/.test(n) ? 'mobile' : /^7[12]/.test(n) ? 'landline' : 'unknown']
        : undefined
}
