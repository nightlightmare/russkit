import type { RequisitesError } from './types'

/** Default Russian texts for every error code. Spread and override to customise. */
export const messages: Record<RequisitesError, string> = {
  empty: 'Значение не заполнено',
  not_digits: 'Допустимы только цифры',
  wrong_length: 'Неверное количество цифр',
  checksum: 'Неверное контрольное число',
  wrong_format: 'Неверный формат',
  wrong_prefix: 'Неверные первые цифры',
  invalid_bik: 'Неверный БИК',
}
