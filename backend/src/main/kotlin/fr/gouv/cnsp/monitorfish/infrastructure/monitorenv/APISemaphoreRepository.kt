package fr.gouv.cnsp.monitorfish.infrastructure.monitorenv

import fr.gouv.cnsp.monitorfish.config.ApiClient
import fr.gouv.cnsp.monitorfish.config.MonitorenvProperties
import fr.gouv.cnsp.monitorfish.domain.entities.semaphore.Semaphore
import fr.gouv.cnsp.monitorfish.domain.repositories.SemaphoreRepository
import fr.gouv.cnsp.monitorfish.infrastructure.cache.CacheName
import fr.gouv.cnsp.monitorfish.infrastructure.monitorenv.responses.SemaphoreDataResponse
import io.ktor.client.call.body
import io.ktor.client.request.get
import kotlinx.coroutines.runBlocking
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.cache.annotation.Cacheable
import org.springframework.stereotype.Repository

@Repository
class APISemaphoreRepository(
    val monitorenvProperties: MonitorenvProperties,
    val apiClient: ApiClient,
) : SemaphoreRepository {
    private val logger: Logger = LoggerFactory.getLogger(APISemaphoreRepository::class.java)

    @Volatile
    private var lastKnownSemaphores: List<Semaphore> = listOf()

    @Cacheable(value = [CacheName.SEMAPHORES], unless = "#result.isEmpty()")
    override fun findAll(): List<Semaphore> =
        runBlocking {
            val semaphoresUrl = "${monitorenvProperties.url}/api/v1/semaphores"

            try {
                apiClient.httpClient
                    .get(semaphoresUrl)
                    .body<List<SemaphoreDataResponse>>()
                    .map { it.toSemaphore() }
                    .also { lastKnownSemaphores = it }
            } catch (e: Exception) {
                logger.error("Could not fetch semaphores at $semaphoresUrl, using last known ones", e)

                lastKnownSemaphores
            }
        }
}
