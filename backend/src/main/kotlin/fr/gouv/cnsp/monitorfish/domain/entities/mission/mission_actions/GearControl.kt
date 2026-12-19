package fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions

class GearControl {
    var gearCode: String? = null
    var gearName: String? = null
    var gearWasControlled: Boolean? = null
    var gearMarkingIsCompliant: ControlCheck? = null
    var gearInWater: Boolean? = null
    var comments: String? = null
    var control: GearControlData = EmptyData
}
