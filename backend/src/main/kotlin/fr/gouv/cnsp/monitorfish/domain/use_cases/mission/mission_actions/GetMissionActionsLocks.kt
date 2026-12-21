package fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions

import fr.gouv.cnsp.monitorfish.config.UseCase
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionLock
import fr.gouv.cnsp.monitorfish.domain.repositories.MissionActionsRepository

@UseCase
class GetMissionActionsLocks(
    private val missionActionsRepository: MissionActionsRepository,
) {
    fun execute(missionId: Int): List<MissionActionLock> = missionActionsRepository.findLocksByMissionId(missionId)
}
