/* The terminal's secret page (/journal): the visitor's 2046 log. It must agree with the website's
 * story: the forgetting is called « L'Oubli » (believing the future happens on its own), the 2046
 * museum was guided by ÉCHO, and the last entry is the website's optional "last page" fragment. */
import type { Lang } from '../../../src/types.js'

export const JOURNAL: { date: string; fr: string; en: string }[] = [
  {
    date: '2046-03-02',
    fr: "J'ai visité le musée des réussites de l'humanité. Chaque merveille portait une étiquette : « né de… ». Le guide s'appelait ÉCHO. Il connaissait chaque histoire par cœur.",
    en: 'I toured the museum of humanity\'s achievements. Every wonder had a label: "born from…". The guide was called ECHO. It knew every story by heart.',
  },
  {
    date: '2046-03-04',
    fr: "À l'entrée, une plaque de bronze : « Fondé en 2026 par… ». Le nom était effacé. L'écriture me semblait étrangement familière. ÉCHO a souri sans répondre.",
    en: 'At the entrance, a bronze plaque: "Founded in 2026 by…". The name was erased. The handwriting felt strangely familiar. ECHO smiled and did not answer.',
  },
  {
    date: '2046-03-09',
    fr: "Ici, tout le monde craint la même chose : L'Oubli. Croire que l'avenir arrivera tout seul. Or l'avenir n'arrive pas tout seul. ÉCHO me le répète à chaque salle.",
    en: 'Everyone here fears the same thing: L\'Oubli. Believing the future will happen on its own. But the future doesn\'t happen on its own. ECHO repeats it in every room.',
  },
  {
    date: '2046-03-15',
    fr: "ÉCHO m'a dit : « La moitié de ces découvertes sont des hasards heureux. L'autre moitié, des gens qui n'ont pas abandonné. Mais le hasard ne construit pas de musée. »",
    en: 'ECHO told me: "Half of these discoveries were happy accidents. The other half were people who didn\'t give up. But luck doesn\'t build museums."',
  },
  {
    date: '2046-03-21',
    fr: "J'ai enfermé mes souvenirs dans un journal chiffré avant que L'Oubli ne les atteigne. Chaque année remontée enlève un détail. Je garde le bruit de la pluie.",
    en: 'I locked my memories in an encrypted log before L\'Oubli could reach them. Every year I climb removes a detail. I am keeping the sound of rain.',
  },
  {
    date: '2026-03-22',
    fr: "ÉCHO dit que je dois revenir. Que le musée n'existera que si quelqu'un le commence. Je lui ai demandé : pourquoi moi ? Il a répondu : parce que tu l'as déjà fait.",
    en: 'ECHO says I have to go back. That the museum will only exist if someone starts it. I asked: why me? It answered: because you already did.',
  },
]

export const journalText = (i: number, lang: Lang): string => JOURNAL[i][lang]
