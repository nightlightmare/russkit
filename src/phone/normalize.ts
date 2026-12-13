/** Maps full-width digits to ASCII and returns the digits of `input` in order. */
export const digitsOf = (input: string): string =>
  input.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\D/g, '')

/** Whether `input` has a `+` (ASCII or full-width) before its first digit. */
export const hasPlus = (input: string): boolean => /^[^\d０-９]*[+＋]/.test(input)

/**
 * Extracts the 10-digit national number (code + subscriber number) from free-form input.
 *
 * Accepted digit sequences: 10 digits as is; 11 digits after a `7` or `8` prefix; 12 digits after
 * `78` (`+7 8 912…`, the extra trunk eight). With a leading `+`, the prefix must be `7` or `78`.
 * Returns `undefined` for anything else.
 */
export function nationalNumber(input: string): string | undefined {
  return (hasPlus(input) ? /^78?(\d{10})$/ : /^(?:78|[78])?(\d{10})$/).exec(digitsOf(input))?.[1]
}
