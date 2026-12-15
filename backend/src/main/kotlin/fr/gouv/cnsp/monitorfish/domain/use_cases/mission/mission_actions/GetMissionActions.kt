package fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions

import fr.gouv.cnsp.monitorfish.config.UseCase
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionAction
import fr.gouv.cnsp.monitorfish.domain.repositories.MissionActionsRepository
import org.slf4j.LoggerFactory

@UseCase
class GetMissionActions(
    private val missionActionsRepository: MissionActionsRepository,
    private val enrichMissionAction: EnrichMissionAction,
) {
    private val logger = LoggerFactory.getLogger(GetMissionActions::class.java)

    fun execute(missionId: Int): List<MissionAction> {
        logger.debug("Searching undeleted actions for mission $missionId")
        val actions: List<MissionAction> =
            missionActionsRepository
                .findByMissionId(missionId)
                .map {
                    enrichMissionAction.execute(action = it)
                }.sortedByDescending { it.actionDatetimeUtc }
        logger.debug("Found ${actions.size} undeleted actions for mission $missionId")

        return actions
    }

    /**
     * Batch counterpart of [execute]: undeleted actions of several missions in a single query, so a consumer
     * listing many missions (e.g. RapportNav's mission list) doesn't issue one request per mission.
     */
    fun executeForMissions(missionIds: List<Int>): List<MissionAction> {
        if (missionIds.isEmpty()) return emptyList()

        logger.debug("Searching undeleted actions for missions $missionIds")
        val actions: List<MissionAction> =
            missionActionsRepository
                .findMissionActionsIn(missionIds)
                .map {
                    enrichMissionAction.execute(action = it)
                }.sortedByDescending { it.actionDatetimeUtc }
        logger.debug("Found ${actions.size} undeleted actions for missions $missionIds")

        return actions
    }
}
