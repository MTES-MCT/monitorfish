package fr.gouv.cnsp.monitorfish.infrastructure.monitorenv.responses

import fr.gouv.cnsp.monitorfish.domain.entities.semaphore.Semaphore
import kotlinx.serialization.Serializable
import org.locationtech.jts.geom.Coordinate
import org.locationtech.jts.geom.GeometryFactory

@Serializable
data class SemaphoreDataResponse(
    val id: Int,
    val geom: PointDataResponse,
    val name: String,
    val department: String? = null,
    val facade: String? = null,
    val administration: String? = null,
    val unit: String? = null,
    val email: String? = null,
    val phoneNumber: String? = null,
    val base: String? = null,
    val url: String? = null,
) {
    fun toSemaphore() =
        Semaphore(
            id = id,
            geom = geom.toPoint(),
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

@Serializable
data class PointDataResponse(
    val type: String,
    val coordinates: List<Double>,
) {
    fun toPoint() = GEOMETRY_FACTORY.createPoint(Coordinate(coordinates[0], coordinates[1]))

    companion object {
        private val GEOMETRY_FACTORY = GeometryFactory()
    }
}
