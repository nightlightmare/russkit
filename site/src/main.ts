// The script of every page: the styles and the copy buttons. Tool pages import it first.
// oxlint-disable-next-line import/no-unassigned-import -- Vite bundles the page's styles from here.
import './style.css'
import { type Strings, strings, wireCopyButtons } from './dom'

export const t: Strings = strings()
wireCopyButtons(t)
