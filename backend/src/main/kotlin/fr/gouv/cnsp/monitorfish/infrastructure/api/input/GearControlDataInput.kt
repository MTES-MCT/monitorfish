package fr.gouv.cnsp.monitorfish.infrastructure.api.input

import com.fasterxml.jackson.databind.JsonNode
import com.fasterxml.jackson.databind.ObjectMapper
import com.fasterxml.jackson.databind.node.ObjectNode
import fr.gouv.cnsp.monitorfish.domain.entities.gear.GearControlType
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.ControlCheck
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.DredgeData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GearControl
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GenericData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.LineData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.NetData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.OttData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.TrapData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.TrawlData

data class GearControlDataInput(
    val gearCode: String,
    val gearName: String?,
    val gearWasControlled: Boolean?,
    val gearMarkingIsCompliant: ControlCheck? = null,
    val comments: String?,
    val gearInWater: Boolean? = null,
    val control: JsonNode? = null,
) {
    /**
     * Maps the raw `control` payload into the typed [GearControlData] variant after checking that
     * its `controlType` discriminator matches the gear's server-derived [controlType].
     */
    fun toGearControl(
        controlType: GearControlType,
        mapper: ObjectMapper,
    ): GearControl =
        GearControl().also { gearControl ->
            gearControl.gearCode = gearCode
            gearControl.gearName = gearName
            gearControl.gearWasControlled = gearWasControlled
            gearControl.gearMarkingIsCompliant = gearMarkingIsCompliant
            gearControl.comments = comments
            gearControl.gearInWater = gearInWater
            gearControl.control =
                control?.takeUnless { it.isNull }?.let { node ->
                    val payloadControlType =
                        node
                            .get("controlType")
                            ?.takeUnless { it.isNull }
                            ?.asText()
                            ?: throw IllegalArgumentException(
                                "Missing controlType in control data for gear code $gearCode",
                            )

                    if (payloadControlType != controlType.name) {
                        throw IllegalArgumentException(
                            "Gear code $gearCode expects controlType ${controlType.name} but got $payloadControlType",
                        )
                    }

                    val controlNode =
                        (node as ObjectNode).deepCopy().apply {
                            remove("controlType")
                        }

                    when (controlType) {
                        GearControlType.TRAWL -> mapper.treeToValue(controlNode, TrawlData::class.java)
                        GearControlType.OTT -> mapper.treeToValue(controlNode, OttData::class.java)
                        GearControlType.NET -> mapper.treeToValue(controlNode, NetData::class.java)
                        GearControlType.LINE -> mapper.treeToValue(controlNode, LineData::class.java)
                        GearControlType.TRAP -> mapper.treeToValue(controlNode, TrapData::class.java)
                        GearControlType.DREDGE -> mapper.treeToValue(controlNode, DredgeData::class.java)
                        GearControlType.GENERIC -> GenericData
                    }
                }
        }
}
