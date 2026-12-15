import { displayLogbookMessageOverlays } from '@features/Logbook/useCases/displayedLogbookOverlays/displayLogbookMessageOverlays'
import { getVesselLogbookAtDateTime } from '@features/Logbook/useCases/getVesselLogbookAtDateTime'
import { selectPositionsDateTime } from '@features/PositionReplay/selectors'
import { positionReplayActions } from '@features/PositionReplay/slice'
import { updateVesselTracks } from '@features/Vessel/useCases/updateVesselTracks'
import { vesselApi } from '@features/Vessel/vesselApi'

import type { MainAppThunk } from '@store'

/** The vessel tracks follow with the positions fetched at this date. */
export const setReplayedDateTime =
  (dateTime: string): MainAppThunk<Promise<void>> =>
  async (dispatch, getState) => {
    dispatch(positionReplayActions.setDateTime(dateTime))

    const positionsDateTime = selectPositionsDateTime(getState())
    // The positions of an already replayed date may be cached: no fetch will trigger the update of the tracks
    if (positionsDateTime && vesselApi.endpoints.getVesselsAtDateTime.select(positionsDateTime)(getState()).isSuccess) {
      dispatch(updateVesselTracks())
    }

    const { selectedVesselIdentity } = getState().vessel
    if (!positionsDateTime || !selectedVesselIdentity) {
      return
    }

    await dispatch(getVesselLogbookAtDateTime(selectedVesselIdentity, positionsDateTime))
    await dispatch(displayLogbookMessageOverlays())
  }
