import { RTK_FORCE_REFETCH_QUERY_OPTIONS } from '@api/constants'
import { monitorfishMissionApi } from '@features/Mission/monitorfishMissionApi'

import type { MainAppThunk } from '@store'

/** Always refetches the mission, as the control unit may have locked a control since the form was opened. */
export const hasLockedAction =
  (missionId: number): MainAppThunk<Promise<boolean>> =>
  async dispatch => {
    const { actions } = await dispatch(
      monitorfishMissionApi.endpoints.getMission.initiate(missionId, RTK_FORCE_REFETCH_QUERY_OPTIONS)
    ).unwrap()

    return actions.some(action => !!action.isLocked)
  }
