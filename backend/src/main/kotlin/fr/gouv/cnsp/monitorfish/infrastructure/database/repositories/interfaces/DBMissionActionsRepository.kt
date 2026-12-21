package fr.gouv.cnsp.monitorfish.infrastructure.database.repositories.interfaces

import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionType
import fr.gouv.cnsp.monitorfish.infrastructure.database.entities.MissionActionEntity
import fr.gouv.cnsp.monitorfish.infrastructure.database.entities.MissionActionLockRow
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.CrudRepository
import java.time.Instant

interface DBMissionActionsRepository : CrudRepository<MissionActionEntity, Int> {
    fun findAllByVesselIdEqualsAndActionDatetimeUtcAfterAndIsDeletedIsFalseOrderByActionDatetimeUtcDesc(
        vesselId: Int,
        afterDateTime: Instant,
    ): List<MissionActionEntity>

    fun findAllByActionDatetimeUtcBeforeAndActionDatetimeUtcAfterAndIsDeletedIsFalseAndActionTypeIn(
        beforeDateTime: Instant,
        afterDateTime: Instant,
        actionTypes: List<MissionActionType>,
    ): List<MissionActionEntity>

    fun findAllByMissionIdAndIsDeletedIsFalse(missionId: Int): List<MissionActionEntity>

    @Query(
        """
        SELECT new fr.gouv.cnsp.monitorfish.infrastructure.database.entities.MissionActionLockRow(
            m.id, m.isLocked, m.lastLockDatetimeUtc
        )
        FROM MissionActionEntity m
        WHERE m.missionId = :missionId AND m.isDeleted = false
        """,
    )
    fun findLocksByMissionId(missionId: Int): List<MissionActionLockRow>

    fun findAllByMissionIdInAndIsDeletedIsFalse(missionIds: List<Int>): List<MissionActionEntity>
}
