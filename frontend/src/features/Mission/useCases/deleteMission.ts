import { MISSION_WITH_LOCKED_ACTION_MESSAGE } from '@features/Mission/components/MissionForm/constants'
import { monitorenvMissionApi } from '@features/Mission/monitorenvMissionApi'
import { hasLockedAction } from '@features/Mission/useCases/hasLockedAction'
import { SideWindowMenuKey } from '@features/SideWindow/constants'
import { addSideWindowErrorBanner } from '@features/SideWindow/useCases/addSideWindowErrorBanner'
import { openSideWindowPath } from '@features/SideWindow/useCases/openSideWindowPath'
import { assertNotNullish } from '@utils/assertNotNullish'
import { logSoftError } from '@utils/logSoftError'

import type { MainAppThunk } from '@store'

export const deleteMission =
  (missionId: number | undefined): MainAppThunk<Promise<boolean>> =>
  async dispatch => {
    assertNotNullish(missionId)

    try {
      if (await dispatch(hasLockedAction(missionId))) {
        dispatch(addSideWindowErrorBanner(MISSION_WITH_LOCKED_ACTION_MESSAGE))

        return false
      }

      await dispatch(monitorenvMissionApi.endpoints.deleteMission.initiate(missionId)).unwrap()
      dispatch(openSideWindowPath({ menu: SideWindowMenuKey.MISSION_LIST }))

      return true
    } catch (error: any) {
      logSoftError({
        callback: () => dispatch(addSideWindowErrorBanner(error.userMessage)),
        message: '`delete()` failed.',
        originalError: error
      })

      return false
    }
  }
