package fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions

/**
 * Category-specific measurements for a gear control.
 *
 * The concrete subclass is the discriminator: Kotlin code branches on the type
 * directly (`when (control) { is TrawlData -> … }`), while Jackson uses the
 * `type` JSON property (written inside the `control` object) to
 * (de)serialize the right variant into the `gear_onboard` JSONB column.
 */
sealed class GearControlData

data class TrawlData(
    val declaredMeshMillimeters: Double? = null,
    val controlledMeshMillimeters: Double? = null,
    val declaredMeshSquareMeshPanelMillimeters: Double? = null,
    val controlledMeshSquareMeshPanelMillimeters: Double? = null,
    val declaredAverageWireThicknessMillimeters: Double? = null,
    val declaredWireType: WireType? = null,
) : GearControlData()

data class OttData(
    val port: TrawlData,
    val starboard: TrawlData,
) : GearControlData()

data class NetData(
    val declaredMeshMillimeters: Double? = null,
    val controlledMeshMillimeters: Double? = null,
    val declaredLengthMeters: Double? = null,
    val controlledLengthMeters: Double? = null,
    val declaredDropHeightMeters: Double? = null,
    val controlledDropHeightMeters: Double? = null,
) : GearControlData()

data class LineData(
    val declaredLengthMeters: Double? = null,
    val controlledLengthMeters: Double? = null,
    val declaredHooksCount: Int? = null,
) : GearControlData()

data class TrapData(
    val declaredTrapsCount: Int? = null,
    val controlledTrapsCount: Int? = null,
) : GearControlData()

data class DredgeData(
    val declaredRingsDiameterMillimeters: Double? = null,
    val controlledRingsDiameterMillimeters: Double? = null,
    val declaredTeethSpacingCentimeters: Double? = null,
    val controlledTeethSpacingCentimeters: Double? = null,
    val declaredBarsCount: Int? = null,
    val declaredDredgesCount: Int? = null,
) : GearControlData()

data object EmptyData : GearControlData()

/**
 * Compatibility projection for consumers still reading the legacy flat gear fields (public API
 * v1/v2 and the old database JSONB shape kept alongside the typed `control` object).
 *
 * OTT uses the smallest declared mesh and the smallest controlled mesh of both sides, matching
 * the effective-mesh rule used for fleet segment computation.
 */
internal data class LegacyGearControlMeasurements(
    val declaredMesh: Double?,
    val controlledMesh: Double?,
    val averageWireThickness: Double?,
    val wireType: WireType?,
)

internal fun GearControlData.toLegacyGearControlMeasurements(): LegacyGearControlMeasurements =
    when (this) {
        is TrawlData -> toLegacyGearControlMeasurements()
        is OttData ->
            LegacyGearControlMeasurements(
                declaredMesh =
                    listOfNotNull(port.declaredMeshMillimeters, starboard.declaredMeshMillimeters)
                        .minOrNull(),
                controlledMesh =
                    listOfNotNull(port.controlledMeshMillimeters, starboard.controlledMeshMillimeters)
                        .minOrNull(),
                averageWireThickness = port.declaredAverageWireThicknessMillimeters,
                wireType = port.declaredWireType,
            )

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
