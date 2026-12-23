package fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions

import com.neovisionaries.i18n.CountryCode
import com.nhaarman.mockitokotlin2.any
import com.nhaarman.mockitokotlin2.given
import com.nhaarman.mockitokotlin2.never
import com.nhaarman.mockitokotlin2.verify
import fr.gouv.cnsp.monitorfish.config.DatabaseProperties
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.Completion
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionAction
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionType
import fr.gouv.cnsp.monitorfish.domain.repositories.MissionActionsRepository
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith
import org.springframework.test.context.bean.override.mockito.MockitoBean
import org.springframework.test.context.junit.jupiter.SpringExtension
import java.time.ZonedDateTime

@ExtendWith(SpringExtension::class)
class GetMissionActionsUTests {
    @MockitoBean
    private lateinit var missionActionsRepository: MissionActionsRepository

    @MockitoBean
    private lateinit var enrichMissionAction: EnrichMissionAction

    private fun missionAction(
        missionId: Int,
        actionDatetimeUtc: String,
    ) = MissionAction(
        id = null,
        vesselId = 1,
        missionId = missionId,
        actionType = MissionActionType.SEA_CONTROL,
        actionDatetimeUtc = ZonedDateTime.parse(actionDatetimeUtc),
        isDeleted = false,
        hasSomeGearsSeized = false,
        hasSomeSpeciesSeized = false,
        isFromPoseidon = false,
        flagState = CountryCode.FR,
        userTrigram = "LTH",
        completion = Completion.TO_COMPLETE,
    )

    @Test
    fun `executeForMissions Should return the enriched actions of all missions, newest first`() {
        // Given
        val older = missionAction(missionId = 1, actionDatetimeUtc = "2020-10-06T10:00Z")
        val newer = missionAction(missionId = 2, actionDatetimeUtc = "2020-10-06T16:00Z")
        given(missionActionsRepository.findMissionActionsIn(listOf(1, 2))).willReturn(listOf(older, newer))
        given(enrichMissionAction.execute(any())).willAnswer { it.getArgument(0) }

        // When
        val actions =
            GetMissionActions(
                missionActionsRepository,
                enrichMissionAction,
                DatabaseProperties(),
            ).executeForMissions(listOf(1, 2))

        // Then
        assertThat(actions.map { it.missionId }).containsExactly(2, 1)
    }

    @Test
    fun `executeForMissions Should not query the repository When no mission id is given`() {
        // When
        val actions =
            GetMissionActions(
                missionActionsRepository,
                enrichMissionAction,
                DatabaseProperties(),
            ).executeForMissions(emptyList())

        // Then
        assertThat(actions).isEmpty()
        verify(missionActionsRepository, never()).findMissionActionsIn(any())
    }

    @Test
    fun `executeForMissions Should query the repository by chunks of distinct mission ids`() {
        // Given
        val databaseProperties = DatabaseProperties().apply { missionsActionsChunkSize = 2 }
        given(missionActionsRepository.findMissionActionsIn(listOf(1, 2)))
            .willReturn(listOf(missionAction(missionId = 1, actionDatetimeUtc = "2020-10-06T10:00Z")))
        given(missionActionsRepository.findMissionActionsIn(listOf(3)))
            .willReturn(listOf(missionAction(missionId = 3, actionDatetimeUtc = "2020-10-06T16:00Z")))
        given(enrichMissionAction.execute(any())).willAnswer { it.getArgument(0) }

        // When
        val actions =
            GetMissionActions(missionActionsRepository, enrichMissionAction, databaseProperties)
                .executeForMissions(listOf(1, 2, 2, 3))

        // Then
        assertThat(actions.map { it.missionId }).containsExactly(3, 1)
        verify(missionActionsRepository).findMissionActionsIn(listOf(1, 2))
        verify(missionActionsRepository).findMissionActionsIn(listOf(3))
    }
}
