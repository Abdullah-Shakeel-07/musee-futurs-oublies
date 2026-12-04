/*
 * TEMPORARY narrative content (placeholder texts).
 * The real file is `src/shared/narrative.ts` (written on another branch). Same shape, so
 * switching is a one-line change in `src/lib/narrative.ts`.
 */
import type { Localized } from '../types.js'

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
    title: { fr: 'Casse-site', en: 'Casse-site' },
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
    title: { fr: 'All in sur l’expérience utilisateur', en: 'All in sur l’expérience utilisateur' },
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
      { fr: 'Chaque invention du futur est née d’une idée du passé.', en: 'Every future invention was born from a past idea.' },
      { fr: 'Ouvre une exposition du futur, puis « Se souvenir » : retrouve l’exposition dont elle est née.', en: 'Open a future exhibit, then “Remember”: find the exhibit it was born from.' },
      { fr: 'Relie trois expositions du futur à leur racine (le compteur Connexions affiche 0/3).', en: 'Reconnect three future exhibits to their roots (the Connections counter shows 0/3).' },
    ],
  },
  {
    puzzleId: 'wall',
    hints: [
      { fr: 'Chaque brique brisée révèle un morceau d’image.', en: 'Every broken brick reveals a piece of the image.' },
      { fr: 'Les briques dorées lâchent des bonus : attrape-les avec la raquette.', en: 'Golden bricks drop power-ups: catch them with the paddle.' },
      { fr: 'Tu peux aussi utiliser « Passer » : le souvenir te sera donné.', en: 'You can also use “Skip”: the memory will be given to you.' },
    ],
  },
  {
    puzzleId: 'salon',
    hints: [
      { fr: 'Le hasard a aussi fait des découvertes heureuses.', en: 'Chance has also made happy discoveries.' },
      { fr: 'Regarde les cartes restantes : elles te donnent les probabilités.', en: 'Look at the cards left: they give you the odds.' },
      { fr: 'Un texte trop parfait, sans source, est souvent inventé.', en: 'A text that is too perfect, with no source, is often invented.' },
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

/* ---------- The Final Archive (puzzle id "archive-final") ---------- */

export interface ArchiveAnswer {
  id: string
  text: Localized
  correct: boolean
  /** Wrong answers only: fragments that contradict it (ÉCHO points to the first one the visitor has found) */
  contradictedBy: string[]
  /** ÉCHO's gentle remark when this answer is picked and is wrong */
  echo: Localized
}

export const ARCHIVE_PUZZLE = {
  id: 'archive-final',
  question: { fr: 'Pourquoi suis-je revenu ?', en: 'Why did I come back?' } as Localized,
  answers: [
    {
      id: 'accident',
      text: { fr: 'Par accident : je me suis perdu dans le temps.', en: 'By accident: I got lost in time.' },
      correct: false,
      contradictedBy: ['frag-salon', 'frag-vault'],
      echo: {
        fr: 'Un accident n’aurait pas fermé une porte de l’intérieur, ni tiré la carte que tu connaissais déjà.',
        en: 'An accident would not have locked a door from the inside, nor drawn the card you already knew.',
      },
    },
    {
      id: 'remember',
      text: {
        fr: 'Volontairement : pour que le monde se souvienne des futurs qu’il avait oubliés.',
        en: 'On purpose: so that the world would remember the futures it had forgotten.',
      },
      correct: true,
      contradictedBy: [],
      echo: { fr: '', en: '' },
    },
    {
      id: 'erase',
      text: { fr: 'Pour tout effacer et repartir de zéro.', en: 'To erase everything and start from zero.' },
      correct: false,
      contradictedBy: ['frag-gallery', 'frag-wall', 'frag-vault'],
      echo: {
        fr: 'Effacer ? Rien n’apparaît de nulle part, et l’oubli était partagé : on ne l’efface pas, on s’en souvient.',
        en: 'Erase? Nothing appears out of nowhere, and the forgetting was shared: you do not erase it, you remember it.',
      },
    },
  ] as ArchiveAnswer[],
}

/** The revelation, line by line (spoilerLevel 3: shown only in the Final Archive). */
export const REVELATION = {
  spoilerLevel: 3 as const,
  lines: [
    { fr: 'Les souvenirs se rejoignent.', en: 'The memories come together.' },
    {
      fr: 'Tu n’es pas tombé dans le temps : tu y es entré, volontairement, en 2046.',
      en: 'You did not fall through time: you entered it, on purpose, in 2046.',
    },
    {
      fr: 'Tu as fermé le coffre toi-même, tiré la carte que tu connaissais déjà, et laissé ces messages au visiteur que tu deviendrais.',
      en: 'You locked the vault yourself, drew the card you already knew, and left these messages for the visitor you would become.',
    },
    {
      fr: 'Le futur n’était pas perdu : il était oublié. Ce qu’on oublie ensemble, on peut s’en souvenir ensemble.',
      en: 'The future was not lost: it was forgotten. What we forget together, we can remember together.',
    },
    {
      fr: 'Ce musée est ta promesse : un lieu pour rappeler au monde ses futurs oubliés.',
      en: 'This museum is your promise: a place to remind the world of its forgotten futures.',
    },
  ] as Localized[],
  /** The founding plaque; {name} = the player's name */
  plaque: { fr: 'Fondé en 2026 par {name}', en: 'Founded in 2026 by {name}' } as Localized,
  nameFallback: { fr: 'un visiteur venu du futur', en: 'a visitor from the future' } as Localized,
  echo: {
    fr: 'ÉCHO : « Bienvenue chez toi. Il est temps de les rappeler. »',
    en: 'ECHO: “Welcome home. It is time to call them back.”',
  } as Localized,
}
