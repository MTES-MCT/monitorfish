package fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions

/**
 * Category-specific measurements for a gear control.
 *
 * The concrete subclass is the discriminator: Kotlin code branches on the type
 * directly (`when (control) { is TrawlData -> … }`), while Jackson uses the
 * `controlType` JSON property (declared on the `GearControl.control` field) to
 * (de)serialize the right variant into the `gear_onboard` JSONB column.
 */
sealed class GearControlData

data class TrawlData(
    val declaredMeshMm: Double? = null,
    val controlledMeshMm: Double? = null,
    val declaredMeshSMPMm: Double? = null,
    val controlledMeshSMPMm: Double? = null,
    val declaredAverageWireThicknessMm: Double? = null,
    val declaredWireType: WireType? = null,
) : GearControlData()

data class OttData(
    val port: TrawlData,
    val starboard: TrawlData,
) : GearControlData()

data class NetData(
    val declaredMeshMm: Double? = null,
    val controlledMeshMm: Double? = null,
    val declaredLengthM: Double? = null,
    val controlledLengthM: Double? = null,
    val declaredDropHeightM: Double? = null,
    val controlledDropHeightM: Double? = null,
) : GearControlData()

data class LineData(
    val declaredLengthM: Double? = null,
    val controlledLengthM: Double? = null,
    val declaredHooksCount: Int? = null,
) : GearControlData()

data class TrapData(
    val declaredTrapsCount: Int? = null,
    val controlledTrapsCount: Int? = null,
) : GearControlData()

data class DredgeData(
    val declaredRingsDiameterMm: Double? = null,
    val controlledRingsDiameterMm: Double? = null,
    val declaredTeethSpacingCm: Double? = null,
    val controlledTeethSpacingCm: Double? = null,
    val declaredGaffsCount: Int? = null,
    val declaredDredgesCount: Int? = null,
) : GearControlData()

data object GenericData : GearControlData()
