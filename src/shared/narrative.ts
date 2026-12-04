/*
 * The story: the five memory fragments, ÉCHO's hints, the Final Archive's question and the
 * revelation (FR + EN). Truth of the story: in 2046 the visitor toured a museum of humanity's
 * achievements whose entrance plaque read "Founded in 2026 by…". ÉCHO was that museum's guide and
 * came back with the visitor, because the museum only exists if someone starts it, in 2026.
 * The visitor is the founder. L'Oubli is the belief that the future will happen on its own.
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
    title: { fr: 'Le journal chiffré', en: 'The encrypted log' },
    text: {
      fr: 'Si tu lis ceci, j’ai réussi à revenir. J’ai enfermé mes souvenirs ici avant que L’Oubli ne les atteigne. Il y avait une raison à mon retour. Retrouve les fragments : ils te diront laquelle.',
      en: 'If you’re reading this, I made it back. I locked my memories here before L’Oubli could reach them. There was a reason I came back. Find the fragments: they’ll tell you what it was.',
    },
    simpleExplanation: {
      fr: 'Tu as caché tes propres souvenirs ici. Les fragments vont t’expliquer pourquoi tu es revenu.',
      en: 'You hid your own memories here. The fragments will explain why you came back.',
    },
    spoilerLevel: 0,
  },
  {
    id: 'frag-gallery',
    stage: 'exploration',
    source: 'gallery',
    required: false,
    title: { fr: 'Les racines', en: 'The roots' },
    text: {
      fr: 'Dans le musée de 2046, chaque merveille portait une étiquette : « né de… ». Aucune n’était tombée du ciel. Chaque futur avait commencé par un choix, fait par quelqu’un, bien avant.',
      en: 'In the 2046 museum, every wonder had a label: “born from…”. None of them fell from the sky. Every future began with a choice someone made, long before.',
    },
    simpleExplanation: {
      fr: 'Chaque réussite du futur est née d’un choix fait dans le passé.',
      en: 'Every future achievement was born from a choice made in the past.',
    },
    spoilerLevel: 0,
  },
  {
    id: 'frag-wall',
    stage: 'exploration',
    source: 'wall',
    required: false,
    title: { fr: 'La plaque effacée', en: 'The faded plaque' },
    text: {
      fr: 'Derrière le mur, une photo : l’entrée du musée de 2046 et une plaque de bronze. « Fondé en 2026 par… » Le nom est effacé. Mais l’écriture te semble étrangement familière.',
      en: 'Behind the wall, a photo: the entrance of the 2046 museum and a bronze plaque. “Founded in 2026 by…” The name is erased. But the handwriting feels strangely familiar.',
    },
    simpleExplanation: {
      fr: 'Quelqu’un a fondé le musée de 2046 en 2026. Le nom est effacé… mais il te dit quelque chose.',
      en: 'Someone founded the 2046 museum in 2026. The name is erased… but it feels familiar.',
    },
    spoilerLevel: 1,
  },
  {
    id: 'frag-salon',
    stage: 'exploration',
    source: 'salon',
    required: false,
    title: { fr: 'Les hasards heureux', en: 'Happy accidents' },
    text: {
      fr: 'Le guide de 2046 m’avait dit : « La moitié de ces découvertes sont des hasards heureux. L’autre moitié, des gens qui n’ont pas abandonné. » Puis il avait ajouté : « Mais le hasard ne construit pas de musée. »',
      en: 'The 2046 guide told me: “Half of these discoveries were happy accidents. The other half were people who didn’t give up.” Then it added: “But luck doesn’t build museums.”',
    },
    simpleExplanation: {
      fr: 'La chance aide, mais rien n’arrive sans des gens qui persévèrent.',
      en: 'Luck helps, but nothing happens without people who keep going.',
    },
    spoilerLevel: 1,
  },
  {
    id: 'frag-terminal',
    stage: 'exploration',
    source: 'terminal',
    required: false,
    title: { fr: 'La dernière page', en: 'The last page' },
    text: {
      fr: 'Dernière page du journal : « ÉCHO dit que je dois revenir. Que le musée n’existera que si quelqu’un le commence. Je lui ai demandé : pourquoi moi ? Il a répondu : parce que tu l’as déjà fait. »',
      en: 'The journal’s last page: “ECHO says I have to go back. That the museum will only exist if someone starts it. I asked: why me? It answered: because you already did.”',
    },
    simpleExplanation: {
      fr: 'ÉCHO t’a renvoyé en 2026 parce que le musée n’existe que si quelqu’un le commence.',
      en: 'ECHO sent you back to 2026 because the museum only exists if someone starts it.',
    },
    spoilerLevel: 2,
  },
]

/** Progressive hints (level 1 = nudge, level 3 = nearly the answer) per puzzle / activity. */
export interface PuzzleHints {
  puzzleId: 'vault' | 'vault-1' | 'vault-2' | 'vault-3' | 'gallery' | 'wall' | 'salon' | 'terminal' | 'archive'
  hints: [Localized, Localized, Localized]
}

export const HINTS: PuzzleHints[] = [
  {
    puzzleId: 'vault',
    hints: [
      { fr: 'Le coffre cache un ticket de 2046 : un message brouillé, décalé lettre par lettre.', en: 'The vault hides a 2046 ticket: a scrambled message, shifted letter by letter.' },
      { fr: 'Tourne la roue jusqu’à ce que le décodage en direct devienne lisible. Le journal d’accès du coffre garde la trace de l’intrus.', en: 'Turn the wheel until the live decoding becomes readable. The vault’s access log keeps the intruder’s trail.' },
      { fr: 'Si l’épreuve te bloque, le pass visiteur ouvre le coffre sans rien perdre.', en: 'If the trial blocks you, the visitor pass opens the vault at no cost.' },
    ],
  },
  {
    puzzleId: 'vault-1',
    hints: [
      { fr: 'Le ticket est chiffré par décalage : chaque lettre a été avancée du même nombre de places dans l’alphabet. La roue permet de revenir en arrière.', en: 'The ticket uses a shift cipher: every letter was moved forward by the same number of places in the alphabet. The wheel lets you go back.' },
      { fr: 'Ton voyage va de 2026 à 2046. Combien d’années as-tu traversées ?', en: 'Your trip went from 2026 to 2046. How many years did you travel?' },
      { fr: 'Mets la roue sur 20 : le message devient lisible. Le mot de passe est son dernier mot.', en: 'Set the wheel to 20: the message becomes readable. The password is its last word.' },
    ],
  },
  {
    puzzleId: 'vault-2',
    hints: [
      { fr: 'Dans le journal, filtre par méthode DELETE : une seule adresse IP revient presque partout.', en: 'In the log, filter by the DELETE method: one IP address shows up almost everywhere.' },
      { fr: 'Une fois l’adresse trouvée, regarde son user-agent : « tok= » est suivi d’un texte étrange. Clique sur « décoder ».', en: 'Once you have the address, look at its user-agent: “tok=” is followed by strange text. Click “decode”.' },
      { fr: 'Le résultat ressemble à oubli:login=… Le mot après le signe = est l’identifiant de l’intrus.', en: 'The result looks like oubli:login=… The word after the = sign is the intruder’s login.' },
    ],
  },
  {
    puzzleId: 'vault-3',
    hints: [
      { fr: 'Ignore les lignes ACCES et LECTURE : cherche les lignes VERROU.', en: 'Ignore the ACCESS and READ lines: look for the LOCK lines.' },
      { fr: 'Deux lignes VERROU : une seule a réussi, depuis l’intérieur.', en: 'Two LOCK lines: only one succeeded, from the inside.' },
      { fr: 'L’utilisateur de cette ligne est celui qui voyage : voyageur-2046.', en: 'The user on that line is the one who travels: voyageur-2046.' },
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
  {
    puzzleId: 'archive',
    hints: [
      { fr: 'Regarde la plaque : que manque-t-il dessus ?', en: 'Look at the plaque: what’s missing on it?' },
      { fr: 'Le guide a dit que le hasard ne construit pas de musée. Alors qui le construit ?', en: 'The guide said luck doesn’t build museums. So who does?' },
      { fr: 'Tu es revenu pour fonder le musée.', en: 'You came back to found the museum.' },
    ],
  },
]

/* ---------- The Final Archive (puzzle id "archive-final") ---------- */

export interface ArchiveAnswer {
  id: string
  text: Localized
  correct: boolean
  /** Wrong answers only: the fragment that contradicts it (ÉCHO points to it when the visitor has it) */
  contradictedBy: string[]
  /** ÉCHO's gentle remark when this answer is picked and is wrong (names the contradicting fragment) */
  echo: Localized
  /** Same remark without naming a fragment, used when the visitor has not found the one it names */
  echoGeneric: Localized
}

export const ARCHIVE_PUZZLE = {
  id: 'archive-final',
  question: { fr: 'Pourquoi suis-je revenu ?', en: 'Why did I come back?' } as Localized,
  /** Fixed, shuffled order (the right answer is not first, nor last) */
  answers: [
    {
      id: 'patent',
      text: {
        fr: 'Pour rapporter les inventions du futur et les breveter.',
        en: 'To bring back future inventions and patent them.',
      },
      correct: false,
      contradictedBy: ['frag-salon'],
      echo: {
        fr: 'Relis « Les hasards heureux » : ce ne sont pas les inventions qui manquent, ce sont les gens qui osent commencer.',
        en: 'Reread “Happy accidents”: it’s not inventions that are missing, it’s people who dare to begin.',
      },
      echoGeneric: {
        fr: 'Relis tes fragments : ce ne sont pas les inventions qui manquent, ce sont les gens qui osent commencer.',
        en: 'Reread your fragments: it’s not inventions that are missing, it’s people who dare to begin.',
      },
    },
    {
      id: 'found',
      text: {
        fr: 'Pour fonder le musée qui inspirera ce futur.',
        en: 'To found the museum that will inspire this future.',
      },
      correct: true,
      contradictedBy: [],
      echo: { fr: '', en: '' },
      echoGeneric: { fr: '', en: '' },
    },
    {
      id: 'disaster',
      text: { fr: 'Pour empêcher une catastrophe en 2046.', en: 'To prevent a disaster in 2046.' },
      correct: false,
      contradictedBy: ['frag-gallery'],
      echo: {
        fr: 'Relis « Les racines » : le futur que tu as vu était beau. Il n’y avait rien à empêcher, seulement quelque chose à commencer.',
        en: 'Reread “The roots”: the future you saw was beautiful. There was nothing to prevent, only something to begin.',
      },
      echoGeneric: {
        fr: 'Relis tes fragments : le futur que tu as vu était beau. Il n’y avait rien à empêcher, seulement quelque chose à commencer.',
        en: 'Reread your fragments: the future you saw was beautiful. There was nothing to prevent, only something to begin.',
      },
    },
  ] as ArchiveAnswer[],
}

/** The revelation, line by line (spoilerLevel 3: shown only in the Final Archive). */
export const REVELATION = {
  spoilerLevel: 3 as const,
  /** Line index of the founding plaque (shown as a plaque); {playerName} = the player's name */
  plaqueIndex: 1,
  lines: [
    {
      fr: 'La plaque du musée de 2046 n’était pas effacée. Elle attendait ton nom.',
      en: 'The plaque of the 2046 museum wasn’t erased. It was waiting for your name.',
    },
    { fr: '« Fondé en 2026 par {playerName}. »', en: '“Founded in 2026 by {playerName}.”' },
    {
      fr: 'Ce musée que tu viens de parcourir, c’est toi qui vas le construire.',
      en: 'The museum you just walked through is the one you are going to build.',
    },
    {
      fr: 'Pas avec des machines du futur, mais avec des gens d’aujourd’hui qui décident d’y croire.',
      en: 'Not with machines from the future, but with people of today who decide to believe in it.',
    },
    {
      fr: 'L’Oubli, c’était croire que l’avenir arriverait tout seul. Il ne t’atteindra plus.',
      en: 'L’Oubli was believing the future would happen on its own. It can’t reach you anymore.',
    },
  ] as Localized[],
  /** Shown when the player left the name empty */
  nameFallback: { fr: 'Voyageur', en: 'Traveller' } as Localized,
}
