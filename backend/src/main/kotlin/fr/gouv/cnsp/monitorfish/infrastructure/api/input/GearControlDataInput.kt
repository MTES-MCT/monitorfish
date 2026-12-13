package fr.gouv.cnsp.monitorfish.infrastructure.api.input

import com.fasterxml.jackson.databind.JsonNode
import com.fasterxml.jackson.databind.ObjectMapper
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
     * Maps the raw `control` payload into the typed [GearControlData] variant determined by the
     * server-derived [controlType].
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
                control?.let { node ->
                    when (controlType) {
                        GearControlType.TRAWL -> mapper.treeToValue(node, TrawlData::class.java)
                        GearControlType.OTT -> mapper.treeToValue(node, OttData::class.java)
                        GearControlType.NET -> mapper.treeToValue(node, NetData::class.java)
                        GearControlType.LINE -> mapper.treeToValue(node, LineData::class.java)
                        GearControlType.TRAP -> mapper.treeToValue(node, TrapData::class.java)
                        GearControlType.DREDGE -> mapper.treeToValue(node, DredgeData::class.java)
                        GearControlType.GENERIC -> GenericData
                    }
                }
        }
}
