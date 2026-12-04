export type Lang = 'fr' | 'en'
export type Era = 'past' | 'future'
export type Room = 'health' | 'space' | 'planet' | 'digital' | 'society'

export interface Localized {
  fr: string
  en: string
}

export interface Exhibit {
  id: string
  year: number
  era: Era
  room: Room
  /** Emoji */
  icon: string
  title: Localized
  text: Localized
  /** Wikipedia URL — past exhibits only */
  source?: string
  /** Id of a past exhibit this future exhibit grows from — future only */
  roots?: string
  /** Part of the story's thread: reading these gives the first memory key */
  lore?: boolean
  /** true for exhibits donated by visitors */
  donated?: boolean
  author?: string
}

/** The story: entrance → stairs → lobby → hall → archive → outro */
export type Scene = 'entrance' | 'stairs' | 'lobby' | 'hall' | 'archive' | 'outro'
export const SCENES: Scene[] = ['entrance', 'stairs', 'lobby', 'hall', 'archive', 'outro']

/** Dialogs opened from the 3D objects / 2D buttons (one at a time) */
export type PanelId = 'wall' | 'salon' | 'terminal'
