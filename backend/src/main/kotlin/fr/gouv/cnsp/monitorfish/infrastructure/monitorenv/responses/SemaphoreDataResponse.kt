package fr.gouv.cnsp.monitorfish.infrastructure.monitorenv.responses

import fr.gouv.cnsp.monitorfish.domain.entities.semaphore.Semaphore
import org.locationtech.jts.geom.Point

data class SemaphoreDataResponse(
    val id: Int,
    val geom: Point,
    val name: String,
    val department: String?,
    val facade: String?,
    val administration: String?,
    val unit: String?,
    val email: String?,
    val phoneNumber: String?,
    val base: String?,
    val url: String?,
) {
    fun toSemaphore() =
        Semaphore(
            id = id,
            geom = geom,
            name = name,
            department = department,
            facade = facade,
            administration = administration,
            unit = unit,
            email = email,
            phoneNumber = phoneNumber,
            base = base,
            url = url,
        )
}
