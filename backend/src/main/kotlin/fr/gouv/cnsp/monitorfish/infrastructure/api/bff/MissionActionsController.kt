package fr.gouv.cnsp.monitorfish.infrastructure.api.bff

import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.actrep.JointDeploymentPlan
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.AddMissionAction
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.DeleteMissionAction
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.GetActivityReports
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.GetMissionActionsLocks
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.GetVesselControls
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.IsPointInInnArea
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.UpdateMissionAction
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v2.MissionActionDataOutput
import fr.gouv.cnsp.monitorfish.infrastructure.api.input.AddMissionActionDataInput
import fr.gouv.cnsp.monitorfish.infrastructure.api.input.MissionActionInputMapper
import fr.gouv.cnsp.monitorfish.infrastructure.api.outputs.ActivityReportsDataOutput
import fr.gouv.cnsp.monitorfish.infrastructure.api.outputs.ControlsSummaryDataOutput
import fr.gouv.cnsp.monitorfish.infrastructure.api.outputs.IsInInnAreaDataOutput
import fr.gouv.cnsp.monitorfish.infrastructure.api.outputs.MissionActionLockDataOutput
import fr.gouv.cnsp.monitorfish.infrastructure.api.outputs.toMissionActionDataOutputV2
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.Parameter
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.websocket.server.PathParam
import kotlinx.coroutines.runBlocking
import org.springframework.format.annotation.DateTimeFormat
import org.springframework.http.HttpStatus
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.core.oidc.user.OidcUser
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.time.ZonedDateTime

@RestController
@RequestMapping("/bff/v1/mission_actions")
@Tag(name = "APIs for mission actions")
class MissionActionsController(
    private val getVesselControls: GetVesselControls,
    private val addMissionAction: AddMissionAction,
    private val updateMissionAction: UpdateMissionAction,
    private val deleteMissionAction: DeleteMissionAction,
    private val getActivityReports: GetActivityReports,
    private val isPointInInnArea: IsPointInInnArea,
    private val getMissionActionsLocks: GetMissionActionsLocks,
    private val missionActionInputMapper: MissionActionInputMapper,
) {
    @GetMapping("/controls")
    @Operation(summary = "Get vessel's controls")
    fun getVesselControls(
        @Parameter(description = "Vessel id")
        @RequestParam(name = "vesselId")
        vesselId: Int,
        @Parameter(description = "actions after date time")
        @RequestParam(name = "afterDateTime")
        @DateTimeFormat(pattern = VesselController.ZONE_DATE_TIME_PATTERN)
        afterDateTime: ZonedDateTime,
        @AuthenticationPrincipal
        principal: OidcUser?,
    ): ControlsSummaryDataOutput =
        runBlocking {
            val email = principal?.email ?: ""
            val actionsSummary =
                getVesselControls.execute(
                    vesselId = vesselId,
                    afterDateTime = afterDateTime,
                    email = email,
                )
            ControlsSummaryDataOutput.fromControlsSummary(actionsSummary)
        }

    @GetMapping("/controls/activity_reports")
    @Operation(summary = "Get vessels activity reports (ACT-REP)")
    fun getActivityReports(
        @Parameter(description = "actions before date time")
        @RequestParam(name = "beforeDateTime")
        @DateTimeFormat(pattern = VesselController.ZONE_DATE_TIME_PATTERN)
        beforeDateTime: ZonedDateTime,
        @Parameter(description = "actions after date time")
        @RequestParam(name = "afterDateTime")
        @DateTimeFormat(pattern = VesselController.ZONE_DATE_TIME_PATTERN)
        afterDateTime: ZonedDateTime,
        @Parameter(description = "JDP")
        @RequestParam(name = "jdp")
        jdp: JointDeploymentPlan,
    ): ActivityReportsDataOutput =
        runBlocking {
            val activityReports = getActivityReports.execute(beforeDateTime, afterDateTime, jdp)
            ActivityReportsDataOutput.fromActivityReports(activityReports)
        }

    @GetMapping("/locks")
    @Operation(summary = "Get the lock state of the actions of a mission")
    fun getMissionActionsLocks(
        @Parameter(description = "Mission id")
        @RequestParam(name = "missionId")
        missionId: Int,
    ): List<MissionActionLockDataOutput> =
        getMissionActionsLocks.execute(missionId).map { MissionActionLockDataOutput.fromMissionActionLock(it) }

    @PostMapping(value = [""], consumes = ["application/json"])
    @Operation(summary = "Create a mission action")
    @ResponseStatus(HttpStatus.CREATED)
    fun createMissionAction(
        @RequestBody
        actionInput: AddMissionActionDataInput,
    ): MissionActionDataOutput =
        addMissionAction.execute(missionActionInputMapper.toMissionAction(actionInput)).toMissionActionDataOutputV2()

    @PutMapping(value = ["/{actionId}"], consumes = ["application/json"])
    @Operation(summary = "Update a mission action")
    @ResponseStatus(HttpStatus.CREATED)
    fun updateMissionAction(
        @PathParam("Action id")
        @PathVariable(name = "actionId")
        actionId: Int,
        @RequestBody
        actionInput: AddMissionActionDataInput,
    ): MissionActionDataOutput {
        val updatedMissionAction =
            updateMissionAction.execute(actionId, missionActionInputMapper.toMissionAction(actionInput))
        return updatedMissionAction.toMissionActionDataOutputV2()
    }

    @DeleteMapping(value = ["/{actionId}"])
    @Operation(summary = "Delete a mission action")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteMissionAction(
        @PathParam("Action id")
        @PathVariable(name = "actionId")
        actionId: Int,
    ) = deleteMissionAction.execute(actionId)

    @GetMapping("/is-in-inn-area")
    @Operation(
        summary = "Check if a coordinate is in an INN control area (outside the French EEZ or in overseas waters)",
    )
    fun isInInnArea(
        @Parameter(description = "Latitude")
        @RequestParam(name = "latitude")
        latitude: Double,
        @Parameter(description = "Longitude")
        @RequestParam(name = "longitude")
        longitude: Double,
    ): IsInInnAreaDataOutput = IsInInnAreaDataOutput(isInInnArea = isPointInInnArea.execute(latitude, longitude))
}
