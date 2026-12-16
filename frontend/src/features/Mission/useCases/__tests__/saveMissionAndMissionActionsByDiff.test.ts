import { MissionAction } from '@features/Mission/missionAction.types'
import { missionActionApi } from '@features/Mission/missionActionApi'
import { saveMissionAndMissionActionsByDiff } from '@features/Mission/useCases/saveMissionAndMissionActionsByDiff'
import { beforeEach, describe, expect, it } from '@jest/globals'

import type { MissionActionFormValues } from '@features/Mission/components/MissionForm/types'

jest.mock('@features/Mission/missionActionApi', () => ({
  missionActionApi: {
    endpoints: {
      createMissionAction: { initiate: jest.fn() },
      deleteMissionAction: { initiate: jest.fn() },
      updateMissionAction: { initiate: jest.fn() }
    }
  }
}))
jest.mock('@features/Mission/monitorfishMissionApi', () => ({
  monitorfishMissionApi: {
    endpoints: {
      getMission: { initiate: () => ({ unwrap: () => Promise.resolve({ actions: [{ id: 1 }, { id: 2 }] }) }) }
    }
  }
}))
jest.mock('@features/Mission/useCases/saveMission', () => ({ saveMission: () => Promise.resolve({ id: 35 }) }))
jest.mock('@features/SideWindow/useCases/addSideWindowBanner', () => ({ addSideWindowBanner: jest.fn() }))
jest.mock('@utils/logSoftError', () => ({ logSoftError: jest.fn() }))

const deleteMissionActionMock = missionActionApi.endpoints.deleteMissionAction.initiate as jest.Mock
const updateMissionActionMock = missionActionApi.endpoints.updateMissionAction.initiate as jest.Mock

const dispatch = jest.fn(action => (typeof action === 'function' ? action(dispatch) : action)) as any

function getActionFormValues(id: number, isLocked: boolean): MissionActionFormValues {
  return {
    actionDatetimeUtc: '2026-08-26T06:53:00Z',
    actionType: MissionAction.MissionActionType.SEA_CONTROL,
    id,
    isLocked,
    isValid: true,
    vesselId: 5,
    vesselName: 'SOCRATE'
  }
}

describe('saveMissionAndMissionActionsByDiff()', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    updateMissionActionMock.mockReturnValue({ unwrap: () => Promise.resolve() })
  })

  it('Should neither update nor delete a locked action', async () => {
    // When
    await saveMissionAndMissionActionsByDiff(
      {} as any,
      [getActionFormValues(1, true), getActionFormValues(2, false)],
      35
    )(dispatch, jest.fn() as any, undefined)

    // Then
    expect(updateMissionActionMock).toHaveBeenCalledTimes(1)
    expect(updateMissionActionMock).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }))
    expect(deleteMissionActionMock).not.toHaveBeenCalled()
  })
})
