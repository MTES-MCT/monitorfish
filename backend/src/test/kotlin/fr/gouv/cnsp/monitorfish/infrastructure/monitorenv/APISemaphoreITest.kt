package fr.gouv.cnsp.monitorfish.infrastructure.monitorenv

import fr.gouv.cnsp.monitorfish.config.ApiClient
import fr.gouv.cnsp.monitorfish.config.MonitorenvProperties
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.client.engine.mock.respondError
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import io.ktor.utils.io.ByteReadChannel
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test

class APISemaphoreITest {
    private val semaphoresResponse =
        """[
          {
            "id": 21,
            "geom": {
              "type": "Point",
              "coordinates": [-4.62861111, 48.28]
            },
            "name": "SEMAPHORE LE TOULINGUET",
            "department": "29",
            "facade": "NAMO",
            "administration": null,
            "unit": null,
            "email": null,
            "phoneNumber": null,
            "base": null,
            "url": "https://extranet.legicem.metier.developpement-durable.gouv.fr/fiches-d-appui-semaphores-atlantique-r2370.html"
          },
          {
            "id": 22,
            "geom": {
              "type": "Point",
              "coordinates": [-3.47388889, 48.82972222]
            },
            "name": "SEMAPHORE PLOUMANAC'H",
            "department": "22",
            "facade": "NAMO",
            "administration": "Marine Nationale",
            "unit": "Sémaphore",
            "email": "semaphore@test.fr",
            "phoneNumber": "0102030405",
            "base": "Brest",
            "url": null
          }
        ]"""

    private fun getMonitorenvProperties() = MonitorenvProperties().apply { url = "http://test" }

    @Test
    fun `findAll Should return semaphores`() {
        // Given
        var requestedUrl: String? = null
        val mockEngine =
            MockEngine { request ->
                requestedUrl = request.url.toString()

                respond(
                    content = ByteReadChannel(semaphoresResponse),
                    status = HttpStatusCode.OK,
                    headers = headersOf(HttpHeaders.ContentType, "application/json"),
                )
            }

        // When
        val semaphores = APISemaphoreRepository(getMonitorenvProperties(), ApiClient(mockEngine)).findAll()

        // Then
        assertThat(requestedUrl).isEqualTo("http://test/api/v1/semaphores")
        assertThat(semaphores).hasSize(2)

        val firstSemaphore = semaphores.first()
        assertThat(firstSemaphore.id).isEqualTo(21)
        assertThat(firstSemaphore.name).isEqualTo("SEMAPHORE LE TOULINGUET")
        assertThat(firstSemaphore.geom.x).isEqualTo(-4.62861111)
        assertThat(firstSemaphore.geom.y).isEqualTo(48.28)
        assertThat(firstSemaphore.department).isEqualTo("29")
        assertThat(firstSemaphore.facade).isEqualTo("NAMO")
        assertThat(firstSemaphore.administration).isNull()
        assertThat(firstSemaphore.email).isNull()
        assertThat(firstSemaphore.url).isEqualTo(
            "https://extranet.legicem.metier.developpement-durable.gouv.fr/fiches-d-appui-semaphores-atlantique-r2370.html",
        )

        val secondSemaphore = semaphores.last()
        assertThat(secondSemaphore.id).isEqualTo(22)
        assertThat(secondSemaphore.administration).isEqualTo("Marine Nationale")
        assertThat(secondSemaphore.unit).isEqualTo("Sémaphore")
        assertThat(secondSemaphore.email).isEqualTo("semaphore@test.fr")
        assertThat(secondSemaphore.phoneNumber).isEqualTo("0102030405")
        assertThat(secondSemaphore.base).isEqualTo("Brest")
        assertThat(secondSemaphore.url).isNull()
    }

    @Test
    fun `findAll Should return the last known semaphores When MonitorEnv is down`() {
        // Given
        var isMonitorEnvDown = false
        val mockEngine =
            MockEngine { _ ->
                if (isMonitorEnvDown) {
                    return@MockEngine respondError(HttpStatusCode.ServiceUnavailable)
                }

                respond(
                    content = ByteReadChannel(semaphoresResponse),
                    status = HttpStatusCode.OK,
                    headers = headersOf(HttpHeaders.ContentType, "application/json"),
                )
            }
        val repository = APISemaphoreRepository(getMonitorenvProperties(), ApiClient(mockEngine))
        repository.findAll()
        isMonitorEnvDown = true

        // When
        val semaphores = repository.findAll()

        // Then
        assertThat(semaphores).hasSize(2)
        assertThat(semaphores.first().id).isEqualTo(21)
    }

    @Test
    fun `findAll Should return no semaphores When MonitorEnv returns an empty list`() {
        // Given
        val mockEngine =
            MockEngine { _ ->
                respond(
                    content = ByteReadChannel("[]"),
                    status = HttpStatusCode.OK,
                    headers = headersOf(HttpHeaders.ContentType, "application/json"),
                )
            }

        // When
        val semaphores = APISemaphoreRepository(getMonitorenvProperties(), ApiClient(mockEngine)).findAll()

        // Then
        assertThat(semaphores).isEmpty()
    }
}
