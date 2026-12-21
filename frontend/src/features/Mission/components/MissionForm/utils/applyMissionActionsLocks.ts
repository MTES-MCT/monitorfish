import type { MissionActionFormValues } from '../types'
import type { MissionAction } from '@features/Mission/missionAction.types'

/**
 * Returns `undefined` when no action changed its lock state, so callers can skip re-rendering the form.
 */
export function applyMissionActionsLocks(
  actionsFormValues: MissionActionFormValues[],
  locks: MissionAction.MissionActionLock[]
): { changedIndexes: number[]; nextActionsFormValues: MissionActionFormValues[] } | undefined {
  const locksById = new Map(locks.map(lock => [lock.id, lock]))
  const changedIndexes: number[] = []

  const nextActionsFormValues = actionsFormValues.map((actionFormValues, index) => {
    const lock = actionFormValues.id !== undefined ? locksById.get(actionFormValues.id) : undefined
    if (!lock) {
      return actionFormValues
    }

    const lastLockDatetimeUtc = lock.lastLockDatetimeUtc ?? undefined
    if (
      !!actionFormValues.isLocked === lock.isLocked &&
      (actionFormValues.lastLockDatetimeUtc ?? undefined) === lastLockDatetimeUtc
    ) {
      return actionFormValues
    }

    changedIndexes.push(index)

    return { ...actionFormValues, isLocked: lock.isLocked, lastLockDatetimeUtc }
  })

  return changedIndexes.length > 0 ? { changedIndexes, nextActionsFormValues } : undefined
}
