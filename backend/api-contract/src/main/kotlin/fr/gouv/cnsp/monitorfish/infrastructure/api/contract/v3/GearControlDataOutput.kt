package fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3

import com.fasterxml.jackson.annotation.JsonTypeInfo
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.ControlCheck

data class GearControlDataOutput(
    val gearCode: String? = null,
    val gearName: String? = null,
    val gearWasControlled: Boolean? = null,
    val gearMarkingIsCompliant: ControlCheck? = null,
    val comments: String? = null,
    val gearInWater: Boolean? = null,
    @field:JsonTypeInfo(
        use = JsonTypeInfo.Id.NAME,
        include = JsonTypeInfo.As.PROPERTY,
        property = "type",
    )
    val control: GearControlData,
)
