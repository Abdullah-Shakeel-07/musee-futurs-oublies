/*
 * The visit's missions. To add one, append an entry here (and complete it from
 * anywhere with `useMuseumStore.getState().completeMission(id)`, or give it an
 * `auto` check that is evaluated against the store).
 */
import type { Localized } from '../types'

export interface MissionContext {
  vaultUnlocked: boolean
  /** Memory score per future exhibit */
  memory: Record<string, number>
}

export interface Mission {
  id: string
  title: Localized
  hint: Localized
  /** Completed automatically as soon as this returns true */
  auto?: (ctx: MissionContext) => boolean
}

export const RESTORE_TARGET = 5
export const RESTORE_LEVEL = 80
/** Completing this many missions also opens the exit portal */
export const MISSIONS_FOR_EXIT = 4

export const MISSIONS: Mission[] = [
  {
    id: 'vault',
    title: { fr: 'Ouvrir le coffre', en: 'Open the vault' },
    hint: { fr: 'Dans le hall d’accueil.', en: 'In the welcome lobby.' },
    auto: (c) => c.vaultUnlocked,
  },
  {
    id: 'restore',
    title: {
      fr: `Restaurer ${RESTORE_TARGET} souvenirs du futur`,
      en: `Restore ${RESTORE_TARGET} future memories`,
    },
    hint: {
      fr: `Amenez ${RESTORE_TARGET} expositions du futur à ${RESTORE_LEVEL} % ou plus.`,
      en: `Bring ${RESTORE_TARGET} future exhibits to ${RESTORE_LEVEL}% or more.`,
    },
    auto: (c) => Object.values(c.memory).filter((v) => v >= RESTORE_LEVEL).length >= RESTORE_TARGET,
  },
  {
    id: 'curator',
    title: { fr: 'Écouter le Conservateur', en: 'Talk to the Curator' },
    hint: { fr: 'Écoutez-le jusqu’au bout.', en: 'Listen to the end.' },
  },
  {
    id: 'wall',
    title: { fr: 'Briser le Mur de l’Oubli', en: 'Break the Wall of Forgetting' },
    hint: { fr: 'Bientôt disponible.', en: 'Coming soon.' },
  },
  {
    id: 'salon',
    title: { fr: 'Tenter sa chance au Salon', en: 'Try your luck at the Salon' },
    hint: { fr: 'Bientôt disponible.', en: 'Coming soon.' },
  },
  {
    id: 'terminal',
    title: { fr: 'Visiter le Terminal des Archives', en: 'Visit the Archive Terminal' },
    hint: { fr: 'Dans le grand hall.', en: 'In the main hall.' },
  },
]
