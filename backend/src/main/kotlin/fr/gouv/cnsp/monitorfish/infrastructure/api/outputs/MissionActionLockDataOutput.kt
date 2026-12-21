package fr.gouv.cnsp.monitorfish.infrastructure.api.outputs

import com.fasterxml.jackson.annotation.JsonInclude
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionLock
import java.time.ZonedDateTime

@JsonInclude(JsonInclude.Include.NON_NULL)
data class MissionActionLockDataOutput(
    val id: Int,
    val isLocked: Boolean,
    val lastLockDatetimeUtc: ZonedDateTime?,
) {
    companion object {
        fun fromMissionActionLock(missionActionLock: MissionActionLock) =
            MissionActionLockDataOutput(
                id = missionActionLock.id,
                isLocked = missionActionLock.isLocked,
                lastLockDatetimeUtc = missionActionLock.lastLockDatetimeUtc,
            )
    }
}
