import { validateInn } from './inn'
import { validateKpp } from './kpp'
import { validateOgrn, validateOgrnip } from './ogrn'

/** What an INN says about its holder; `region` is the FNS subject code (`'77'`). */
export interface InnInfo {
  kind: 'legal' | 'individual'
  region: string
  taxOffice: string
  foreign: boolean
}

/** What an OGRN or OGRNIP says about the registration; `year` is the year it was made. */
export interface OgrnInfo {
  kind: 'legal' | 'individual'
  region: string
  year: number
}

/** What a KPP says about the registration; `reason` is the reason code as written. */
export interface KppInfo {
  region: string
  taxOffice: string
  reason: string
  foreign: boolean
}

/**
 * Reads an INN: `kind`, `region` (digits 1–2), `taxOffice` (digits 1–4) and `foreign` (a
 * 10-digit INN starting `9909`). `null` when `validateInn` rejects the input.
 */
export function innInfo(v: string): InnInfo | null {
  const r = validateInn(v)
  if (!r.valid) return null
  const d = r.normalized
  return {
    kind: r.kind!,
    region: d.slice(0, 2),
    taxOffice: d.slice(0, 4),
    foreign: /^9909\d{6}$/.test(d),
  }
}

/**
 * Reads an OGRN (13 digits starting 1 or 5 → `legal`) or OGRNIP (15 digits starting 3 →
 * `individual`): `region` (digits 4–5) and `year` (2000 + digits 2–3). `null` when the matching
 * validator rejects the input or for other first digits (state registration record numbers).
 */
export function ogrnInfo(v: string): OgrnInfo | null {
  const r = validateOgrn(v)
  const s = r.valid ? r : validateOgrnip(v)
  if (!s.valid) return null
  const d = s.normalized
  const kind = /^[15]\d{12}$/.test(d) ? 'legal' : /^3\d{14}$/.test(d) ? 'individual' : null
  return kind && { kind, region: d.slice(3, 5), year: 2000 + +d.slice(1, 3) }
}

/**
 * Reads a KPP: `region` (digits 1–2), `taxOffice` (digits 1–4), `reason` (characters 5–6) and
 * `foreign` (numeric reason codes 51–99). `null` when `validateKpp` rejects the input.
 */
export function kppInfo(v: string): KppInfo | null {
  const r = validateKpp(v)
  if (!r.valid) return null
  const d = r.normalized
  const reason = d.slice(4, 6)
  return {
    region: d.slice(0, 2),
    taxOffice: d.slice(0, 4),
    reason,
    foreign: /^(5[1-9]|[6-9]\d)$/.test(reason),
  }
}
