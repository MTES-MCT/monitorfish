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
