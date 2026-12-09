package fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions

class GearControl {
    var gearCode: String? = null
    var gearName: String? = null
    var declaredMesh: Double? = null
    var controlledMesh: Double? = null
    var hasUncontrolledMesh: Boolean = false
    var gearWasControlled: Boolean? = null
    var gearMarkingIsCompliant: ControlCheck? = null
    var averageWireThickness: Double? = null
    var wireType: WireType? = null
    var comments: String? = null
    var gearInWater: Boolean? = null
    var declaredMeshSMP: Double? = null
    var controlledMeshSMP: Double? = null
    var declaredLength: Double? = null
    var controlledLength: Double? = null
    var declaredDropHeight: Double? = null
    var controlledDropHeight: Double? = null
    var hooksCount: Int? = null
    var declaredTraps: Int? = null
    var controlledTraps: Int? = null
    var declaredRingsDiameter: Double? = null
    var controlledRingsDiameter: Double? = null
    var declaredTeethSpacing: Double? = null
    var controlledTeethSpacing: Double? = null
    var declaredMeshStarboard: Double? = null
    var controlledMeshStarboard: Double? = null
    var declaredMeshSMPStarboard: Double? = null
    var controlledMeshSMPStarboard: Double? = null
    var averageWireThicknessStarboard: Double? = null
    var wireTypeStarboard: WireType? = null
}
