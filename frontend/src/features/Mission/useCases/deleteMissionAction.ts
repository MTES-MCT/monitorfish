import { portApi } from '@api/port'
import { missionFormActions } from '@features/Mission/components/MissionForm/slice'
import { initMissionGeometry } from '@features/Mission/components/MissionForm/useCases/initMissionGeometry'
import { updateMissionGeometry } from '@features/Mission/components/MissionForm/useCases/updateMissionGeometry'
import { validateMissionForms } from '@features/Mission/components/MissionForm/utils/validateMissionForms'
import { EnvMissionAction } from '@features/Mission/envMissionAction.types'
import { missionActionApi } from '@features/Mission/missionActionApi'
import { monitorfishMissionApi } from '@features/Mission/monitorfishMissionApi'
import { getMissionActionErrorMessage } from '@features/Mission/useCases/getMissionActionErrorMessage'
import { addSideWindowErrorBanner } from '@features/SideWindow/useCases/addSideWindowErrorBanner'
import { logSoftError } from '@utils/logSoftError'

import { MissionAction } from '../missionAction.types'

import type { MissionActionFormValues } from '@features/Mission/components/MissionForm/types'
import type { MainAppThunk } from '@store'

export const deleteMissionAction =
  (
    actionsFormValues: MissionActionFormValues[],
    actionIndex: number,
    isAutoSaveEnabled: boolean,
    isGeometryComputedFromControls: boolean
  ): MainAppThunk<Promise<MissionActionFormValues[]>> =>
  async (dispatch, getState) => {
    const mainFormValuesFromDraft = getState().missionForm.draft?.mainFormValues
    const deletedAction = actionsFormValues.find((_, index) => index === actionIndex)
    const nextActionsFormValues = actionsFormValues.filter((_, index) => index !== actionIndex)

    if (!isAutoSaveEnabled) {
      dispatch(missionFormActions.setIsDraftDirty(true))

      return nextActionsFormValues
    }

    if (!deletedAction?.id) {
      initIsDraftDirty()

      return nextActionsFormValues
    }

    try {
      await dispatch(missionActionApi.endpoints.deleteMissionAction.initiate(deletedAction.id)).unwrap()
    } catch (err) {
      logSoftError({
        callback: () =>
          dispatch(
            addSideWindowErrorBanner(getMissionActionErrorMessage(err, "Nous n'avons pas pu supprimer l'action."))
          ),
        message: '`deleteMissionAction()` failed.',
        originalError: err
      })

      return actionsFormValues
    }
    initIsDraftDirty()

    const nextControlActionsWithGeometry = nextActionsFormValues
      .filter(
        missionAction =>
          missionAction.actionType === MissionAction.MissionActionType.AIR_CONTROL ||
          missionAction.actionType === MissionAction.MissionActionType.LAND_CONTROL ||
          missionAction.actionType === MissionAction.MissionActionType.SEA_CONTROL
      )
      .filter(missionAction => !!missionAction.portLocode || (missionAction.latitude && missionAction.longitude))
      .sort((a, b) =>
        a.actionDatetimeUtc && b.actionDatetimeUtc && a.actionDatetimeUtc < b.actionDatetimeUtc ? 1 : -1
      )

    if (nextControlActionsWithGeometry.length === 0) {
      await initMissionGeometry(dispatch)(isGeometryComputedFromControls)
    } else {
      const { data: ports } = await dispatch(portApi.endpoints.getPorts.initiate())
      const missionId = getState().missionForm.draft?.mainFormValues?.id
      const { actions, envActions } = await getMissionActions(missionId)

      await updateMissionGeometry(
        dispatch,
        ports,
        envActions,
        actions
      )(isGeometryComputedFromControls, nextControlActionsWithGeometry[0])
    }

    return nextActionsFormValues

    /** Functions */

    function initIsDraftDirty() {
      if (mainFormValuesFromDraft) {
        const [areFormsValid] = validateMissionForms(mainFormValuesFromDraft, actionsFormValues, false, dispatch)
        if (areFormsValid) {
          dispatch(missionFormActions.setIsDraftDirty(false))
        }
      }
    }

    async function getMissionActions(missionId: number | undefined): Promise<{
      actions: MissionAction.MissionAction[]
      envActions: EnvMissionAction.MissionAction[]
    }> {
      if (!missionId) {
        return {
          actions: [],
          envActions: []
        }
      }

      const { data: mission } = await dispatch(monitorfishMissionApi.endpoints.getMission.initiate(missionId))

      return {
        actions: mission?.actions ?? [],
        envActions: mission?.envActions ?? []
      }
    }
  }
