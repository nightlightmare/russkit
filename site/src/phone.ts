// The phone page: the parse field shows parsePhone, the formatPhone styles and the region of a
// landline; the as-you-type field formats with formatAsYouType and keeps the caret where the
// visitor expects it. No URL or storage state: a phone number is personal data.
import { updateDevGroup } from './devblock'
import { byId } from './dom'
import { t } from './main'
import { STYLES, deletionOf, phoneUses, phoneView, typePhone } from './phone-view'

const s = t.phone!
const field = byId<HTMLInputElement>('phone')
const typed = byId<HTMLInputElement>('typed')
const problem = byId('problem')
const status = byId('typed-status')
const regionRow = byId('out-region-row')
const out = (id: string, text: string): void => {
  byId(`out-${id}`).textContent = text
}

function render(): void {
  const view = phoneView(field.value)
  if (typeof view === 'object' && view) {
    problem.textContent = ''
    field.removeAttribute('aria-invalid')
    out('e164', view.e164)
    out('type', s.types[view.type])
    out('country', s.countries[view.country])
    for (const style of STYLES) if (style !== 'e164') out(style, view.formats[style])
    regionRow.hidden = view.region === undefined
    out('region', view.region ? `${view.region.code} — ${view.region.name}` : s.regionUnknown)
  } else {
    // An empty field is not an error yet: the message only asks for a number.
    problem.textContent = view === '' ? s.empty : s.notFound
    if (view === null) field.setAttribute('aria-invalid', 'true')
    else field.removeAttribute('aria-invalid')
    for (const id of ['e164', 'type', 'country', ...STYLES.slice(1)]) out(id, '—')
    regionRow.hidden = true
  }
  updateDevGroup('code', phoneUses(field.value, typed.value))
}

// The field's formatted value before the current edit.
let previous = typed.value
let announce: ReturnType<typeof setTimeout> | undefined

typed.addEventListener('input', (event) => {
  const deletion = deletionOf((event as InputEvent).inputType ?? '')
  const r = typePhone(typed.value, typed.selectionStart ?? typed.value.length, previous, deletion)
  typed.value = r.value
  typed.setSelectionRange(r.caret, r.caret)
  previous = r.value
  updateDevGroup('code', phoneUses(field.value, typed.value))
  // Screen readers do not read a value the script rewrote: announce it once typing pauses.
  clearTimeout(announce)
  announce = setTimeout(() => {
    status.textContent = r.value
      ? `${s.typedStatus}: ${r.value}${r.complete ? `, ${s.complete}` : ''}`
      : ''
  }, 600)
})

field.addEventListener('input', render)
render()
