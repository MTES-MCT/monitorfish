import { REPLAYED_TRACK_DEPTH_IN_HOURS } from '@features/PositionReplay/constants'

import type { Step } from 'react-joyride'

export const VESSEL_CLICK_STEP_INDEX = 3

const TRACK_DEPTH_BUTTON_SELECTOR = '[data-cy="vessel-track-depth-selection"]'
const STABLE_POSITION_TIMEOUT_IN_MS = 3000

/**
 * The spotlight is placed once, when the step is shown: a target still sliding in
 * (as the vessel sidebar action buttons do when the sidebar opens) would be spotlighted mid-way.
 */
function waitForStablePosition(selector: string): Promise<void> {
  return new Promise(resolve => {
    const startedAt = Date.now()
    let lastRect: DOMRect | undefined

    const check = () => {
      const rect = document.querySelector(selector)?.getBoundingClientRect()
      const isStable =
        !!rect && !!lastRect && rect.x === lastRect.x && rect.y === lastRect.y && rect.width === lastRect.width
      if (isStable || Date.now() - startedAt > STABLE_POSITION_TIMEOUT_IN_MS) {
        resolve()

        return
      }

      lastRect = rect
      setTimeout(check, 100)
    }

    check()
  })
}

function findFishingTripOrNoTripMessage() {
  return (
    document.querySelector<HTMLElement>('[data-cy="vessel-fishing-trip-number"]') ??
    document.querySelector<HTMLElement>('[data-cy="vessel-fishing"]')
  )
}

export function getSteps(openFishingTab: () => Promise<void>): Step[] {
  return [
    {
      content: 'Ce bouton affiche les positions des navires à une date et une heure passées.',
      placement: 'left',
      target: '[data-cy="position-replay-map-button"]',
      title: 'Rejeu des positions'
    },
    {
      content:
        'Choisissez la date et l’heure rejouées (en UTC), ou utilisez les flèches pour reculer ou avancer d’un jour ou d’une heure. Au clavier : ← et → pour une heure, Maj + ← et Maj + → pour un jour.',
      placement: 'bottom',
      target: '[data-cy="position-replay-fields"]',
      title: 'Naviguer dans le temps'
    },
    {
      content: 'Revenez aux positions actuelles à tout moment. Le bouton « Aide » relance cette présentation.',
      placement: 'bottom-end',
      target: '[data-cy="position-replay-banner-actions"]',
      title: 'Quitter le rejeu'
    },
    {
      buttons: ['back', 'skip'],
      content: 'Cliquez sur un navire de la carte, ou recherchez-le, pour ouvrir sa fiche.',
      // The vessel search input must stay focusable
      disableFocusTrap: true,
      hideOverlay: true,
      placement: 'center',
      target: 'body',
      title: 'Consulter une fiche navire'
    },
    {
      before: () => waitForStablePosition(TRACK_DEPTH_BUTTON_SELECTOR),
      content: `La piste affichée couvre les ${REPLAYED_TRACK_DEPTH_IN_HOURS} heures qui précèdent la date rejouée. Vous pouvez la modifier depuis ce bouton.`,
      placement: 'left',
      target: TRACK_DEPTH_BUTTON_SELECTOR,
      title: `Piste des ${REPLAYED_TRACK_DEPTH_IN_HOURS} dernières heures`
    },
    {
      before: openFishingTab,
      content:
        'L’onglet Pêche affiche la marée en cours à la date rejouée : ses messages JPE (DEP, FAR…) correspondent à la piste affichée.',
      placement: 'left',
      target: findFishingTripOrNoTripMessage,
      title: 'Marée à la date rejouée'
    }
  ]
}
