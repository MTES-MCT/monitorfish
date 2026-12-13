package fr.gouv.cnsp.monitorfish.infrastructure.database.entities

import fr.gouv.cnsp.monitorfish.domain.entities.gear.Gear
import fr.gouv.cnsp.monitorfish.domain.entities.gear.GearControlType
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table

@Entity
@Table(name = "fishing_gear_codes")
data class GearEntity(
    @Id
    @Column(name = "fishing_gear_code")
    val code: String,
    @Column(name = "fishing_gear")
    val name: String,
    @Column(name = "fishing_gear_category")
    val category: String? = null,
    @Column(name = "control_type")
    val controlType: String? = null,
) {
    fun toGear() =
        Gear(
            code = code,
            name = name,
            category = category,
            controlType = controlType?.let { GearControlType.valueOf(it) },
        )
}
