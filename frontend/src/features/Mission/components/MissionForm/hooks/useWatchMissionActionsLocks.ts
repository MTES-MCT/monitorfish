import { THIRTY_SECONDS } from '@constants/index'
import { useGetMissionActionsLocksQuery } from '@features/Mission/missionActionApi'
import { skipToken } from '@reduxjs/toolkit/query'

/**
 * The control unit locks and unlocks its controls from RapportNav while the mission may be open here.
 */
export function useWatchMissionActionsLocks(missionId: number | undefined) {
  const { data: locks } = useGetMissionActionsLocksQuery(missionId ?? skipToken, { pollingInterval: THIRTY_SECONDS })

  return locks
}
