package fr.gouv.cnsp.monitorfish.infrastructure.database.entities

import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionLock
import java.time.Instant
import java.time.ZoneOffset

data class MissionActionLockRow(
    val id: Int,
    val isLocked: Boolean?,
    val lastLockDatetimeUtc: Instant?,
) {
    fun toMissionActionLock() =
        MissionActionLock(
            id = id,
            isLocked = isLocked ?: false,
            lastLockDatetimeUtc = lastLockDatetimeUtc?.atZone(ZoneOffset.UTC),
        )
}
