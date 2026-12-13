package fr.gouv.cnsp.monitorfish.infrastructure.api.outputs

import fr.gouv.cnsp.monitorfish.domain.entities.gear.Gear
import fr.gouv.cnsp.monitorfish.domain.entities.gear.GearControlType

data class GearDataOutput(
    val code: String,
    val name: String,
    val category: String? = null,
    val groupId: Int? = null,
    val isMeshRequiredForSegment: Boolean,
    val controlType: GearControlType,
) {
    companion object {
        fun fromGear(gear: Gear): GearDataOutput =
            GearDataOutput(
                code = gear.code,
                name = gear.name,
                category = gear.category,
                groupId = gear.groupId,
                isMeshRequiredForSegment = gear.isMeshRequiredForSegment ?: false,
                controlType = gear.controlType ?: GearControlType.GENERIC,
            )
    }
}
