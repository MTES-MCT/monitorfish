package fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3

import com.fasterxml.jackson.annotation.JsonSubTypes
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.WireType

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
        JsonSubTypes.Type(value = EmptyData::class, name = "EMPTY"),
    ],
)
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
