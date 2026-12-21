import { addMainWindowBanner } from '@features/MainWindow/useCases/addMainWindowBanner'
import { selectAreReplayedPositionsLoading } from '@features/PositionReplay/replayedPositionsQueries'
import { selectIsPositionReplayActive } from '@features/PositionReplay/selectors'
import { useDisplayedVessels } from '@features/Vessel/hooks/useDisplayedVessels'
import { VesselFeature } from '@features/Vessel/types/vessel'
import { saveActiveVesselsAndDisplayLastPositions } from '@features/Vessel/useCases/saveActiveVesselsAndDisplayLastPositions'
import { useMainAppDispatch } from '@hooks/useMainAppDispatch'
import { useMainAppSelector } from '@hooks/useMainAppSelector'
import { FulfillingBouncingCircleLoader, Level, THEME } from '@mtes-mct/monitor-ui'
import { useEffect, useState } from 'react'
import styled from 'styled-components'

import { MapComponent } from '../../commonStyles/MapComponent'
import VesselSVG from '../../icons/Icone_navire.svg?react'

export function VesselLoader() {
  const dispatch = useMainAppDispatch()

  const loadingPositions = useMainAppSelector(state => state.vessel.loadingPositions)
  const areReplayedPositionsLoading = useMainAppSelector(selectAreReplayedPositionsLoading)
  const isPositionReplayActive = useMainAppSelector(selectIsPositionReplayActive)
  const selectedBaseLayer = useMainAppSelector(state => state.map.selectedBaseLayer)
  const updateLoaderColor = VesselFeature.iconIsLight(selectedBaseLayer) ? THEME.color.white : THEME.color.charcoal
  const { data: vessels, error, isError, isFetching } = useDisplayedVessels()

  const [isAppLoaded, setIsAppLoaded] = useState(false)

  useEffect(() => {
    if (isError || !vessels) {
      // While replaying, the error is displayed under the replay banner, with a retry button
      if (error && !isPositionReplayActive) {
        dispatch(
          addMainWindowBanner({
            children: (error as Error).message,
            closingDelay: 6000,
            isClosable: true,
            isFixed: true,
            level: Level.ERROR,
            withAutomaticClosing: true
          })
        )
      }

      return
    }

    dispatch(saveActiveVesselsAndDisplayLastPositions(vessels))
  }, [dispatch, vessels, isError, error, isPositionReplayActive])

  useEffect(() => {
    if (vessels && !isAppLoaded) {
      setIsAppLoaded(true)
    }
  }, [vessels, isAppLoaded])

  return (
    <>
      {!isAppLoaded && (
        <FirstLoadWrapper data-cy="first-loader">
          <FulfillingBouncingCircleLoader className="update-vessels" />
          <BigVessel />
        </FirstLoadWrapper>
      )}
      {(isFetching || !!loadingPositions || areReplayedPositionsLoading) && isAppLoaded && (
        <UpdateWrapper>
          <FulfillingBouncingCircleLoader className="update-vessels" color={updateLoaderColor} size={30} />
          <VesselIcon $color={updateLoaderColor} />
        </UpdateWrapper>
      )}
    </>
  )
}

const VesselIcon = styled(VesselSVG)<{
  $color: string
}>`
  position: absolute;
  top: 2px;
  left: 8px;
  width: 16px;

  path {
    fill: ${p => p.$color};
    stroke: ${p => p.$color};
  }
`

const BigVessel = styled(VesselSVG)`
  position: absolute;
  top: 36px;
  left: 41px;
  width: 22px;
  transform: scale(2);
`

const UpdateWrapper = styled(MapComponent)`
  position: relative;
  width: 30px;
  align-self: center;
  flex-shrink: 0;
  /* 16px with the gap of the top bar */
  margin-right: 13px;
`

const FirstLoadWrapper = styled(MapComponent)`
  position: fixed;
  top: 30%;
  left: 50%;
  transform: translate(-50%, -50%);
`
