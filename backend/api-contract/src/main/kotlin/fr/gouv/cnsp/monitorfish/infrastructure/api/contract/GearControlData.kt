package fr.gouv.cnsp.monitorfish.infrastructure.api.contract

import com.fasterxml.jackson.annotation.JsonSubTypes

/**
 * Category-specific measurements for a gear control, as exposed by the public API.
 *
 * This hierarchy mirrors the domain `GearControlData` sealed class. The duplication is required
 * because `api-contract` is a standalone module (consumed by other services with their own Jackson
 * runtime) and cannot depend on the backend domain module.
 */
@JsonSubTypes(
    value = [
        JsonSubTypes.Type(value = TrawlData::class, name = "TRAWL"),
        JsonSubTypes.Type(value = OttData::class, name = "OTT"),
        JsonSubTypes.Type(value = NetData::class, name = "NET"),
        JsonSubTypes.Type(value = LineData::class, name = "LINE"),
        JsonSubTypes.Type(value = TrapData::class, name = "TRAP"),
        JsonSubTypes.Type(value = DredgeData::class, name = "DREDGE"),
        JsonSubTypes.Type(value = GenericData::class, name = "GENERIC"),
    ],
)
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
