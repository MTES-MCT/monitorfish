package fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions

import fr.gouv.cnsp.monitorfish.config.DatabaseProperties
import fr.gouv.cnsp.monitorfish.config.UseCase
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionAction
import fr.gouv.cnsp.monitorfish.domain.repositories.MissionActionsRepository
import org.slf4j.LoggerFactory

@UseCase
class GetMissionActions(
    private val missionActionsRepository: MissionActionsRepository,
    private val enrichMissionAction: EnrichMissionAction,
    private val databaseProperties: DatabaseProperties,
) {
    private val logger = LoggerFactory.getLogger(GetMissionActions::class.java)

    fun execute(missionId: Int): List<MissionAction> {
        logger.debug("Searching undeleted actions for mission $missionId")
        val actions = enrichAndSort(missionActionsRepository.findByMissionId(missionId))
        logger.debug("Found ${actions.size} undeleted actions for mission $missionId")

        return actions
    }

    /**
     * Batch counterpart of [execute]: undeleted actions of several missions, queried by chunks of
     * `missionsActionsChunkSize`, so a consumer listing many missions (e.g. RapportNav's mission list) doesn't issue
     * one request per mission.
     */
    fun executeForMissions(missionIds: List<Int>): List<MissionAction> {
        val actions =
            missionIds
                .distinct()
                .chunked(databaseProperties.missionsActionsChunkSize)
                .flatMap { missionActionsRepository.findMissionActionsIn(it) }
        logger.debug("Found ${actions.size} undeleted actions for ${missionIds.size} missions")

        return enrichAndSort(actions)
    }

    private fun enrichAndSort(actions: List<MissionAction>): List<MissionAction> =
        actions
            .map { enrichMissionAction.execute(action = it) }
            .sortedByDescending { it.actionDatetimeUtc }
}
