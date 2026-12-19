package fr.gouv.cnsp.monitorfish.infrastructure.api.input

import com.fasterxml.jackson.core.JsonProcessingException
import com.fasterxml.jackson.databind.JsonNode
import com.fasterxml.jackson.databind.ObjectMapper
import com.fasterxml.jackson.databind.node.ObjectNode
import fr.gouv.cnsp.monitorfish.domain.entities.gear.GearControlType
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.ControlCheck
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.DredgeData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.EmptyData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GearControl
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
    val control: JsonNode,
) {
    /**
     * Maps the raw `control` payload into the typed [GearControlData] variant after checking that
     * its `type` discriminator matches the gear's server-derived [controlType].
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
            val rawControl: JsonNode? = control
            val node =
                rawControl?.takeUnless { it.isNull }
                    ?: throw IllegalArgumentException("Missing control data for gear code $gearCode")

            val controlObject =
                node as? ObjectNode
                    ?: throw IllegalArgumentException(
                        "Control data must be an object for gear code $gearCode",
                    )

            val payloadControlType =
                controlObject
                    .get("type")
                    ?.takeUnless { it.isNull }
                    ?.asText()
                    ?: throw IllegalArgumentException(
                        "Missing type in control data for gear code $gearCode",
                    )

            if (payloadControlType != controlType.name) {
                throw IllegalArgumentException(
                    "Gear code $gearCode expects type ${controlType.name} but got $payloadControlType",
                )
            }

            val controlNode = controlObject.deepCopy().apply { remove("type") }

            gearControl.control =
                try {
                    when (controlType) {
                        GearControlType.TRAWL -> mapper.treeToValue(controlNode, TrawlData::class.java)
                        GearControlType.OTT -> mapper.treeToValue(controlNode, OttData::class.java)
                        GearControlType.NET -> mapper.treeToValue(controlNode, NetData::class.java)
                        GearControlType.LINE -> mapper.treeToValue(controlNode, LineData::class.java)
                        GearControlType.TRAP -> mapper.treeToValue(controlNode, TrapData::class.java)
                        GearControlType.DREDGE -> mapper.treeToValue(controlNode, DredgeData::class.java)
                        GearControlType.EMPTY -> EmptyData
                    }
                } catch (e: JsonProcessingException) {
                    throw IllegalArgumentException(
                        "Invalid control data for gear code $gearCode: ${e.originalMessage}",
                        e,
                    )
                }
        }
}
