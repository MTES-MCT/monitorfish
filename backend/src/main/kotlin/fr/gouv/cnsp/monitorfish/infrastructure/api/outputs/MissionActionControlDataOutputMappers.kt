package fr.gouv.cnsp.monitorfish.infrastructure.api.outputs

import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.DiscardedSpeciesControl
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.DredgeData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.FleetSegment
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GearControl
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GearControlData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GenericData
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
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.GearControlData as ContractGearControlData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.GenericData as ContractGenericData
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
        control = control?.toContractData(),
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
                declaredMesh = declaredMesh,
                controlledMesh = controlledMesh,
                declaredLength = declaredLength,
                controlledLength = controlledLength,
                declaredDropHeight = declaredDropHeight,
                controlledDropHeight = controlledDropHeight,
            )

        is LineData ->
            ContractLineData(
                declaredLength = declaredLength,
                controlledLength = controlledLength,
                hooksCount = hooksCount,
            )

        is TrapData ->
            ContractTrapData(
                declaredTraps = declaredTraps,
                controlledTraps = controlledTraps,
            )

        is DredgeData ->
            ContractDredgeData(
                declaredRingsDiameter = declaredRingsDiameter,
                controlledRingsDiameter = controlledRingsDiameter,
                declaredTeethSpacing = declaredTeethSpacing,
                controlledTeethSpacing = controlledTeethSpacing,
            )

        is GenericData -> ContractGenericData
    }

private fun TrawlData.toContractData(): ContractTrawlData =
    ContractTrawlData(
        declaredMesh = declaredMesh,
        controlledMesh = controlledMesh,
        declaredMeshSMP = declaredMeshSMP,
        controlledMeshSMP = controlledMeshSMP,
        averageWireThickness = averageWireThickness,
        wireType = wireType?.toContract(),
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
