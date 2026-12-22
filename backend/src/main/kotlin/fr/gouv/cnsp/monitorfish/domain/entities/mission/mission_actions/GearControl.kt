package fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions

class GearControl {
    var gearCode: String? = null
    var gearName: String? = null
    var gearWasControlled: Boolean? = null
    var gearMarkingIsCompliant: ControlCheck? = null
    var gearInWater: Boolean? = null
    var comments: String? = null
    var control: GearControlData = EmptyData

    // Legacy flat fields kept in the persisted `gear_onboard` JSONB until all services consuming
    // the old database shape can upgrade. They are compatibility duplicates of `control`, not a
    // source of truth: `syncLegacyFields()` must be called before persisting the entity.
    var declaredMesh: Double? = null
    var controlledMesh: Double? = null
    var hasUncontrolledMesh: Boolean = false
    var averageWireThickness: Double? = null
    var wireType: WireType? = null

    /**
     * Duplicates the typed [control] measurements into the legacy flat fields kept in the
     * persisted JSONB for services that have not migrated to the new database shape yet.
     */
    fun syncLegacyFields() {
        val legacy = control.toLegacyGearControlMeasurements()

        declaredMesh = legacy.declaredMesh
        controlledMesh = legacy.controlledMesh
        hasUncontrolledMesh = legacy.controlledMesh == null
        averageWireThickness = legacy.averageWireThickness
        wireType = legacy.wireType
    }
}
