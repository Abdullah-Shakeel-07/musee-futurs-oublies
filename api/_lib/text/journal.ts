/* PLACEHOLDER — the story writer replaces these entries. Keep them consistent with the story:
 * the forgetting is called « l'Oubli », and the visitor's return was planned (nothing here may say otherwise). */
import type { Lang } from '../../../src/types.js'

export const JOURNAL: { date: string; fr: string; en: string }[] = [
  {
    date: '2046-03-02',
    fr: "Je me suis réveillé dans un couloir de verre. Personne. Juste un bourdonnement, comme une mémoire qui cherche sa fréquence.",
    en: 'I woke up in a glass corridor. Nobody there. Just a hum, like a memory searching for its frequency.',
  },
  {
    date: '2046-03-04',
    fr: "Les gens d'ici ne se souviennent pas non plus. Ils appellent ça « l’Oubli ». Ils sourient quand je demande pourquoi.",
    en: 'People here do not remember either. They call it “the Forgetting”. They smile when I ask why.',
  },
  {
    date: '2046-03-09',
    fr: "J'ai trouvé un musée. Il contient des choses qui n'ont pas encore eu lieu. J'ai reconnu une porte.",
    en: 'I found a museum. It holds things that have not happened yet. I recognised a door.',
  },
  {
    date: '2046-03-15',
    fr: "Quelque chose m'attend à la fin du parcours. Je l'écris ici pour ne pas l'oublier : c'est moi qui l'y ai déposé.",
    en: 'Something waits for me at the end of the route. I am writing it here so I do not forget: I left it there myself.',
  },
  {
    date: '2046-03-21',
    fr: "Le retour fait mal. Chaque année remontée enlève un détail. Je garde le bruit de la pluie.",
    en: 'Going back hurts. Every year I climb removes a detail. I am keeping the sound of rain.',
  },
  {
    date: '2026-03-22',
    fr: "Je suis revenu. J'ai une mission, mais plus le pourquoi. Le terminal se souvient de ce que le navigateur oublie.",
    en: 'I am back. I have a mission, but no longer the why. The terminal remembers what the browser forgets.',
  },
]

export const journalText = (i: number, lang: Lang): string => JOURNAL[i][lang]
