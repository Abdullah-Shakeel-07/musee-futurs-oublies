import type { Lang } from './types'
import { useMuseumStore } from './store/useMuseumStore'

const fr = {
  title: 'Le Musée des Futurs Oubliés',
  tagline: 'Vos souvenirs du futur s’effacent déjà. Le temps presse.',
  intro:
    'Vous avez tapé quelques mots dans une IA étrange, et le temps s’est replié : en un instant, vous voilà en 2046, face aux plus belles inventions de l’humanité. De retour en 2026, ces souvenirs du futur s’effacent déjà. Aidez-les à survivre avant qu’il ne soit trop tard.',
  skip: 'Aller au contenu',
  language: 'Langue',
  readableMode: 'Mode lisible',
  reducedMotion: 'Réduire les animations',
  memoryFuture: 'Futur mémorisé',
  saved: 'Le futur est sauvé !',
  savedSub: 'Grâce à vous, ces souvenirs ne s’effaceront pas.',
  filters: 'Filtrer par salle',
  all: 'Toutes',
  rooms: {
    health: 'Santé',
    space: 'Espace',
    planet: 'Planète',
    digital: 'Numérique',
    society: 'Humanité',
  },
  timeline: 'Frise chronologique 2006–2046',
  nowTitle: 'Vous êtes ici — 2026',
  nowSub: 'Au-delà de cette ligne, les souvenirs sont fragiles',
  empty: 'Aucune œuvre dans cette salle pour le moment.',
  past: 'Réel',
  future: 'Souvenir du futur',
  learnMore: 'En savoir plus',
  bornFrom: 'Né de :',
  memory: 'Mémoire',
  read: 'Lire',
  readLess: 'Réduire',
  listen: 'Écouter',
  stopListening: 'Arrêter',
  listenUnsupported: 'Lecture audio indisponible sur cet appareil',
  remember: 'Se souvenir',
  remembered: 'Souvenir restauré',
  quizQuestion: 'Quelle réussite du passé a rendu ce futur possible ?',
  quizWrong: (year: number) =>
    `Pas tout à fait. Relisez l’œuvre à l’origine de ce futur : indice, elle date de ${year}.`,
  restored: 'Souvenir restauré !',
  gained: (n: number) => `+${n} de mémoire`,
  close: 'Fermer',
  finalLine: 'Faites-nous rêver !',
  view2d: 'Vue 2D accessible',
  view3d: 'Visite 3D immersive',
  skipIntro: 'Passer',
  loading: 'Retour vers 2046…',
  sound: 'Ambiance sonore',
  hint3d:
    'Faites défiler ou ↑ ↓ pour avancer · ← → pour changer d’œuvre · Entrée pour ouvrir',
  timelineNav: 'Naviguer dans le temps',
  exhibitList: 'Œuvres du musée, dans l’ordre chronologique',
  yearIs: (y: number) => `Année ${y}`,
  welcome3d:
    'Bienvenue dans le musée en 3D. Faites défiler ou utilisez les flèches pour avancer dans le temps.',
  closeCard: 'Fermer la fiche',
  exhibitAria: (year: number, title: string, room: string, kind: string, mem: string) =>
    `${year}, ${title}, salle ${room}, ${kind}${mem}`,
  memoryAria: (n: number) => `, mémoire ${n} %`,
  footer: 'Code sous licence MIT · Contenus sous CC BY-SA 4.0 · Nuit de l’Info 2026',
}

const en: typeof fr = {
  title: 'The Museum of Forgotten Futures',
  tagline: 'Your memories of the future are already fading. Time is running out.',
  intro:
    'You typed a few words into a strange AI, and time folded in on itself: in an instant, you stood in 2046, facing humanity’s greatest inventions. Back in 2026, those memories of the future are already fading. Help them survive before it is too late.',
  skip: 'Skip to content',
  language: 'Language',
  readableMode: 'Readable mode',
  reducedMotion: 'Reduce motion',
  memoryFuture: 'Future remembered',
  saved: 'The future is saved!',
  savedSub: 'Thanks to you, these memories will not fade away.',
  filters: 'Filter by room',
  all: 'All',
  rooms: {
    health: 'Health',
    space: 'Space',
    planet: 'Planet',
    digital: 'Digital',
    society: 'Humanity',
  },
  timeline: 'Timeline 2006–2046',
  nowTitle: 'You are here — 2026',
  nowSub: 'Beyond this line, memories are fragile',
  empty: 'No exhibit in this room yet.',
  past: 'Real',
  future: 'Memory from the future',
  learnMore: 'Learn more',
  bornFrom: 'Born from:',
  memory: 'Memory',
  read: 'Read',
  readLess: 'Collapse',
  listen: 'Listen',
  stopListening: 'Stop',
  listenUnsupported: 'Audio playback is not available on this device',
  remember: 'Remember',
  remembered: 'Memory restored',
  quizQuestion: 'Which past achievement made this future possible?',
  quizWrong: (year: number) =>
    `Not quite. Reread the exhibit this future grew from: hint, it dates from ${year}.`,
  restored: 'Memory restored!',
  gained: (n: number) => `+${n} memory`,
  close: 'Close',
  finalLine: 'Make us dream!',
  view2d: 'Accessible 2D view',
  view3d: 'Immersive 3D visit',
  skipIntro: 'Skip',
  loading: 'Travelling to 2046…',
  sound: 'Ambient sound',
  hint3d: 'Scroll or ↑ ↓ to move · ← → to change exhibit · Enter to open',
  timelineNav: 'Travel through time',
  exhibitList: 'Museum exhibits, in chronological order',
  yearIs: (y: number) => `Year ${y}`,
  welcome3d:
    'Welcome to the 3D museum. Scroll or use the arrow keys to travel through time.',
  closeCard: 'Close card',
  exhibitAria: (year: number, title: string, room: string, kind: string, mem: string) =>
    `${year}, ${title}, ${room} room, ${kind}${mem}`,
  memoryAria: (n: number) => `, memory ${n}%`,
  footer: 'Code under MIT licence · Content under CC BY-SA 4.0 · Nuit de l’Info 2026',
}

export const STRINGS: Record<Lang, typeof fr> = { fr, en }
export type Strings = typeof fr

/** UI strings for the current language (French by default). */
export function useT(): Strings {
  return STRINGS[useMuseumStore((s) => s.language)]
}
