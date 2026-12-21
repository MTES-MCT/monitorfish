import { describe, expect, it } from '@jest/globals'

import { MissionAction } from '../../../../missionAction.types'
import { getMissionActionFormInitialValues } from '../../ActionList/utils'
import { applyMissionActionsLocks } from '../applyMissionActionsLocks'

import type { MissionActionFormValues } from '../../types'

const LOCK_DATE = '2023-01-02T10:00:00Z'

function getAction(id: number | undefined, isLocked?: boolean, lastLockDatetimeUtc?: string): MissionActionFormValues {
  return {
    ...getMissionActionFormInitialValues(MissionAction.MissionActionType.SEA_CONTROL),
    id,
    isLocked,
    lastLockDatetimeUtc
  }
}

describe('applyMissionActionsLocks()', () => {
  it('Should return undefined When no lock changed', () => {
    const actions = [getAction(1, true, LOCK_DATE), getAction(2), getAction(undefined)]

    const result = applyMissionActionsLocks(actions, [
      { id: 1, isLocked: true, lastLockDatetimeUtc: LOCK_DATE },
      { id: 2, isLocked: false, lastLockDatetimeUtc: undefined }
    ])

    expect(result).toBeUndefined()
  })

  it('Should patch the lock state of the changed actions only', () => {
    const actions = [getAction(1), getAction(2, true, LOCK_DATE), getAction(3), getAction(undefined)]

    const result = applyMissionActionsLocks(actions, [
      { id: 1, isLocked: true, lastLockDatetimeUtc: LOCK_DATE },
      { id: 2, isLocked: false, lastLockDatetimeUtc: LOCK_DATE },
      { id: 3, isLocked: false, lastLockDatetimeUtc: undefined }
    ])

    expect(result?.changedIndexes).toEqual([0, 1])
    expect(result?.nextActionsFormValues[0]).toMatchObject({ isLocked: true, lastLockDatetimeUtc: LOCK_DATE })
    expect(result?.nextActionsFormValues[1]).toMatchObject({ isLocked: false, lastLockDatetimeUtc: LOCK_DATE })
    expect(result?.nextActionsFormValues[2]).toBe(actions[2])
    expect(result?.nextActionsFormValues[3]).toBe(actions[3])
  })
})
