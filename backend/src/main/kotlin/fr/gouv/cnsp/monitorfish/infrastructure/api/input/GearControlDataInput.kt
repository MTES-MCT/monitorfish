package fr.gouv.cnsp.monitorfish.infrastructure.api.input

import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.ControlCheck
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GearControl
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.WireType

data class GearControlDataInput(
    val gearCode: String,
    val gearName: String?,
    val declaredMesh: Double?,
    val controlledMesh: Double?,
    val hasUncontrolledMesh: Boolean?,
    val gearWasControlled: Boolean?,
    val gearMarkingIsCompliant: ControlCheck? = null,
    val averageWireThickness: Double? = null,
    val wireType: WireType? = null,
    val comments: String?,
    val gearInWater: Boolean? = null,
    val declaredMeshSMP: Double? = null,
    val controlledMeshSMP: Double? = null,
    val declaredLength: Double? = null,
    val controlledLength: Double? = null,
    val declaredDropHeight: Double? = null,
    val controlledDropHeight: Double? = null,
    val hooksCount: Int? = null,
    val declaredTraps: Int? = null,
    val controlledTraps: Int? = null,
    val declaredRingsDiameter: Double? = null,
    val controlledRingsDiameter: Double? = null,
    val declaredTeethSpacing: Double? = null,
    val controlledTeethSpacing: Double? = null,
    val declaredMeshStarboard: Double? = null,
    val controlledMeshStarboard: Double? = null,
    val declaredMeshSMPStarboard: Double? = null,
    val controlledMeshSMPStarboard: Double? = null,
    val averageWireThicknessStarboard: Double? = null,
    val wireTypeStarboard: WireType? = null,
) {
    fun toGearControl() =
        GearControl().also { gearControl ->
            gearControl.gearCode = gearCode
            gearControl.gearName = gearName
            gearControl.declaredMesh = declaredMesh
            gearControl.controlledMesh = controlledMesh
            gearControl.hasUncontrolledMesh = hasUncontrolledMesh ?: false
            gearControl.gearWasControlled = gearWasControlled
            gearControl.gearMarkingIsCompliant = gearMarkingIsCompliant
            gearControl.averageWireThickness = averageWireThickness
            gearControl.wireType = wireType
            gearControl.comments = comments
            gearControl.gearInWater = gearInWater
            gearControl.declaredMeshSMP = declaredMeshSMP
            gearControl.controlledMeshSMP = controlledMeshSMP
            gearControl.declaredLength = declaredLength
            gearControl.controlledLength = controlledLength
            gearControl.declaredDropHeight = declaredDropHeight
            gearControl.controlledDropHeight = controlledDropHeight
            gearControl.hooksCount = hooksCount
            gearControl.declaredTraps = declaredTraps
            gearControl.controlledTraps = controlledTraps
            gearControl.declaredRingsDiameter = declaredRingsDiameter
            gearControl.controlledRingsDiameter = controlledRingsDiameter
            gearControl.declaredTeethSpacing = declaredTeethSpacing
            gearControl.controlledTeethSpacing = controlledTeethSpacing
            gearControl.declaredMeshStarboard = declaredMeshStarboard
            gearControl.controlledMeshStarboard = controlledMeshStarboard
            gearControl.declaredMeshSMPStarboard = declaredMeshSMPStarboard
            gearControl.controlledMeshSMPStarboard = controlledMeshSMPStarboard
            gearControl.averageWireThicknessStarboard = averageWireThicknessStarboard
            gearControl.wireTypeStarboard = wireTypeStarboard
        }
}
