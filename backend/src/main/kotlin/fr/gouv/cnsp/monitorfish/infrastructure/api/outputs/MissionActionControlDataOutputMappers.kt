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
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.DredgeData as ContractDredgeData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.EmptyData as ContractEmptyData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.GearControlData as ContractGearControlData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.LineData as ContractLineData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.NetData as ContractNetData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.OttData as ContractOttData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.TrapData as ContractTrapData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.TrawlData as ContractTrawlData

fun GearControl.toGearControlDataOutput() =
    GearControlDataOutput(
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
