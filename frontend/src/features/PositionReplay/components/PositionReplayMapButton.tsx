import { MapToolButton } from '@features/Map/components/MapButtons/shared/MapToolButton'
import { startPositionReplayOnboardingIfNeverDone } from '@features/PositionReplay/onboarding'
import { selectIsPositionReplayActive } from '@features/PositionReplay/selectors'
import { startPositionReplay } from '@features/PositionReplay/useCases/startPositionReplay'
import { useMainAppDispatch } from '@hooks/useMainAppDispatch'
import { useMainAppSelector } from '@hooks/useMainAppSelector'
import { trackEvent } from '@hooks/useTracking'
import { Icon } from '@mtes-mct/monitor-ui'

import { useIsSuperUser } from '../../../auth/hooks/useIsSuperUser'

/** The replay is quit from its banner only. */
export function PositionReplayMapButton() {
  const dispatch = useMainAppDispatch()
  const isActive = useMainAppSelector(selectIsPositionReplayActive)
  const isSuperUser = useIsSuperUser()

  const start = () => {
    if (isActive) {
      return
    }

    dispatch(startPositionReplay())
    dispatch(startPositionReplayOnboardingIfNeverDone())
    trackEvent({
      action: 'Lancement du rejeu des positions',
      category: 'POSITION_REPLAY',
      name: isSuperUser ? 'CNSP' : 'EXT'
    })
  }

  return (
    <MapToolButton
      data-cy="position-replay-map-button"
      Icon={Icon.History}
      isActive={isActive}
      onClick={start}
      title="Rejouer les positions à une date passée"
    />
  )
}
