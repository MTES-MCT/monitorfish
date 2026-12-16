package fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions

import fr.gouv.cnsp.monitorfish.config.UseCase
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionAction
import fr.gouv.cnsp.monitorfish.domain.exceptions.BackendUsageException
import fr.gouv.cnsp.monitorfish.domain.exceptions.CouldNotDeleteException
import fr.gouv.cnsp.monitorfish.domain.repositories.MissionActionsRepository

@UseCase
class DeleteMissionAction(
    private val missionActionsRepository: MissionActionsRepository,
) {
    @Throws(BackendUsageException::class, CouldNotDeleteException::class)
    fun execute(actionId: Int) {
        val targetedAction = findAction(actionId)
        targetedAction.verifyIsNotLocked()

        try {
            missionActionsRepository.save(targetedAction.copy(isDeleted = true))
        } catch (e: Throwable) {
            throw CouldNotDeleteException("Could not delete mission action with id $actionId: ${e.message}", e)
        }
    }

    private fun findAction(actionId: Int): MissionAction =
        try {
            missionActionsRepository.findById(actionId)
        } catch (e: Throwable) {
            throw CouldNotDeleteException("Could not find mission action with id $actionId: ${e.message}", e)
        }
}
