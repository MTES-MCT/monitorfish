package fr.gouv.cnsp.monitorfish.domain.repositories

import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionAction
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionLock
import java.time.ZonedDateTime

interface MissionActionsRepository {
    fun findById(id: Int): MissionAction

    fun findByMissionId(missionId: Int): List<MissionAction>

    fun findLocksByMissionId(missionId: Int): List<MissionActionLock>

    fun findVesselMissionActionsAfterDateTime(
        vesselId: Int,
        afterDateTime: ZonedDateTime,
    ): List<MissionAction>

    fun findSeaLandAndAirControlBetweenDates(
        beforeDateTime: ZonedDateTime,
        afterDateTime: ZonedDateTime,
    ): List<MissionAction>

    fun findMissionActionsIn(missionIds: List<Int>): List<MissionAction>

    fun save(missionAction: MissionAction): MissionAction
}
