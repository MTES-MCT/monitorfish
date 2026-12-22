package fr.gouv.cnsp.monitorfish.infrastructure.api.outputs

import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.DiscardedSpeciesControl
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.DredgeData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.EmptyData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.FleetSegment
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GearControl
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GearControlData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.LineData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.NetData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.OttData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.SpeciesOnboardControl
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.TrapData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.TrawlData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.DiscardedSpeciesControlDataOutput
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.GearControlDataOutput
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.MissionActionFleetSegmentDataOutput
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.SpeciesOnboardControlDataOutput
import fr.gouv.cnsp.monitorfish.infrastructure.api.outputs.utils.toContract
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.WireType as DomainWireType
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.DredgeData as ContractDredgeData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.EmptyData as ContractEmptyData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.GearControlData as ContractGearControlData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.GearControlDataOutput as GearControlDataOutputV3
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.LineData as ContractLineData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.NetData as ContractNetData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.OttData as ContractOttData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.TrapData as ContractTrapData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.TrawlData as ContractTrawlData

private data class LegacyGearControlMeasurements(
    val declaredMesh: Double?,
    val controlledMesh: Double?,
    val averageWireThickness: Double?,
    val wireType: DomainWireType?,
)

fun GearControl.toGearControlDataOutputV1V2() =
    with(control.toLegacyGearControlMeasurements()) {
        GearControlDataOutput(
            gearCode = gearCode,
            gearName = gearName,
            declaredMesh = declaredMesh,
            controlledMesh = controlledMesh,
            hasUncontrolledMesh = false,
            gearWasControlled = gearWasControlled,
            gearMarkingIsCompliant = gearMarkingIsCompliant?.toContract(),
            averageWireThickness = averageWireThickness,
            wireType = wireType?.toContract(),
            comments = comments,
        )
    }

private fun GearControlData.toLegacyGearControlMeasurements(): LegacyGearControlMeasurements =
    when (this) {
        is TrawlData -> toLegacyGearControlMeasurements()
        // Legacy OTT controls stored their mesh in the flat `declaredMesh` / `controlledMesh` fields,
        // which the V0.418 migration moved to `port`. Keep exposing that value on v1/v2.
        is OttData -> port.toLegacyGearControlMeasurements()
        is NetData ->
            LegacyGearControlMeasurements(
                declaredMesh = declaredMeshMillimeters,
                controlledMesh = controlledMeshMillimeters,
                averageWireThickness = null,
                wireType = null,
            )

        is DredgeData ->
            LegacyGearControlMeasurements(
                declaredMesh = declaredRingsDiameterMillimeters,
                controlledMesh = controlledRingsDiameterMillimeters,
                averageWireThickness = null,
                wireType = null,
            )

        is LineData, is TrapData, is EmptyData ->
            LegacyGearControlMeasurements(
                declaredMesh = null,
                controlledMesh = null,
                averageWireThickness = null,
                wireType = null,
            )
    }

private fun TrawlData.toLegacyGearControlMeasurements() =
    LegacyGearControlMeasurements(
        declaredMesh = declaredMeshMillimeters,
        controlledMesh = controlledMeshMillimeters,
        averageWireThickness = declaredAverageWireThicknessMillimeters,
        wireType = declaredWireType,
    )

fun GearControl.toGearControlDataOutputV3() =
    GearControlDataOutputV3(
        gearCode = gearCode,
        gearName = gearName,
        gearWasControlled = gearWasControlled,
        gearMarkingIsCompliant = gearMarkingIsCompliant?.toContract(),
        comments = comments,
        gearInWater = gearInWater,
        control = control.toContractData(),
    )

private fun GearControlData.toContractData(): ContractGearControlData =
    when (this) {
        is TrawlData -> toContractData()

        is OttData ->
            ContractOttData(
                port = port.toContractData(),
                starboard = starboard.toContractData(),
            )

        is NetData ->
            ContractNetData(
                declaredMeshMillimeters = declaredMeshMillimeters,
                controlledMeshMillimeters = controlledMeshMillimeters,
                declaredLengthMeters = declaredLengthMeters,
                controlledLengthMeters = controlledLengthMeters,
                declaredDropHeightMeters = declaredDropHeightMeters,
                controlledDropHeightMeters = controlledDropHeightMeters,
            )

        is LineData ->
            ContractLineData(
                declaredLengthMeters = declaredLengthMeters,
                controlledLengthMeters = controlledLengthMeters,
                declaredHooksCount = declaredHooksCount,
            )

        is TrapData ->
            ContractTrapData(
                declaredTrapsCount = declaredTrapsCount,
                controlledTrapsCount = controlledTrapsCount,
            )

        is DredgeData ->
            ContractDredgeData(
                declaredRingsDiameterMillimeters = declaredRingsDiameterMillimeters,
                controlledRingsDiameterMillimeters = controlledRingsDiameterMillimeters,
                declaredTeethSpacingCentimeters = declaredTeethSpacingCentimeters,
                controlledTeethSpacingCentimeters = controlledTeethSpacingCentimeters,
                declaredBarsCount = declaredBarsCount,
                declaredDredgesCount = declaredDredgesCount,
            )

        is EmptyData -> ContractEmptyData
    }

private fun TrawlData.toContractData(): ContractTrawlData =
    ContractTrawlData(
        declaredMeshMillimeters = declaredMeshMillimeters,
        controlledMeshMillimeters = controlledMeshMillimeters,
        declaredMeshSquareMeshPanelMillimeters = declaredMeshSquareMeshPanelMillimeters,
        controlledMeshSquareMeshPanelMillimeters = controlledMeshSquareMeshPanelMillimeters,
        declaredAverageWireThicknessMillimeters = declaredAverageWireThicknessMillimeters,
        declaredWireType = declaredWireType?.toContract(),
    )

fun SpeciesOnboardControl.toSpeciesOnboardControlDataOutput() =
    SpeciesOnboardControlDataOutput(
        speciesCode = speciesCode,
        speciesName = speciesName,
        isNotLanded = isNotLanded,
        nbFish = nbFish,
        declaredWeight = declaredWeight,
        controlledWeight = controlledWeight,
        underSized = underSized,
        underSizedWeight = underSizedWeight,
        presentationCodes = presentationCodes,
        faoZones = faoZones,
        toleranceMargin = toleranceMargin,
    )

fun DiscardedSpeciesControl.toDiscardedSpeciesControlDataOutput() =
    DiscardedSpeciesControlDataOutput(
        speciesCode = speciesCode,
        rejectedWeight = rejectedWeight,
        discardReason = discardReason?.toContract(),
        faoZones = faoZones,
    )

fun FleetSegment.toMissionActionFleetSegmentDataOutput() =
    MissionActionFleetSegmentDataOutput(
        segment = segment,
        segmentName = segmentName,
    )
