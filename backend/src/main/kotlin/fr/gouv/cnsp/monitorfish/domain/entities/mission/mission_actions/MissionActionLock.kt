package fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions

import java.time.ZonedDateTime

data class MissionActionLock(
    val id: Int,
    val isLocked: Boolean,
    val lastLockDatetimeUtc: ZonedDateTime?,
)
