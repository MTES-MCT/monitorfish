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
    val declaredMesh: Double? = null,
    val controlledMesh: Double? = null,
    val declaredMeshSMP: Double? = null,
    val controlledMeshSMP: Double? = null,
    val averageWireThickness: Double? = null,
    val wireType: WireType? = null,
) : GearControlData()

data class OttData(
    val port: TrawlData,
    val starboard: TrawlData,
) : GearControlData()

data class NetData(
    val declaredMesh: Double? = null,
    val controlledMesh: Double? = null,
    val declaredLength: Double? = null,
    val controlledLength: Double? = null,
    val declaredDropHeight: Double? = null,
    val controlledDropHeight: Double? = null,
) : GearControlData()

data class LineData(
    val declaredLength: Double? = null,
    val controlledLength: Double? = null,
    val hooksCount: Int? = null,
) : GearControlData()

data class TrapData(
    val declaredTraps: Int? = null,
    val controlledTraps: Int? = null,
) : GearControlData()

data class DredgeData(
    val declaredRingsDiameter: Double? = null,
    val controlledRingsDiameter: Double? = null,
    val declaredTeethSpacing: Double? = null,
    val controlledTeethSpacing: Double? = null,
) : GearControlData()

data object GenericData : GearControlData()
