import { RTK_FORCE_REFETCH_QUERY_OPTIONS } from '@api/constants'
import { missionFormActions } from '@features/Mission/components/MissionForm/slice'
import { getMissionActionsToCreateUpdateOrDelete } from '@features/Mission/components/MissionForm/utils'
import { MissionAction } from '@features/Mission/missionAction.types'
import { missionActionApi } from '@features/Mission/missionActionApi'
import { monitorfishMissionApi } from '@features/Mission/monitorfishMissionApi'
import { getMissionActionErrorMessage } from '@features/Mission/useCases/getMissionActionErrorMessage'
import { saveMission } from '@features/Mission/useCases/saveMission'
import { addSideWindowErrorBanner } from '@features/SideWindow/useCases/addSideWindowErrorBanner'
import { assertNotNullish } from '@utils/assertNotNullish'
import { logSoftError } from '@utils/logSoftError'

import type { MissionActionFormValues, MissionMainFormValues } from '@features/Mission/components/MissionForm/types'
import type { MainAppThunk } from '@store'

import MissionActionType = MissionAction.MissionActionType

export const saveMissionAndMissionActionsByDiff =
  (
    nextMainFormValues: MissionMainFormValues,
    actionsFormValues: MissionActionFormValues[],
    missionId: number | undefined
  ): MainAppThunk<Promise<MissionMainFormValues>> =>
  async dispatch => {
    try {
      const savedMission = await dispatch(saveMission(nextMainFormValues, missionId))

      assertNotNullish(savedMission.id)

      const currentMissionWithActions = await dispatch(
        monitorfishMissionApi.endpoints.getMission.initiate(savedMission.id, RTK_FORCE_REFETCH_QUERY_OPTIONS)
      ).unwrap()
      const { createdOrUpdatedMissionActions, deletedMissionActionIds } = getMissionActionsToCreateUpdateOrDelete(
        savedMission.id,
        actionsFormValues,
        currentMissionWithActions.actions
      )

      await Promise.all([
        ...deletedMissionActionIds.map(async missionActionId => {
          await dispatch(missionActionApi.endpoints.deleteMissionAction.initiate(missionActionId)).unwrap()
        }),
        ...createdOrUpdatedMissionActions
          .filter(({ isLocked }) => !isLocked)
          .map(missionActionData => dispatch(saveMissionAction(missionActionData)))
      ])

      dispatch(missionFormActions.setIsDraftDirty(false))

      return savedMission
    } catch (err) {
      logSoftError({
        callback: () =>
          dispatch(
            addSideWindowErrorBanner(
              getMissionActionErrorMessage(err, "Une erreur est survenue pendant l'enregistrement de la mission.")
            )
          ),
        message: '`createOrUpdate()` failed.',
        originalError: err
      })

      return nextMainFormValues
    }
  }

const saveMissionAction =
  (missionActionData: MissionAction.MissionActionData): MainAppThunk<Promise<void>> =>
  async dispatch => {
    const missionActionDataWithExtraProps = {
      ...missionActionData,
      /**
       * The last haul control is only required for controls at sea or land
       */
      isLastHaul:
        missionActionData.actionType === MissionActionType.SEA_CONTROL ||
        missionActionData.actionType === MissionActionType.LAND_CONTROL
          ? missionActionData.isLastHaul
          : false
    }

    if (missionActionDataWithExtraProps.id === undefined) {
      await dispatch(missionActionApi.endpoints.createMissionAction.initiate(missionActionDataWithExtraProps)).unwrap()

      return
    }

    await dispatch(
      missionActionApi.endpoints.updateMissionAction.initiate({
        ...missionActionDataWithExtraProps,
        id: missionActionDataWithExtraProps.id,
        /**
         * This field is not used in the backend use-case, we add this property to
         * respect the MissionAction type (using `portName` when fetching missions actions).
         */
        portName: undefined
      })
    ).unwrap()
  }
