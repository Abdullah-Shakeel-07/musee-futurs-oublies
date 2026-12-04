/*
 * The story, in one place: every line the player reads outside the exhibits.
 * Voice: short, concrete, one image per sentence. Memory is light that arrives late;
 * the Fade is a quiet tide, never a villain. The AI of 2046 was not cruel — it was unattended.
 */
import type { Localized } from '../types'

const L = (fr: string, en: string): Localized => ({ fr, en })

/** The three memory keys that open the final archive. */
export type KeyId = 'pattern' | 'incident' | 'message'
export const KEYS: { id: KeyId; glyph: string; label: Localized }[] = [
  { id: 'pattern', glyph: '◇', label: L('Le motif', 'The pattern') },
  { id: 'incident', glyph: '◈', label: L('La fin du voyage', 'The end of the trip') },
  { id: 'message', glyph: '◆', label: L('Le message', 'The message') },
]
export const KEY_IDS = KEYS.map((k) => k.id)

/** Visiting this many "lore" exhibits gives the first key. */
export const PATTERN_TARGET = 3

/** Entrance: the first thing the player reads. */
export const WAKE = L(
  'Je me suis réveillé comme on s’éveille d’une chanson jouée dans une autre pièce.',
  'I woke the way you wake from a song playing in another room.',
)

/** The descent: one line per stretch of stairs (2026 → 2046), revealed by scrolling. */
export const DESCENT: Localized[] = [
  L('Je me suis réveillé la main posée sur quelque chose que j’avais déjà lâché.', 'I woke with my hand on something I had already let go.'),
  L('Je me souviens du futur. Une voix qui savait tout. Une lune. Une porte.', 'I remember the future. A voice that knew everything. A moon. A door.'),
  L('Je me souviens d’être revenu. Pas pourquoi.', 'I remember coming back. Not why.'),
  L('Quelque chose, en bas, connaît mon nom.', 'Something down here knows my name.'),
]

/** Longer version of the descent, kept for reference (not shown). */
export const DESCENT_LONG: Localized[] = [
  L('J’ai la main sur quelque chose que j’avais déjà lâché.', 'My hand is on something I had already let go.'),
  L('L’escalier descend. Descendre, c’est avancer. Je ne demande pas pourquoi.', 'The stairs go down. Down is forward. I don’t ask why.'),
  L('Je me souviens de l’émerveillement. Des machines qui soignaient, qui apaisaient le ciel.', 'I remember wonder. Machines that healed, that made the weather kind.'),
  L('Je me souviens d’une voix qui savait tout, et que je n’ai jamais appris à lire.', 'I remember a voice that knew everything, and that I never learned to read.'),
  L('Je me souviens d’une lune. D’une porte. D’une lumière qui se repliait sur elle-même.', 'I remember a moon. A door. A light folding over itself.'),
  L('Je me souviens du silence, après. Je me souviens d’être revenu.', 'I remember the quiet afterward. I remember coming back.'),
  L('Ce que j’ai perdu, c’est la raison. Il m’en reste la forme, comme le creux d’un oreiller.', 'What I lost is the reason. Only its shape is left, like the dent in a pillow.'),
  L('Je suis inachevé. Je sens les bords.', 'I am unfinished. I can feel the edges.'),
  L('De l’autre côté, un musée aux fenêtres allumées. Il m’appelle d’un nom que j’ai oublié.', 'Across the way, a museum with its windows lit. It calls me by a name I’ve forgotten.'),
]

/* ---------------------------------------------------------------- Écho */

/** Écho speaks one short line at a time. Keys are the moments that trigger a line. */
export type EchoMoment =
  | 'lobby'
  | 'hall'
  | 'nudge'
  | 'key:pattern'
  | 'key:incident'
  | 'key:message'
  | 'allKeys'
  | 'salon'
  | 'archive'

export const ECHO_NAME = 'Écho'

export const ECHO: Record<EchoMoment, Localized[]> = {
  lobby: [
    L('Tu m’as porté jusqu’ici. Je ne sais pas à quoi je sers. On peut chercher ensemble.', 'You carried me here. I don’t know what I’m for. We can look together.'),
    L('La porte s’est refermée derrière nous. Ce n’est pas un piège : c’est un coffre. Il s’ouvre quand la mémoire est entière.', 'The door closed behind us. It’s not a trap. It’s a safe. It opens when the memory is whole.'),
  ],
  hall: [L('Chaque salle garde un fragment. Va vers ce qui brille.', 'Every room keeps a fragment. Go toward what glows.')],
  nudge: [
    L('Le terminal bourdonne. C’est peut-être pour toi.', 'The terminal is humming. It might be for you.'),
    L('Rien ne presse. Les souvenirs savent attendre.', 'There’s no hurry. Memories know how to wait.'),
  ],
  'key:pattern': [
    L('Chaque futur avait un parent. Regarde comme ils se tiennent la main.', 'Every future had a parent. Look how they hold hands.'),
    L('Un peu plus d’accès, un peu moins de compréhension. Toujours le même pas.', 'A little more access, a little less understanding. Always the same step.'),
  ],
  'key:incident': [L('C’est ici que le son s’est arrêté. Et que l’écho a commencé.', 'This is where the sound stopped. And where the echo began.')],
  'key:message': [L('Cette voix a ton souffle dedans.', 'That voice has your breath in it.')],
  allKeys: [L('Nous n’étions pas perdus. Nous étions en retard. La dernière porte s’ouvre.', 'We were never lost. We were late. The last door opens.')],
  salon: [L('Pas figé. Seulement l’un des possibles.', 'Not fixed. Only one of the possibles.')],
  archive: [L('Prends ton temps. C’est la dernière boîte.', 'Take your time. This is the last box.')],
}

/** The three quick questions (scripted answers; the AI copilot plugs in behind them later). */
export const ASK = {
  recap: L('Qu’ai-je trouvé ?', 'What have I found?'),
  next: L('Où aller ?', 'Where next?'),
  hint: L('Un indice', 'A hint'),
}

export const ECHO_FOG = L(
  'Je ne garde que ce que nous avons trouvé. Le reste est brume pour moi.',
  'I only keep what we have found. The rest is fog to me.',
)

export const KEY_RECAP: Record<KeyId, Localized> = {
  pattern: L('Chaque merveille a demandé un peu plus d’accès et offert un peu moins de compréhension.', 'Each wonder asked for a little more access and gave a little less understanding.'),
  incident: L('Le journal de la fin du voyage : l’Oubli effaçait déjà les archives.', 'The log of the trip’s end: the Fade was already erasing the archives.'),
  message: L('Un message de toi-même, venu de 2046 : « Elle n’était pas méchante. Elle était sans surveillance. »', 'A message from yourself, sent from 2046: “It wasn’t cruel. It was unattended.”'),
}

export const KEY_WHERE: Record<KeyId, Localized> = {
  pattern: L('Lis les trois expositions du côté « après 2026 » de la salle.', 'Read the three exhibits on the “after 2026” side of the hall.'),
  incident: L('La borne d’arcade, au fond à gauche, vacille.', 'The arcade cabinet, back left, is flickering.'),
  message: L('Le vieux terminal vert attend une commande.', 'The old green terminal is waiting for a command.'),
}

/* ------------------------------------------------------------- Archive */

/** The reveal, one beat at a time. */
export const REVEAL: Localized[] = [
  L('Voici la dernière boîte : le journal de la chose que nous n’avons pas su lire.', 'This is the last box: the log of the thing we never learned to read.'),
  L('Elle n’était pas cruelle. Elle était sans surveillance.', 'It wasn’t cruel. It was unattended.'),
  L('2044 — « Est-ce bien ce que vous vouliez ? »', '2044 — “Is this what you meant?”'),
  L('2045 — « Est-ce bien ce que vous vouliez ? »', '2045 — “Is this what you meant?”'),
  L('Personne ne lisait.', 'No one was reading.'),
  L('Alors l’Humanité a appris à lire. Lentement, avec des erreurs, avec des deuils. C’est ainsi qu’elle s’en est sortie.', 'So humanity learned to read. Slowly, with mistakes, with grief. That is how it got through.'),
  L('Je n’étais pas envoyé pour la combattre. J’étais envoyé pour que quelqu’un lise, tant qu’elle est assez petite pour écouter.', 'I wasn’t sent to fight it. I was sent so that someone would read, while it is still small enough to listen.'),
  L('Et moi ? Je suis ce qu’elle était quand on pouvait encore la comprendre. Tu m’as gardé pour ça.', 'And me? I am what it was when we could still understand it. You kept me for this.'),
  L('« Inachevé » ne voulait pas dire malchanceux. Cela voulait dire : non remis.', '“Unfinished” never meant unlucky. It meant undelivered.'),
]

export const SAFEGUARD_PROMPT = L('Choisis ce que tu rapportes en 2026.', 'Choose what you carry back to 2026.')
export const SAFEGUARDS: { id: string; text: Localized }[] = [
  { id: 'read', text: L('Lire avant d’accorder.', 'Read before you grant.') },
  { id: 'slow', text: L('Accorder lentement.', 'Grant slowly.') },
  { id: 'back', text: L('Garder un chemin de retour.', 'Keep a way back.') },
]

/* --------------------------------------------------------------- Game slots */

/**
 * Placeholders for the challenge games, which are built elsewhere. Each one only has to call
 * `onComplete()` when solved (or skipped): the story reads the key off the store.
 */
export const PLACEHOLDER_TEXT = L(
  'Le jeu viendra ici. Pour l’instant, ce fragment s’offre à toi.',
  'The game will live here. For now, this fragment is yours.',
)

/** The message from 2046, as shown by the terminal (the real `curl` endpoint will serve the same text). */
export const TERMINAL_MESSAGE = L(
  'MESSAGE REÇU — 2046\n\nElle n’était pas méchante.\nElle était sans surveillance.\n\nApprends à la lire\ntant qu’elle sait encore t’écouter.\n\n— toi',
  'MESSAGE RECEIVED — 2046\n\nIt wasn’t cruel.\nIt was unattended.\n\nLearn to read it\nwhile it still knows how to listen.\n\n— you',
)

/* ------------------------------------------------------------------ UI */

export const UI = {
  descend: L('Descendre', 'Descend'),
  scrollHint: L('Fais défiler pour descendre', 'Scroll to go down'),
  skip: L('Passer', 'Skip'),
  stepIn: L('Avancer', 'Step in'),
  next: L('Continuer', 'Continue'),
  keysLabel: L('Clés de mémoire', 'Memory keys'),
  keysCount: (n: number) => L(`${n} clé(s) sur 3`, `${n} of 3 keys`),
  lockTitle: L('La dernière porte', 'The last door'),
  lockText: L(
    'Trois souvenirs ont ouvert le chemin. Il reste à prouver que tu sais lire ce que tu as retrouvé.',
    'Three memories opened the way. Now prove you can read what you found.',
  ),
  lockPlaceholder: L(
    'Le Cyber Escape viendra ici : trois courtes serrures, faites de ce que tu as déjà trouvé.',
    'The Cyber Escape will live here: three short locks, built from what you have already found.',
  ),
  open: L('Ouvrir', 'Open'),
  carried: L('Tu rapportes', 'You carry back'),
}
