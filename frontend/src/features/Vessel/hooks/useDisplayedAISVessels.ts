import { TWO_MINUTES } from '@constants/index'
import { useDisplayedQueryResult } from '@features/PositionReplay/hooks/useDisplayedQueryResult'
import { selectIsPositionReplayActive, selectPositionsDateTime } from '@features/PositionReplay/selectors'
import { IS_AIS_VESSELS_FEATURE_ENABLED } from '@features/Vessel/constants'
import { useGetAISVesselsAtDateTimeQuery, useGetAISVesselsQuery } from '@features/Vessel/vesselApi'
import { useMainAppSelector } from '@hooks/useMainAppSelector'
import { skipToken } from '@reduxjs/toolkit/query'

import type { VesselLocation } from '@features/Vessel/types/vessel'
import type { MainRootState } from '@store'

export const selectAreAISVesselsFetched = (state: MainRootState): boolean =>
  IS_AIS_VESSELS_FEATURE_ENABLED && state.displayedComponent.areAISVesselsDisplayed

export function useDisplayedAISVessels(vesselLocation: VesselLocation | undefined) {
  const areAISVesselsFetched = useMainAppSelector(selectAreAISVesselsFetched)
  const isPositionReplayActive = useMainAppSelector(selectIsPositionReplayActive)
  const replayedDateTime = useMainAppSelector(selectPositionsDateTime)

  const currentAISVesselsQueryResult = useGetAISVesselsQuery(vesselLocation, {
    pollingInterval: TWO_MINUTES,
    skip: !areAISVesselsFetched || isPositionReplayActive
  })
  const replayedAISVesselsQueryResult = useGetAISVesselsAtDateTimeQuery(replayedDateTime ?? skipToken, {
    skip: !areAISVesselsFetched || !isPositionReplayActive
  })

  return useDisplayedQueryResult(currentAISVesselsQueryResult, replayedAISVesselsQueryResult)
}
