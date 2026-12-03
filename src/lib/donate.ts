import { STRINGS } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import type { Exhibit, Room } from '../types'
import { ROOM_ICONS } from '../three/layout'
import { flyToExhibit, nav, skipIntro } from '../three/nav'
import { scrollToElement } from './navigate'

export const DONATION_LIMITS = {
  titleMin: 3,
  titleMax: 80,
  descMin: 10,
  descMax: 300,
  authorMax: 40,
  yearMin: 2027,
  yearMax: 2046,
}

export interface DonationInput {
  title: string
  year: number
  room: Room
  description: string
  author: string
}

/** Strips control characters and collapses whitespace. Text is only ever rendered as text nodes. */
export const clean = (s: string) =>
  Array.from(s)
    .map((ch) => (ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127 ? ' ' : ch))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()

/** Adds the exhibit to the shared store, then shows it in whichever view is active. */
export function submitDonation(input: DonationInput) {
  const title = clean(input.title)
  const description = clean(input.description)
  const author = clean(input.author)
  const id = `donated-${Date.now().toString(36)}`
  const exhibit: Exhibit = {
    id,
    year: input.year,
    era: 'future',
    room: input.room,
    icon: ROOM_ICONS[input.room],
    title: { fr: title, en: title },
    text: { fr: description, en: description },
    donated: true,
    author: author || undefined,
  }
  useMuseumStore.getState().addDonation(exhibit)

  const ui = useUiStore.getState()
  ui.setFilter('all') // make sure the new exhibit is visible
  useUiStore.setState({ freshId: id, donateOpen: false })
  window.setTimeout(() => {
    if (useUiStore.getState().freshId === id) useUiStore.setState({ freshId: null })
  }, 5000)
  ui.announce(STRINGS[useMuseumStore.getState().language].thanks)

  if (ui.view === '3d') {
    if (!nav.introDone) skipIntro()
    window.setTimeout(() => flyToExhibit(id), 300) // let the new frame mount first
    window.setTimeout(() => {
      if (!useUiStore.getState().tourActive) useUiStore.getState().setOpenId(id)
    }, 1800)
  } else {
    window.setTimeout(() => {
      if (scrollToElement(`exhibit-${id}`)) {
        useUiStore.getState().setHighlight(id)
        window.setTimeout(() => useUiStore.getState().setHighlight(null), 3000)
      }
    }, 350)
  }
}
