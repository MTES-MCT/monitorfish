package fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions

import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionLock
import fr.gouv.cnsp.monitorfish.domain.repositories.MissionActionsRepository
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith
import org.mockito.BDDMockito.given
import org.springframework.test.context.bean.override.mockito.MockitoBean
import org.springframework.test.context.junit.jupiter.SpringExtension

@ExtendWith(SpringExtension::class)
class GetMissionActionsLocksUTests {
    @MockitoBean
    private lateinit var missionActionsRepository: MissionActionsRepository

    @Test
    fun `execute Should return the lock state of the mission actions`() {
        // Given
        val locks = listOf(MissionActionLock(id = 1, isLocked = true, lastLockDatetimeUtc = null))
        given(missionActionsRepository.findLocksByMissionId(35)).willReturn(locks)

        // When
        val result = GetMissionActionsLocks(missionActionsRepository).execute(35)

        // Then
        assertThat(result).isEqualTo(locks)
    }
}
