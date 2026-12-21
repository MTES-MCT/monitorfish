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
