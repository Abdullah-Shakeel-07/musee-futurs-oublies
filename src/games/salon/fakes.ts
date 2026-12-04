/*
 * Cards of "Real or invented?": real museum exhibits + invented fakes.
 * Fakes come from POST /api/fakes (AI); if it is unavailable, 8 local fakes are used.
 */
import { EXHIBITS } from '../../data/exhibits'
import type { FakeExhibit, FakesResponse } from '../../lib/contracts'
import type { Lang, Room } from '../../types'

export interface SalonCard {
  id: string
  year: number
  room: Room
  icon: string
  title: string
  text: string
  isFake: boolean
  /** fake: why it is invented */
  tell?: string
  /** real: where to check it */
  source?: string
}

type L = { fr: string; en: string }
const LOCAL: { id: string; year: number; room: Room; icon: string; title: L; text: L; tell: L }[] = [
  { id: 'fk-1', year: 2009, room: 'digital', icon: '📡', title: { fr: 'Le téléphone à hologramme de poche', en: 'The pocket hologram phone' }, text: { fr: 'En 2009, une start-up commercialise le premier téléphone projetant des hologrammes grandeur nature, vendu à 40 millions d’exemplaires en un an.', en: 'In 2009 a start-up launched the first phone projecting life-size holograms, selling 40 million units in a year.' }, tell: { fr: 'Aucune source : un chiffre énorme, rond, sans nom d’entreprise ni date précise. Trop spectaculaire pour passer inaperçu.', en: 'No source: a huge round figure, no company name, no precise date. Too spectacular to go unnoticed.' } },
  { id: 'fk-2', year: 2014, room: 'health', icon: '💊', title: { fr: 'Le vaccin universel contre le rhume', en: 'The universal cold vaccine' }, text: { fr: 'Un laboratoire annonce en 2014 un vaccin qui supprime définitivement tous les rhumes, avec 100 % d’efficacité.', en: 'In 2014 a lab announced a vaccine that permanently ends every cold, with 100% efficacy.' }, tell: { fr: '« 100 % » et « définitivement » : des promesses absolues. Les rhumes viennent de centaines de virus différents.', en: '“100%” and “permanently”: absolute promises. Colds come from hundreds of different viruses.' } },
  { id: 'fk-3', year: 2011, room: 'space', icon: '🛰️', title: { fr: 'La première ville sur la Lune', en: 'The first city on the Moon' }, text: { fr: 'En 2011, trois mille personnes s’installent dans la première ville lunaire permanente, Selene-1.', en: 'In 2011, three thousand people move into the first permanent lunar city, Selene-1.' }, tell: { fr: 'Aucun humain n’est retourné sur la Lune depuis 1972. Une telle ville aurait fait la une du monde entier.', en: 'No human has been back to the Moon since 1972. Such a city would have made headlines worldwide.' } },
  { id: 'fk-4', year: 2016, room: 'planet', icon: '🌳', title: { fr: 'La forêt qui pousse en une semaine', en: 'The forest that grows in a week' }, text: { fr: 'Des arbres génétiquement modifiés recouvrent 1 000 km² de désert en sept jours, sans eau.', en: 'Genetically modified trees cover 1,000 km² of desert in seven days, without water.' }, tell: { fr: 'Un arbre ne peut pas pousser sans eau, ni en sept jours. Quand un récit défie la physique, méfie-toi.', en: 'A tree cannot grow without water, nor in seven days. When a story defies physics, be suspicious.' } },
  { id: 'fk-5', year: 2013, room: 'society', icon: '🗳️', title: { fr: 'Le vote par la pensée', en: 'Voting by thought' }, text: { fr: 'En 2013, un pays entier élit son gouvernement grâce à des casques qui lisent l’intention de vote.', en: 'In 2013 a whole country elects its government using headsets that read voting intent.' }, tell: { fr: 'Le pays n’est pas nommé et la technologie n’existe pas : on ne sait pas lire une intention de vote dans le cerveau.', en: 'The country is not named and the technology does not exist: nobody can read a voting intent in the brain.' } },
  { id: 'fk-6', year: 2010, room: 'digital', icon: '🤖', title: { fr: 'L’IA qui écrit le code sans erreur', en: 'The AI that writes bug-free code' }, text: { fr: 'En 2010, un programme écrit des logiciels parfaits, sans aucun bug, pour toutes les entreprises du monde.', en: 'In 2010 a program writes perfect, bug-free software for every company in the world.' }, tell: { fr: '« Parfait » et « sans aucun bug » : un signe classique d’exagération. Aucun logiciel n’est garanti sans erreur.', en: '“Perfect” and “no bug at all”: a classic sign of exaggeration. No software is guaranteed error-free.' } },
  { id: 'fk-7', year: 2015, room: 'health', icon: '🧬', title: { fr: 'L’organe imprimé en dix minutes', en: 'The organ printed in ten minutes' }, text: { fr: 'Un hôpital imprime un cœur humain complet en dix minutes, greffé le jour même avec succès.', en: 'A hospital prints a complete human heart in ten minutes, transplanted successfully the same day.' }, tell: { fr: 'La bio-impression existe, mais elle est lente et expérimentale : un cœur complet greffé ainsi n’a jamais eu lieu.', en: 'Bioprinting exists, but it is slow and experimental: a complete heart transplanted this way has never happened.' } },
  { id: 'fk-8', year: 2012, room: 'planet', icon: '☁️', title: { fr: 'Le nuage qui fabrique la pluie à la demande', en: 'The cloud that makes rain on demand' }, text: { fr: 'En 2012, une machine déclenche la pluie à volonté au-dessus de n’importe quelle ville, sans effet secondaire.', en: 'In 2012 a machine triggers rain at will over any city, with no side effects.' }, tell: { fr: '« À volonté » et « sans effet secondaire » : le climat est bien trop complexe. Les vraies techniques sont limitées et incertaines.', en: '“At will” and “no side effects”: the climate is far too complex. Real techniques are limited and uncertain.' } },
]

/** First two sentences, so real and invented cards have a similar length. */
const brief = (t: string) => (t.match(/[^.!?]+[.!?]+/g) ?? [t]).slice(0, 2).join('').trim()

const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5)

export function localFakes(lang: Lang, count: number): FakesResponse {
  return {
    aiUsed: false,
    fakes: shuffle(LOCAL)
      .slice(0, count)
      .map((f) => ({ id: f.id, year: f.year, room: f.room, icon: f.icon, title: f.title[lang], text: f.text[lang], isFake: true, tell: f.tell[lang] })),
  }
}

/** Asks the backend for AI-invented fakes; falls back to the local ones on any failure. */
export async function loadFakes(lang: Lang, count: number): Promise<FakesResponse> {
  const ctrl = new AbortController()
  const timer = window.setTimeout(() => ctrl.abort(), 8000)
  try {
    const res = await fetch('/api/fakes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang, count }),
      signal: ctrl.signal,
    })
    if (!res.ok) throw new Error(String(res.status))
    const data = (await res.json()) as Partial<FakesResponse>
    const fakes = (Array.isArray(data.fakes) ? data.fakes : []).filter(
      (f): f is FakeExhibit => !!f && typeof f.title === 'string' && typeof f.text === 'string' && typeof f.tell === 'string',
    )
    if (!fakes.length) throw new Error('empty')
    return { fakes: fakes.slice(0, count).map((f, i) => ({ ...f, id: f.id || `ai-${i}`, isFake: true })), aiUsed: !!data.aiUsed }
  } catch {
    return localFakes(lang, count)
  } finally {
    window.clearTimeout(timer)
  }
}

/** Deals 5 cards: 2–3 fakes, the rest real past exhibits, shuffled. */
export function dealCards(lang: Lang, fakes: FakeExhibit[]): SalonCard[] {
  const k = Math.min(fakes.length, Math.random() < 0.5 ? 2 : 3)
  const real = shuffle(EXHIBITS.filter((e) => e.era === 'past' && e.source))
    .slice(0, 5 - k)
    .map<SalonCard>((e) => ({ id: e.id, year: e.year, room: e.room, icon: e.icon, title: e.title[lang], text: brief(e.text[lang]), isFake: false, source: e.source }))
  const fake = fakes.slice(0, k).map<SalonCard>((f) => ({ ...f, isFake: true }))
  return shuffle([...real, ...fake])
}
