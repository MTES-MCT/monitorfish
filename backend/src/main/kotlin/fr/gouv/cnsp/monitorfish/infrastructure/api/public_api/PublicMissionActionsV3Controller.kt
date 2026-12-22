package fr.gouv.cnsp.monitorfish.infrastructure.api.public_api

import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.EnrichPublicMissionAction
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.GetMissionActions
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.PatchMissionAction
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.UpdateMissionActionSpeciesOnboard
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.PatchableMissionActionDataInput
import fr.gouv.cnsp.monitorfish.infrastructure.api.public_api.input.UpdateMissionActionSpeciesOnboardDataInput
import fr.gouv.cnsp.monitorfish.infrastructure.api.public_api.input.toPatchableMissionAction
import fr.gouv.cnsp.monitorfish.infrastructure.api.public_api.outputs.toPublicMissionActionDataOutputV3
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.Parameter
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.websocket.server.PathParam
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PatchMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.PublicMissionActionDataOutput as PublicMissionActionDataOutputV3

@RestController
@RequestMapping("/api/v3/mission_actions")
@Tag(name = "APIs for mission actions (v3)")
class PublicMissionActionsV3Controller(
    private val getMissionActions: GetMissionActions,
    private val patchMissionAction: PatchMissionAction,
    private val enrichPublicMissionAction: EnrichPublicMissionAction,
    private val updateMissionActionSpeciesOnboard: UpdateMissionActionSpeciesOnboard,
) {
    @GetMapping("")
    @Operation(summary = "Get mission actions of specified mission")
    fun getMissionActions(
        @Parameter(description = "Mission id")
        @RequestParam(name = "missionId")
        missionId: Int,
    ): List<PublicMissionActionDataOutputV3> =
        getMissionActions.execute(missionId).map {
            enrichPublicMissionAction.execute(it).toPublicMissionActionDataOutputV3()
        }

    @PatchMapping(value = ["/{actionId}"], consumes = ["application/json"])
    @Operation(summary = "Update a mission action")
    @ResponseStatus(HttpStatus.OK)
    fun updateMissionAction(
        @PathParam("Action id")
        @PathVariable(name = "actionId")
        actionId: Int,
        @RequestBody
        actionInput: PatchableMissionActionDataInput,
    ): PublicMissionActionDataOutputV3 {
        val updatedMissionAction = patchMissionAction.execute(actionId, actionInput.toPatchableMissionAction())

        return enrichPublicMissionAction.execute(updatedMissionAction).toPublicMissionActionDataOutputV3()
    }

    @PutMapping(value = ["/{actionId}/species_onboard/{speciesIndex}"], consumes = ["application/json"])
    @Operation(summary = "Update a mission action species")
    @ResponseStatus(HttpStatus.OK)
    fun updateMissionActionSpeciesOnboard(
        @PathParam("Action id")
        @PathVariable(name = "actionId")
        actionId: Int,
        @PathParam("Species index")
        @PathVariable(name = "speciesIndex")
        speciesIndex: Int,
        @RequestBody
        actionInput: UpdateMissionActionSpeciesOnboardDataInput,
    ): PublicMissionActionDataOutputV3 {
        val updatedMissionAction =
            updateMissionActionSpeciesOnboard.execute(
                id = actionId,
                speciesIndex = speciesIndex,
                toleranceMargin = actionInput.toleranceMargin,
            )

        return enrichPublicMissionAction.execute(updatedMissionAction).toPublicMissionActionDataOutputV3()
    }
}
