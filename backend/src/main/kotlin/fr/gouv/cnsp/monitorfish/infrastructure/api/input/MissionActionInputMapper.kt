package fr.gouv.cnsp.monitorfish.infrastructure.api.input

import com.fasterxml.jackson.databind.ObjectMapper
import fr.gouv.cnsp.monitorfish.domain.entities.gear.GearControlType
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GearControl
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionAction
import fr.gouv.cnsp.monitorfish.domain.repositories.GearRepository
import org.springframework.stereotype.Component

/**
 * Maps mission action input DTOs to domain entities, reading each gear's control type from the gear
 * referential instead of trusting the client payload.
 */
@Component
class MissionActionInputMapper(
    private val gearRepository: GearRepository,
    private val mapper: ObjectMapper,
) {
    fun toMissionAction(input: AddMissionActionDataInput): MissionAction = input.toMissionAction(::toGearControl)

    fun toGearControl(input: GearControlDataInput): GearControl {
        // `findByCode` throws `CodeNotFoundException` when the payload references an unknown gear
        // code. This is a client error, but it's currently left unhandled and would surface as a
        // 500, so it should be caught here and rethrown as a `BackendUsageException` (4xx) instead.
        val gear = gearRepository.findByCode(input.gearCode)
        return input.toGearControl(gear.controlType ?: GearControlType.GENERIC, mapper)
    }
}
