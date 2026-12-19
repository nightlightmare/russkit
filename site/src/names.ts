// The full-name page: declines the three fields into the six-case table with declineName and
// shows the gender detectGender finds (or the one chosen). No URL or storage state: a name is
// personal data.
import { updateDevGroup } from './devblock'
import { byId } from './dom'
import { t } from './main'
import { CASES, genderChoice, genderView, nameOf, nameRows, nameUses } from './names-view'

const s = t.names!
const IDS = ['last', 'first', 'middle'] as const
const fields = IDS.map((id) => byId<HTMLInputElement>(id))
const gender = byId<HTMLSelectElement>('gender')
const status = byId('gender-status')
const cells = CASES.map((c) => byId(`case-${c}`))

function render(): void {
  const name = nameOf({ last: fields[0]!.value, first: fields[1]!.value, middle: fields[2]!.value })
  const choice = genderChoice(gender.value)
  for (const [i, row] of nameRows(name, choice).entries()) cells[i]!.textContent = row.text || '—'
  const g = genderView(name, choice)
  status.textContent = !Object.keys(name).length
    ? s.empty
    : g.gender
      ? `${g.auto ? s.detected : s.chosen}: ${g.gender === 'm' ? s.male : s.female}`
      : s.undetermined
  updateDevGroup('code', nameUses(name, choice))
}

for (const control of [...fields, gender]) control.addEventListener('input', render)
render()
