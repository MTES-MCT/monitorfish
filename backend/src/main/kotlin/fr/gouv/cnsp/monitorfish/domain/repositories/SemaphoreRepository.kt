package fr.gouv.cnsp.monitorfish.domain.repositories

import fr.gouv.cnsp.monitorfish.domain.entities.semaphore.Semaphore

interface SemaphoreRepository {
    fun findAll(): List<Semaphore>
}
