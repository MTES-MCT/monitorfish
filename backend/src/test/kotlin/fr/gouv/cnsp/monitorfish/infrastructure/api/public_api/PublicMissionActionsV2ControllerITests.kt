package fr.gouv.cnsp.monitorfish.infrastructure.api.public_api

import com.neovisionaries.i18n.CountryCode
import com.nhaarman.mockitokotlin2.any
import com.nhaarman.mockitokotlin2.eq
import com.nhaarman.mockitokotlin2.given
import fr.gouv.cnsp.monitorfish.config.MapperConfiguration
import fr.gouv.cnsp.monitorfish.config.SentryConfig
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.EnrichPublicMissionAction
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.EnrichedMissionAction
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.GetMissionActions
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.PatchMissionAction
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.UpdateMissionActionSpeciesOnboard
import fr.gouv.cnsp.monitorfish.infrastructure.database.repositories.TestUtils
import kotlinx.coroutines.runBlocking
import org.hamcrest.Matchers.equalTo
import org.junit.jupiter.api.Test
import org.mockito.BDDMockito
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest
import org.springframework.context.annotation.Import
import org.springframework.http.MediaType
import org.springframework.test.context.bean.override.mockito.MockitoBean
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import java.time.ZonedDateTime

@Import(
    MapperConfiguration::class,
    SentryConfig::class,
)
@AutoConfigureMockMvc(addFilters = false)
@WebMvcTest(value = [(PublicMissionActionsV2Controller::class)])
class PublicMissionActionsV2ControllerITests {
    @Autowired
    private lateinit var api: MockMvc

    @MockitoBean
    private lateinit var getMissionActions: GetMissionActions

    @MockitoBean
    private lateinit var patchMissionAction: PatchMissionAction

    @MockitoBean
    private lateinit var enrichPublicMissionAction: EnrichPublicMissionAction

    @MockitoBean
    private lateinit var updateMissionActionSpeciesOnboard: UpdateMissionActionSpeciesOnboard

    private val missionAction =
        TestUtils
            .getDummyMissionAction(ZonedDateTime.parse("2022-05-05T03:04:05.000Z"))
            .copy(flagState = CountryCode.FR)

    private fun <T> givenSuspended(block: suspend () -> T) = BDDMockito.given(runBlocking { block() })!!

    private fun givenEnrichedMissionAction() {
        given(enrichPublicMissionAction.execute(any())).willAnswer { invocation ->
            EnrichedMissionAction(missionAction = invocation.getArgument(0), tripNumber = "20210001")
        }
    }

    @Test
    fun `Should get the mission actions of a mission with the v2 weighing fields`() {
        // Given
        givenSuspended { this.getMissionActions.execute(any()) }.willReturn(listOf(missionAction))
        givenEnrichedMissionAction()

        // When
        api
            .perform(get("/api/v2/mission_actions?missionId=123"))
            // Then
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.length()", equalTo(1)))
            .andExpect(jsonPath("$[0].tripNumber", equalTo("20210001")))
            .andExpect(jsonPath("$[0].weightControlMethod", equalTo("WEIGHING")))
            .andExpect(jsonPath("$[0].weighingDerogation", equalTo("YES")))
            .andExpect(jsonPath("$[0].weighingDerogationType", equalTo("WEIGHING_AFTER_TRANSPORT")))
            .andExpect(jsonPath("$[0].weighingDerogationValid", equalTo("NO")))
            .andExpect(jsonPath("$[0].goodsDestination", equalTo("OTHER_MEMBER_STATE")))
            .andExpect(jsonPath("$[0].weighingOperationsMonitoredByInspectors").doesNotExist())
    }

    @Test
    fun `Should get the mission actions of several missions with the v2 weighing fields`() {
        // Given
        given(getMissionActions.executeForMissions(listOf(123, 456)))
            .willReturn(listOf(missionAction.copy(missionId = 123), missionAction.copy(missionId = 456)))
        givenEnrichedMissionAction()

        // When
        api
            .perform(get("/api/v2/mission_actions/find?missionIds=123,456"))
            // Then
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.length()", equalTo(2)))
            .andExpect(jsonPath("$[0].missionId", equalTo(123)))
            .andExpect(jsonPath("$[1].missionId", equalTo(456)))
            .andExpect(jsonPath("$[0].weighingDerogation", equalTo("YES")))
            .andExpect(jsonPath("$[0].weighingOperationsMonitoredByInspectors").doesNotExist())
    }

    @Test
    fun `Should patch a mission action`() {
        // Given
        given(patchMissionAction.execute(eq(123), any())).willReturn(missionAction)
        givenEnrichedMissionAction()

        // When
        api
            .perform(
                patch("/api/v2/mission_actions/123")
                    .content("""{ "observationsByUnit": "OBSERVATION" }""")
                    .contentType(MediaType.APPLICATION_JSON),
            )
            // Then
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.tripNumber", equalTo("20210001")))
            .andExpect(jsonPath("$.weighingDerogation", equalTo("YES")))
    }

    @Test
    fun `Should update the tolerance margin of a species onboard`() {
        // Given
        given(updateMissionActionSpeciesOnboard.execute(eq(123), eq(0), any())).willReturn(missionAction)
        givenEnrichedMissionAction()

        // When
        api
            .perform(
                put("/api/v2/mission_actions/123/species_onboard/0")
                    .content("""{ "toleranceMargin": 10 }""")
                    .contentType(MediaType.APPLICATION_JSON),
            )
            // Then
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.goodsDestination", equalTo("OTHER_MEMBER_STATE")))
    }
}
