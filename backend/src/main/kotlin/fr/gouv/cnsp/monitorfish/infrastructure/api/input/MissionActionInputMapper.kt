package fr.gouv.cnsp.monitorfish.infrastructure.api.input

import com.fasterxml.jackson.databind.ObjectMapper
import fr.gouv.cnsp.monitorfish.domain.entities.gear.GearControlType
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GearControl
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionAction
import fr.gouv.cnsp.monitorfish.domain.exceptions.BackendUsageErrorCode
import fr.gouv.cnsp.monitorfish.domain.exceptions.BackendUsageException
import fr.gouv.cnsp.monitorfish.domain.exceptions.CodeNotFoundException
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
        val gear =
            try {
                gearRepository.findByCode(input.gearCode)
            } catch (e: CodeNotFoundException) {
                throw BackendUsageException(
                    BackendUsageErrorCode.NOT_FOUND,
                    message = "Gear code ${input.gearCode} not found",
                    cause = e,
                )
            }

        return input.toGearControl(gear.controlType ?: GearControlType.GENERIC, mapper)
    }
}
