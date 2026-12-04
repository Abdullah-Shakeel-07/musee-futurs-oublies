/*
 * TEMPORARY narrative content (placeholder texts).
 * The real file is `src/shared/narrative.ts` (written on another branch). Same shape, so
 * switching is a one-line change in `src/lib/narrative.ts`.
 */
import type { Localized } from '../types'

export type FragmentStage = 'awakening' | 'exploration' | 'archive'

export interface NarrativeFragment {
  id: string
  stage: FragmentStage
  /** Where the fragment is found (activity or station) */
  source: 'vault' | 'gallery' | 'wall' | 'salon' | 'terminal'
  /** Needed to open the Final Archive */
  required: boolean
  title: Localized
  /** The memory flash (2–3 lines max) */
  text: Localized
  /** Plain-language version shown in the Journal */
  simpleExplanation: Localized
  /** 0 = safe to show anytime, higher = reveals more of the ending */
  spoilerLevel: 0 | 1 | 2 | 3
}

export const FRAGMENTS: NarrativeFragment[] = [
  {
    id: 'frag-vault',
    stage: 'awakening',
    source: 'vault',
    required: true,
    title: { fr: 'Le coffre', en: 'The vault' },
    text: {
      fr: 'Une porte ronde. Quelqu’un l’a fermée de l’intérieur… pour que je l’ouvre plus tard.',
      en: 'A round door. Someone locked it from the inside… so that I would open it later.',
    },
    simpleExplanation: {
      fr: 'Tu as toi-même caché ces souvenirs ici avant de repartir.',
      en: 'You hid these memories here yourself before leaving.',
    },
    spoilerLevel: 0,
  },
  {
    id: 'frag-gallery',
    stage: 'exploration',
    source: 'gallery',
    required: false,
    title: { fr: 'La galerie', en: 'The gallery' },
    text: {
      fr: 'Chaque invention du futur naissait d’une idée du passé. Rien n’apparaît de nulle part.',
      en: 'Every future invention grew from a past idea. Nothing appears out of nowhere.',
    },
    simpleExplanation: {
      fr: 'Le futur est relié au passé. Restaurer des souvenirs les fait revenir.',
      en: 'The future is tied to the past. Restoring memories brings them back.',
    },
    spoilerLevel: 0,
  },
  {
    id: 'frag-wall',
    stage: 'exploration',
    source: 'wall',
    required: false,
    title: { fr: 'Le Mur de l’Oubli', en: 'The Wall of Forgetting' },
    text: {
      fr: 'Derrière le mur, une voix : « On a tout oublié ensemble. On peut se souvenir ensemble. »',
      en: 'Behind the wall, a voice: “We forgot everything together. We can remember together.”',
    },
    simpleExplanation: {
      fr: 'L’oubli était collectif, pas seulement le tien.',
      en: 'The forgetting was shared, not only yours.',
    },
    spoilerLevel: 1,
  },
  {
    id: 'frag-salon',
    stage: 'exploration',
    source: 'salon',
    required: false,
    title: { fr: 'Le Salon du Hasard', en: 'The Salon of Chance' },
    text: {
      fr: 'Une carte tirée au hasard… mais je savais déjà laquelle. Ce n’était pas un hasard.',
      en: 'A card drawn at random… yet I already knew which. It was no accident.',
    },
    simpleExplanation: {
      fr: 'Ton retour n’était pas improvisé : tu l’avais prévu.',
      en: 'Your return was not improvised: you planned it.',
    },
    spoilerLevel: 1,
  },
  {
    id: 'frag-terminal',
    stage: 'exploration',
    source: 'terminal',
    required: false,
    title: { fr: 'Le message secret', en: 'The secret message' },
    text: {
      fr: 'Un message de moi-même, daté de 2046 : « Si tu lis ceci, la boucle est presque fermée. »',
      en: 'A message from myself, dated 2046: “If you read this, the loop is almost closed.”',
    },
    simpleExplanation: {
      fr: 'Bonus facultatif : tu t’es laissé un message pour la fin.',
      en: 'Optional bonus: you left yourself a message for the end.',
    },
    spoilerLevel: 2,
  },
]

/** Progressive hints (level 1 = nudge, level 3 = nearly the answer) per puzzle / activity. */
export interface PuzzleHints {
  puzzleId: 'vault' | 'gallery' | 'wall' | 'salon' | 'terminal'
  hints: [Localized, Localized, Localized]
}

export const HINTS: PuzzleHints[] = [
  {
    puzzleId: 'vault',
    hints: [
      { fr: 'Le coffre du hall d’accueil attend un geste de ta part.', en: 'The vault in the lobby is waiting for something from you.' },
      { fr: 'Approche-toi du coffre et examine-le : une épreuve se cache derrière.', en: 'Go up to the vault and examine it: a trial hides behind it.' },
      { fr: 'Si l’épreuve te bloque, le pass visiteur ouvre le coffre sans rien perdre.', en: 'If the trial blocks you, the visitor pass opens the vault at no cost.' },
    ],
  },
  {
    puzzleId: 'gallery',
    hints: [
      { fr: 'Les souvenirs de la galerie reviennent quand on s’en occupe.', en: 'The gallery memories come back when you tend to them.' },
      { fr: 'Ouvre une exposition du futur et lis-la, écoute-la ou réponds au quiz.', en: 'Open a future exhibit and read it, listen to it or answer its quiz.' },
      { fr: 'Restaure deux souvenirs du futur : le fragment de la galerie apparaîtra.', en: 'Restore two future memories: the gallery fragment will appear.' },
    ],
  },
  {
    puzzleId: 'wall',
    hints: [
      { fr: 'Le mur n’est pas aussi solide qu’il en a l’air.', en: 'The wall is not as solid as it looks.' },
      { fr: 'Il suffit de frapper : quelques coups devraient le fissurer.', en: 'Just strike it: a few blows should crack it.' },
      { fr: 'Trois coups, et le mur cède.', en: 'Three blows, and the wall gives way.' },
    ],
  },
  {
    puzzleId: 'salon',
    hints: [
      { fr: 'Ici, le hasard est moins hasardeux qu’il n’y paraît.', en: 'Here, chance is less random than it seems.' },
      { fr: 'Aucune carte n’est piégée : tu ne peux pas te tromper.', en: 'No card is a trap: you cannot get it wrong.' },
      { fr: 'Choisis n’importe quelle carte.', en: 'Pick any card.' },
    ],
  },
  {
    puzzleId: 'terminal',
    hints: [
      { fr: 'Le terminal garde un message pour qui sait demander.', en: 'The terminal keeps a message for whoever asks.' },
      { fr: 'Regarde la commande affichée à l’écran : elle est là pour être lancée.', en: 'Look at the command on screen: it is there to be run.' },
      { fr: 'Appuie sur « Lancer archives --open ».', en: 'Press “Run archives --open”.' },
    ],
  },
]
