package fr.gouv.cnsp.monitorfish.config

import com.fasterxml.jackson.annotation.JsonSubTypes
import com.fasterxml.jackson.annotation.JsonTypeInfo
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.DredgeData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GearControlData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GenericData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.LineData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.NetData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.OttData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.TrapData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.TrawlData

/**
 * Jackson mix-ins declaring the `controlType` polymorphism for the domain `GearControl` family, which
 * is persisted as JSONB in the `gear_onboard` column.
 *
 * They live in the infrastructure layer (registered in [MapperConfiguration]) so that the domain
 * entities stay free of Jackson annotations, per clean architecture. The `controlType` JSON property
 * derives from `control`'s runtime type, which is resolved server-side from the gear code.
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
abstract class GearControlDataMixin

abstract class GearControlControlMixin {
    @get:JsonTypeInfo(
        use = JsonTypeInfo.Id.NAME,
        include = JsonTypeInfo.As.EXTERNAL_PROPERTY,
        property = "controlType",
    )
    abstract var control: GearControlData?
}
