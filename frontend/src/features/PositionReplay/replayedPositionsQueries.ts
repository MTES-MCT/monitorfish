import { selectPositionsDateTime } from '@features/PositionReplay/selectors'
import { selectAreAISVesselsFetched } from '@features/Vessel/hooks/useDisplayedAISVessels'
import { VesselFeature } from '@features/Vessel/types/vessel'
import { vesselApi } from '@features/Vessel/vesselApi'
import { customDayjs } from '@mtes-mct/monitor-ui'
import { createSelector } from '@reduxjs/toolkit'

import type { MainRootState } from '@store'

/** Reads the cached queries of the displayed VMS and AIS vessels: no request is added. */
function selectReplayedQueries(state: MainRootState) {
  const dateTime = selectPositionsDateTime(state)
  if (!dateTime) {
    return undefined
  }

  const vms = vesselApi.endpoints.getVesselsAtDateTime.select(dateTime)(state)
  const ais = selectAreAISVesselsFetched(state)
    ? vesselApi.endpoints.getAISVesselsAtDateTime.select(dateTime)(state)
    : undefined

  return { ais, dateTime, vms }
}

/** `undefined` until the vessels of the replayed date are fetched. */
const selectFetchedReplayedVessels = (state: MainRootState) => {
  const vms = selectReplayedQueries(state)?.vms

  return vms?.isSuccess ? vms.data : undefined
}

/**
 * The vessel track is not a criterion: it goes further back in time than the replayed positions,
 * so it may be displayed without any vessel at its end.
 */
export const selectIsSelectedVesselWithoutReplayedPosition = createSelector(
  [selectFetchedReplayedVessels, (state: MainRootState) => state.vessel.selectedVesselIdentity],
  (replayedVessels, selectedVesselIdentity): boolean => {
    if (!replayedVessels || !selectedVesselIdentity) {
      return false
    }

    const selectedVesselFeatureId = VesselFeature.getVesselFeatureId(selectedVesselIdentity)

    return !replayedVessels.some(vessel => vessel.vesselFeatureId === selectedVesselFeatureId)
  }
)

export const selectAreReplayedPositionsLoading = (state: MainRootState): boolean => {
  const queries = selectReplayedQueries(state)

  return !!queries && (queries.vms.isLoading || !!queries.ais?.isLoading)
}

export const selectHaveReplayedPositionsFailed = (state: MainRootState): boolean => {
  const queries = selectReplayedQueries(state)

  return !!queries && queries.vms.isError
}

export const selectReplayedPositionsErrorMessage = (state: MainRootState): string | undefined => {
  const queries = selectReplayedQueries(state)
  if (!queries || selectAreReplayedPositionsLoading(state)) {
    return undefined
  }

  if (selectHaveReplayedPositionsFailed(state)) {
    return 'Les positions n’ont pas pu être récupérées.'
  }

  if (queries.vms.data?.length !== 0) {
    return undefined
  }

  return `Aucune position VMS le ${customDayjs(queries.dateTime).utc().format('DD/MM/YYYY à HH:mm')} UTC.`
}
