package fr.gouv.cnsp.monitorfish.infrastructure.api.bff

import com.fasterxml.jackson.databind.ObjectMapper
import com.fasterxml.jackson.databind.node.ObjectNode
import com.neovisionaries.i18n.CountryCode
import com.nhaarman.mockitokotlin2.any
import com.nhaarman.mockitokotlin2.argumentCaptor
import com.nhaarman.mockitokotlin2.capture
import com.nhaarman.mockitokotlin2.eq
import com.nhaarman.mockitokotlin2.given
import com.nhaarman.mockitokotlin2.verify
import fr.gouv.cnsp.monitorfish.config.MapperConfiguration
import fr.gouv.cnsp.monitorfish.config.SentryConfig
import fr.gouv.cnsp.monitorfish.domain.entities.control_unit.LegacyControlUnit
import fr.gouv.cnsp.monitorfish.domain.entities.gear.Gear
import fr.gouv.cnsp.monitorfish.domain.entities.gear.GearControlType
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.Completion
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.ControlsSummary
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.DiscardReason
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.DiscardedSpeciesControl
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.FleetSegment
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.InfractionType
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionAction
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionLock
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionReporting
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionReportingThreat
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionType
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionVesselGroup
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.actrep.ActivityCode
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.actrep.JointDeploymentPlan
import fr.gouv.cnsp.monitorfish.domain.entities.rapportnav.Inquiry
import fr.gouv.cnsp.monitorfish.domain.entities.rapportnav.InquiryInfraction
import fr.gouv.cnsp.monitorfish.domain.entities.rapportnav.InquiryService
import fr.gouv.cnsp.monitorfish.domain.entities.reporting.ReportingType
import fr.gouv.cnsp.monitorfish.domain.entities.vessel.Vessel
import fr.gouv.cnsp.monitorfish.domain.entities.vessel_group.GroupType
import fr.gouv.cnsp.monitorfish.domain.exceptions.BackendUsageErrorCode
import fr.gouv.cnsp.monitorfish.domain.exceptions.BackendUsageException
import fr.gouv.cnsp.monitorfish.domain.exceptions.CodeNotFoundException
import fr.gouv.cnsp.monitorfish.domain.repositories.GearRepository
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.AddMissionAction
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.DeleteMissionAction
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.GetActivityReports
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.GetMissionActions
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.GetMissionActionsLocks
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.GetVesselControls
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.IsPointInInnArea
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.UpdateMissionAction
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.dtos.ActivityReport
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.dtos.ActivityReportInfraction
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.dtos.ActivityReports
import fr.gouv.cnsp.monitorfish.infrastructure.api.input.AddMissionActionDataInput
import fr.gouv.cnsp.monitorfish.infrastructure.api.input.GearControlDataInput
import fr.gouv.cnsp.monitorfish.infrastructure.api.input.MissionActionInfractionDataInput
import fr.gouv.cnsp.monitorfish.infrastructure.api.input.MissionActionInputMapper
import fr.gouv.cnsp.monitorfish.infrastructure.api.input.NatinfDataInput
import fr.gouv.cnsp.monitorfish.infrastructure.api.input.SpeciesOnboardControlDataInput
import fr.gouv.cnsp.monitorfish.infrastructure.api.input.ThreatCharacterizationDataInput
import fr.gouv.cnsp.monitorfish.infrastructure.api.input.ThreatHierarchyDataInput
import fr.gouv.cnsp.monitorfish.infrastructure.database.repositories.TestUtils
import kotlinx.coroutines.runBlocking
import org.assertj.core.api.Assertions
import org.hamcrest.Matchers.equalTo
import org.junit.jupiter.api.Test
import org.mockito.BDDMockito
import org.mockito.Mockito
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest
import org.springframework.context.annotation.Import
import org.springframework.http.MediaType
import org.springframework.test.context.bean.override.mockito.MockitoBean
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.ResultActions
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import java.time.ZonedDateTime
import java.util.UUID

@Import(
    MapperConfiguration::class,
    MissionActionInputMapper::class,
    SentryConfig::class,
)
@AutoConfigureMockMvc(addFilters = false)
@WebMvcTest(value = [(MissionActionsController::class)])
class MissionActionsControllerITests {
    @Autowired
    private lateinit var api: MockMvc

    @MockitoBean
    private lateinit var getVesselControls: GetVesselControls

    @MockitoBean
    private lateinit var getMissionActions: GetMissionActions

    @MockitoBean
    private lateinit var addMissionAction: AddMissionAction

    @MockitoBean
    private lateinit var updateMissionAction: UpdateMissionAction

    @MockitoBean
    private lateinit var deleteMissionAction: DeleteMissionAction

    @MockitoBean
    private lateinit var getActivityReports: GetActivityReports

    @MockitoBean
    private lateinit var isPointInInnArea: IsPointInInnArea

    @MockitoBean
    private lateinit var gearRepository: GearRepository

    @MockitoBean
    private lateinit var getMissionActionsLocks: GetMissionActionsLocks

    @Autowired
    private lateinit var objectMapper: ObjectMapper

    private fun <T> givenSuspended(block: suspend () -> T) = BDDMockito.given(runBlocking { block() })!!

    private fun givenGear(
        gearCode: String,
        controlType: GearControlType,
    ) {
        given(gearRepository.findByCode(gearCode)).willReturn(
            Gear(
                code = gearCode,
                name = "Gear $gearCode",
                category = "Chaluts",
                controlType = controlType,
            ),
        )
    }

    private fun missionActionInput(gearControl: GearControlDataInput) =
        AddMissionActionDataInput(
            actionDatetimeUtc = ZonedDateTime.parse("2022-05-05T03:04:05.000Z"),
            missionId = 2,
            vesselId = 2,
            actionType = MissionActionType.SEA_CONTROL,
            gearOnboard = listOf(gearControl),
            hasSomeGearsSeized = false,
            hasSomeSpeciesSeized = false,
            isFromPoseidon = true,
            flagState = CountryCode.FR,
            userTrigram = "LTH",
            completion = Completion.TO_COMPLETE,
        )

    private fun putMissionActionWithGearControl(gearControl: GearControlDataInput): ResultActions =
        api.perform(
            put("/bff/v1/mission_actions/123")
                .content(objectMapper.writeValueAsString(missionActionInput(gearControl)))
                .contentType(MediaType.APPLICATION_JSON),
        )

    @Test
    fun `Should get all controls for a vessel`() {
        // Given
        givenSuspended { this.getVesselControls.execute(any(), any(), any()) }.willReturn(
            ControlsSummary(
                1,
                3,
                4,
                5,
                listOf(
                    MissionAction(
                        1,
                        1,
                        1,
                        actionType = MissionActionType.SEA_CONTROL,
                        actionDatetimeUtc = ZonedDateTime.now(),
                        isDeleted = false,
                        hasSomeGearsSeized = false,
                        hasSomeSpeciesSeized = false,
                        isFromPoseidon = true,
                        flagState = CountryCode.FR,
                        userTrigram = "LTH",
                        completion = Completion.TO_COMPLETE,
                        discardedSpecies =
                            listOf(
                                DiscardedSpeciesControl(
                                    speciesCode = "HKE",
                                    rejectedWeight = 12.5,
                                    discardReason = DiscardReason.DIM,
                                ),
                            ),
                    ),
                ),
                listOf(
                    Inquiry(
                        id = UUID.fromString("8a3c6b6e-2f1a-4c0e-9d3b-1f2e3d4c5b6a"),
                        vesselId = 1,
                        missionId = 34,
                        type = "VEHICLE",
                        origin = "FOLLOW_UP_CONTROL",
                        status = "CLOSED",
                        conclusion = "WITH_REPORT",
                        startDateTimeUtc = ZonedDateTime.parse("2024-03-01T10:00:00Z"),
                        endDateTimeUtc = null,
                        isSignedByInspector = true,
                        service = InquiryService(id = 6, name = "ULAM 56", controlUnitIds = listOf(10449)),
                        infractions =
                            listOf(
                                InquiryInfraction(
                                    controlType = "LANDING_OBLIGATION",
                                    infractionType = "WITH_REPORT",
                                    natinfs = listOf("7064"),
                                    observations = "Débarquement sous taille",
                                ),
                            ),
                        observations = listOf("Commentaire de l'unité"),
                        controlUnits = listOf(LegacyControlUnit(10449, "DDTM", false, "ULAM 56", listOf())),
                    ),
                ),
            ),
        )

        // When
        api
            .perform(get("/bff/v1/mission_actions/controls?vesselId=123&afterDateTime=2020-05-04T03:04:05.000Z"))
            // Then
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.numberOfDiversions", equalTo(3)))
            .andExpect(jsonPath("$.numberOfControlsWithSomeGearsSeized", equalTo(4)))
            .andExpect(jsonPath("$.numberOfControlsWithSomeSpeciesSeized", equalTo(5)))
            .andExpect(jsonPath("$.controls.length()", equalTo(1)))
            .andExpect(jsonPath("$.controls[0].discardedSpecies[0].speciesCode", equalTo("HKE")))
            .andExpect(jsonPath("$.controls[0].discardedSpecies[0].discardReason", equalTo("DIM")))
            .andExpect(jsonPath("$.controls[0].discardedSpecies[0].speciesName").doesNotExist())
            .andExpect(jsonPath("$.controls[0].discardedSpecies[0].discardReasonName").doesNotExist())
            .andExpect(jsonPath("$.inquiries.length()", equalTo(1)))
            .andExpect(jsonPath("$.inquiries[0].id", equalTo("8a3c6b6e-2f1a-4c0e-9d3b-1f2e3d4c5b6a")))
            .andExpect(jsonPath("$.inquiries[0].status", equalTo("CLOSED")))
            .andExpect(jsonPath("$.inquiries[0].startDateTimeUtc", equalTo("2024-03-01T10:00:00Z")))
            .andExpect(jsonPath("$.inquiries[0].missionId", equalTo(34)))
            .andExpect(jsonPath("$.inquiries[0].isSignedByInspector", equalTo(true)))
            .andExpect(jsonPath("$.inquiries[0].service.name", equalTo("ULAM 56")))
            .andExpect(jsonPath("$.inquiries[0].service.controlUnitIds[0]", equalTo(10449)))
            .andExpect(jsonPath("$.inquiries[0].infractions[0].controlType", equalTo("LANDING_OBLIGATION")))
            .andExpect(jsonPath("$.inquiries[0].infractions[0].natinfs[0]", equalTo("7064")))
            .andExpect(jsonPath("$.inquiries[0].observations[0]", equalTo("Commentaire de l'unité")))
            .andExpect(jsonPath("$.inquiries[0].controlUnits[0].name", equalTo("ULAM 56")))
            .andExpect(jsonPath("$.inquiries[0].controlUnits[0].administration", equalTo("DDTM")))

        runBlocking {
            Mockito.verify(getVesselControls).execute(123, ZonedDateTime.parse("2020-05-04T03:04:05Z"), "")
        }
    }

    @Test
    fun `Should create a mission action with a bad facade`() {
        // Given
        val dateTime = ZonedDateTime.parse("2023-04-27T16:05:00Z")
        val newMission = TestUtils.getDummyMissionAction(dateTime)
        given(addMissionAction.execute(any())).willReturn(newMission)

        // When
        api
            .perform(
                post("/bff/v1/mission_actions")
                    .content(
                        objectMapper.writeValueAsString(
                            // value =
                            AddMissionActionDataInput(
                                actionDatetimeUtc = dateTime,
                                missionId = 2,
                                vesselId = 2,
                                actionType = MissionActionType.SEA_CONTROL,
                                infractions =
                                    listOf(
                                        MissionActionInfractionDataInput(
                                            InfractionType.WITH_RECORD,
                                            listOf(
                                                ThreatHierarchyDataInput(
                                                    children =
                                                        listOf(
                                                            ThreatCharacterizationDataInput(
                                                                children =
                                                                    listOf(
                                                                        NatinfDataInput(
                                                                            label = "27689",
                                                                            value = 27689,
                                                                        ),
                                                                    ),
                                                                label = "Pêche sans autorisation par navire tiers",
                                                                value = "Pêche sans autorisation par navire tiers",
                                                            ),
                                                        ),
                                                    label = "Activités INN",
                                                    value = "Activités INN",
                                                ),
                                            ),
                                            "Poids à bord MNZ supérieur de 50% au poids déclaré",
                                        ),
                                        MissionActionInfractionDataInput(
                                            InfractionType.WITH_RECORD,
                                            listOf(
                                                ThreatHierarchyDataInput(
                                                    children =
                                                        listOf(
                                                            ThreatCharacterizationDataInput(
                                                                children =
                                                                    listOf(
                                                                        NatinfDataInput(
                                                                            label = "27689",
                                                                            value = 27689,
                                                                        ),
                                                                    ),
                                                                label = "Pêche sans autorisation par navire tiers",
                                                                value = "Pêche sans autorisation par navire tiers",
                                                            ),
                                                        ),
                                                    label = "Activités INN",
                                                    value = "Activités INN",
                                                ),
                                            ),
                                            "Maille trop petite",
                                        ),
                                    ),
                                faoAreas = listOf("25.6.9", "25.7.9"),
                                segments =
                                    listOf(
                                        FleetSegment(
                                            segment = "WWSS10",
                                            segmentName = "World Wide Segment",
                                        ),
                                    ),
                                hasSomeGearsSeized = false,
                                hasSomeSpeciesSeized = false,
                                isAdministrativeControl = true,
                                isComplianceWithWaterRegulationsControl = true,
                                isSafetyEquipmentAndStandardsComplianceControl = true,
                                isSeafarersControl = true,
                                flagState = CountryCode.FR,
                                userTrigram = "LTH",
                                completion = Completion.TO_COMPLETE,
                            ),
                        ),
                    ).contentType(MediaType.APPLICATION_JSON),
            )
            // Then
            .andExpect(status().isCreated)
            .andExpect(jsonPath("$.missionId", equalTo(2)))
            .andExpect(jsonPath("$.vesselId", equalTo(2)))
            .andExpect(jsonPath("$.infractions.length()", equalTo(2)))
            .andExpect(jsonPath("$.infractions[0].infractionType", equalTo("WITH_RECORD")))
            .andExpect(jsonPath("$.isAdministrativeControl", equalTo(true)))
            .andExpect(jsonPath("$.isComplianceWithWaterRegulationsControl", equalTo(true)))
            .andExpect(jsonPath("$.isSafetyEquipmentAndStandardsComplianceControl", equalTo(true)))
            .andExpect(jsonPath("$.isSeafarersControl", equalTo(true)))
            .andExpect(jsonPath("$.vmsEmissionControlBeforeArrival", equalTo("YES")))
            .andExpect(jsonPath("$.portEntranceAndLandingAuthorized", equalTo("NO")))
            .andExpect(jsonPath("$.weightControlMethod", equalTo("WEIGHING")))
            .andExpect(jsonPath("$.approvedWeighingOperatorInformation", equalTo("NOT_APPLICABLE")))
            .andExpect(jsonPath("$.holdControlledAfterUnloading", equalTo("YES")))
            .andExpect(jsonPath("$.weighingDerogation", equalTo("YES")))
            .andExpect(jsonPath("$.weighingDerogationType", equalTo("WEIGHING_AFTER_TRANSPORT")))
            .andExpect(jsonPath("$.weighingDerogationValid", equalTo("NO")))
            .andExpect(jsonPath("$.goodsDestination", equalTo("OTHER_MEMBER_STATE")))
            .andExpect(jsonPath("$.weighingOperationsMonitoredByInspectors").doesNotExist())
            .andExpect(
                jsonPath(
                    "$.infractions[0].comments",
                    equalTo("Poids à bord MNZ supérieur de 50% au poids déclaré"),
                ),
            )

        argumentCaptor<MissionAction>().apply {
            verify(addMissionAction).execute(capture())

            Assertions.assertThat(allValues[0].actionDatetimeUtc.toString()).isEqualTo("2023-04-27T16:05Z")
        }
    }

    @Test
    fun `Should create a mission action storing the vesselGroups and tripReportings snapshot`() {
        // Given
        val dateTime = ZonedDateTime.parse("2023-04-27T16:05:00Z")
        val vesselGroups =
            listOf(
                MissionActionVesselGroup(
                    id = 1,
                    name = "Groupe prioritaire",
                    color = "#FF0000",
                    type = GroupType.FIXED,
                    isPriorityGroup = true,
                ),
            )
        val tripReportings =
            listOf(
                MissionActionReporting(
                    id = 42,
                    type = ReportingType.INFRACTION_SUSPICION,
                    title = "Suspicion",
                    threats = listOf(MissionActionReportingThreat(natinfCode = 27689)),
                ),
            )
        val newMission =
            TestUtils.getDummyMissionAction(dateTime).copy(
                vesselGroups = vesselGroups,
                tripReportings = tripReportings,
            )
        given(addMissionAction.execute(any())).willReturn(newMission)

        // When
        api
            .perform(
                post("/bff/v1/mission_actions")
                    .content(
                        objectMapper.writeValueAsString(
                            AddMissionActionDataInput(
                                actionDatetimeUtc = dateTime,
                                missionId = 2,
                                vesselId = 2,
                                actionType = MissionActionType.SEA_CONTROL,
                                flagState = CountryCode.FR,
                                userTrigram = "LTH",
                                completion = Completion.TO_COMPLETE,
                                vesselGroups = vesselGroups,
                                tripReportings = tripReportings,
                            ),
                        ),
                    ).contentType(MediaType.APPLICATION_JSON),
            )
            // Then
            .andExpect(status().isCreated)
            .andExpect(jsonPath("$.vesselGroups[0].name", equalTo("Groupe prioritaire")))
            .andExpect(jsonPath("$.vesselGroups[0].isPriorityGroup", equalTo(true)))
            .andExpect(jsonPath("$.tripReportings[0].type", equalTo("INFRACTION_SUSPICION")))
            .andExpect(jsonPath("$.tripReportings[0].threats[0].natinfCode", equalTo(27689)))

        argumentCaptor<MissionAction>().apply {
            verify(addMissionAction).execute(capture())

            Assertions.assertThat(allValues[0].vesselGroups).isEqualTo(vesselGroups)
            Assertions.assertThat(allValues[0].tripReportings).isEqualTo(tripReportings)
        }
    }

    @Test
    fun `Should create a mission action with a pending infraction having no threat`() {
        // Given
        val dateTime = ZonedDateTime.parse("2023-04-27T16:05:00Z")
        val newMission = TestUtils.getDummyMissionAction(dateTime)
        given(addMissionAction.execute(any())).willReturn(newMission)

        // When
        api
            .perform(
                post("/bff/v1/mission_actions")
                    .content(
                        objectMapper.writeValueAsString(
                            AddMissionActionDataInput(
                                actionDatetimeUtc = dateTime,
                                missionId = 2,
                                vesselId = 2,
                                actionType = MissionActionType.SEA_CONTROL,
                                infractions =
                                    listOf(
                                        MissionActionInfractionDataInput(
                                            infractionType = InfractionType.PENDING,
                                            threats = emptyList(),
                                            comments = "En attente de PV",
                                        ),
                                    ),
                                flagState = CountryCode.FR,
                                userTrigram = "LTH",
                                completion = Completion.TO_COMPLETE,
                            ),
                        ),
                    ).contentType(MediaType.APPLICATION_JSON),
            )
            // Then
            .andExpect(status().isCreated)

        argumentCaptor<MissionAction>().apply {
            verify(addMissionAction).execute(capture())

            val infraction = allValues[0].infractions.single()
            Assertions.assertThat(infraction.infractionType).isEqualTo(InfractionType.PENDING)
            Assertions.assertThat(infraction.comments).isEqualTo("En attente de PV")
            Assertions.assertThat(infraction.natinf).isNull()
            Assertions.assertThat(infraction.threat).isNull()
            Assertions.assertThat(infraction.threatCharacterization).isNull()
        }
    }

    @Test
    fun `Should create a mission action with a pending infraction keeping its threat`() {
        // Given
        val dateTime = ZonedDateTime.parse("2023-04-27T16:05:00Z")
        val newMission = TestUtils.getDummyMissionAction(dateTime)
        given(addMissionAction.execute(any())).willReturn(newMission)

        // When
        api
            .perform(
                post("/bff/v1/mission_actions")
                    .content(
                        objectMapper.writeValueAsString(
                            AddMissionActionDataInput(
                                actionDatetimeUtc = dateTime,
                                missionId = 2,
                                vesselId = 2,
                                actionType = MissionActionType.SEA_CONTROL,
                                infractions =
                                    listOf(
                                        MissionActionInfractionDataInput(
                                            infractionType = InfractionType.PENDING,
                                            threats =
                                                listOf(
                                                    ThreatHierarchyDataInput(
                                                        children =
                                                            listOf(
                                                                ThreatCharacterizationDataInput(
                                                                    children =
                                                                        listOf(
                                                                            NatinfDataInput(
                                                                                label = "27689",
                                                                                value = 27689,
                                                                            ),
                                                                        ),
                                                                    label = "Pêche sans autorisation par navire tiers",
                                                                    value = "Pêche sans autorisation par navire tiers",
                                                                ),
                                                            ),
                                                        label = "Activités INN",
                                                        value = "Activités INN",
                                                    ),
                                                ),
                                            comments = "En attente de PV",
                                        ),
                                    ),
                                flagState = CountryCode.FR,
                                userTrigram = "LTH",
                                completion = Completion.TO_COMPLETE,
                            ),
                        ),
                    ).contentType(MediaType.APPLICATION_JSON),
            )
            // Then
            .andExpect(status().isCreated)

        argumentCaptor<MissionAction>().apply {
            verify(addMissionAction).execute(capture())

            val infraction = allValues[0].infractions.single()
            Assertions.assertThat(infraction.infractionType).isEqualTo(InfractionType.PENDING)
            Assertions.assertThat(infraction.natinf).isEqualTo(27689)
            Assertions.assertThat(infraction.threat).isEqualTo("Activités INN")
            Assertions
                .assertThat(infraction.threatCharacterization)
                .isEqualTo("Pêche sans autorisation par navire tiers")
        }
    }

    @Test
    fun `Should update a mission action`() {
        // Given
        val dateTime = ZonedDateTime.parse("2022-05-05T03:04:05.000Z")
        val newMission = TestUtils.getDummyMissionAction(dateTime).copy(flagState = CountryCode.UNDEFINED)
        given(updateMissionAction.execute(any(), any())).willReturn(newMission)
        given(gearRepository.findByCode("OTB")).willReturn(
            Gear(
                code = "OTB",
                name = "Chaluts de fond à panneaux",
                category = "Chaluts",
                controlType = GearControlType.TRAWL,
            ),
        )

        val gearControl =
            GearControlDataInput(
                gearCode = "OTB",
                gearName = null,
                gearWasControlled = false,
                comments = null,
                control = objectMapper.readTree("""{"type":"TRAWL"}"""),
            )
        // When
        api
            .perform(
                put("/bff/v1/mission_actions/123")
                    .content(
                        objectMapper.writeValueAsString(
                            AddMissionActionDataInput(
                                actionDatetimeUtc = dateTime,
                                missionId = 2,
                                vesselId = 2,
                                actionType = MissionActionType.SEA_CONTROL,
                                infractions =
                                    listOf(
                                        MissionActionInfractionDataInput(
                                            InfractionType.WITH_RECORD,
                                            listOf(
                                                ThreatHierarchyDataInput(
                                                    children =
                                                        listOf(
                                                            ThreatCharacterizationDataInput(
                                                                children =
                                                                    listOf(
                                                                        NatinfDataInput(
                                                                            label = "27689",
                                                                            value = 27689,
                                                                        ),
                                                                    ),
                                                                label = "Pêche sans autorisation par navire tiers",
                                                                value = "Pêche sans autorisation par navire tiers",
                                                            ),
                                                        ),
                                                    label = "Activités INN",
                                                    value = "Activités INN",
                                                ),
                                            ),
                                            "Poids à bord MNZ supérieur de 50% au poids déclaré",
                                        ),
                                        MissionActionInfractionDataInput(
                                            InfractionType.WITH_RECORD,
                                            listOf(
                                                ThreatHierarchyDataInput(
                                                    children =
                                                        listOf(
                                                            ThreatCharacterizationDataInput(
                                                                children =
                                                                    listOf(
                                                                        NatinfDataInput(
                                                                            label = "27689",
                                                                            value = 27689,
                                                                        ),
                                                                    ),
                                                                label = "Pêche sans autorisation par navire tiers",
                                                                value = "Pêche sans autorisation par navire tiers",
                                                            ),
                                                        ),
                                                    label = "Activités INN",
                                                    value = "Activités INN",
                                                ),
                                            ),
                                            "Maille trop petite",
                                        ),
                                    ),
                                faoAreas = listOf("25.6.9", "25.7.9"),
                                segments =
                                    listOf(
                                        FleetSegment(
                                            segment = "WWSS10",
                                            segmentName = "World Wide Segment",
                                        ),
                                    ),
                                gearOnboard = listOf(gearControl),
                                hasSomeGearsSeized = false,
                                hasSomeSpeciesSeized = false,
                                isFromPoseidon = true,
                                flagState = CountryCode.UNDEFINED,
                                userTrigram = "LTH",
                                completion = Completion.TO_COMPLETE,
                            ),
                        ),
                    ).contentType(MediaType.APPLICATION_JSON),
            )
            // Then
            .andExpect(status().isCreated)
            .andExpect(jsonPath("$.missionId", equalTo(2)))
            .andExpect(jsonPath("$.vesselId", equalTo(2)))
            .andExpect(jsonPath("$.flagState", equalTo("UNDEFINED")))
            .andExpect(jsonPath("$.isFromPoseidon", equalTo(true)))
            .andExpect(jsonPath("$.actionDatetimeUtc", equalTo("2022-05-05T03:04:05Z")))
            .andExpect(jsonPath("$.faoAreas[0]", equalTo("25.6.9")))
            .andExpect(jsonPath("$.faoAreas[1]", equalTo("25.7.9")))
            .andExpect(jsonPath("$.segments[0].segment", equalTo("WWSS10")))
            .andExpect(jsonPath("$.segments[0].segmentName", equalTo("World Wide Segment")))
            .andExpect(jsonPath("$.infractions[0].infractionType", equalTo("WITH_RECORD")))
            .andExpect(jsonPath("$.infractions[0].threats[0].label", equalTo("Famille inconnue")))
            .andExpect(jsonPath("$.infractions[0].threats[0].children[0].label", equalTo("Type inconnu")))
            .andExpect(jsonPath("$.infractions[0].threats[0].children[0].children[0].label", equalTo("27689")))
            .andExpect(
                jsonPath(
                    "$.infractions[0].comments",
                    equalTo("Poids à bord MNZ supérieur de 50% au poids déclaré"),
                ),
            )

        runBlocking {
            Mockito.verify(updateMissionAction).execute(eq(123), any())
        }
    }

    @Test
    fun `Should return NOT_FOUND When updating a mission action with an unknown gear code`() {
        // Given
        val dateTime = ZonedDateTime.parse("2022-05-05T03:04:05.000Z")
        given(gearRepository.findByCode("UNKNOWN"))
            .willThrow(CodeNotFoundException("Gear: code UNKNOWN not found"))

        val gearControl =
            GearControlDataInput(
                gearCode = "UNKNOWN",
                gearName = null,
                gearWasControlled = false,
                comments = null,
                control = objectMapper.readTree("""{"type":"TRAWL"}"""),
            )

        // When
        api
            .perform(
                put("/bff/v1/mission_actions/123")
                    .content(
                        objectMapper.writeValueAsString(
                            AddMissionActionDataInput(
                                actionDatetimeUtc = dateTime,
                                missionId = 2,
                                vesselId = 2,
                                actionType = MissionActionType.SEA_CONTROL,
                                gearOnboard = listOf(gearControl),
                                hasSomeGearsSeized = false,
                                hasSomeSpeciesSeized = false,
                                isFromPoseidon = true,
                                flagState = CountryCode.FR,
                                userTrigram = "LTH",
                                completion = Completion.TO_COMPLETE,
                            ),
                        ),
                    ).contentType(MediaType.APPLICATION_JSON),
            )
            // Then
            .andExpect(status().isNotFound)
            .andExpect(jsonPath("$.code", equalTo("NOT_FOUND")))

        runBlocking {
            Mockito.verify(updateMissionAction, Mockito.never()).execute(any(), any())
        }
    }

    @Test
    fun `Should return BAD_REQUEST When updating a mission action with a mismatch between gear code and control type`() {
        // Given
        val dateTime = ZonedDateTime.parse("2022-05-05T03:04:05.000Z")
        given(gearRepository.findByCode("OTB"))
            .willReturn(
                Gear(
                    code = "OTB",
                    name = "Chaluts de fond à panneaux",
                    category = "Chaluts",
                    controlType = GearControlType.TRAWL,
                ),
            )

        val gearControl =
            GearControlDataInput(
                gearCode = "OTB",
                gearName = null,
                gearWasControlled = false,
                comments = null,
                control = objectMapper.readTree("""{"type":"NET"}"""),
            )

        // When
        api
            .perform(
                put("/bff/v1/mission_actions/123")
                    .content(
                        objectMapper.writeValueAsString(
                            AddMissionActionDataInput(
                                actionDatetimeUtc = dateTime,
                                missionId = 2,
                                vesselId = 2,
                                actionType = MissionActionType.SEA_CONTROL,
                                gearOnboard = listOf(gearControl),
                                hasSomeGearsSeized = false,
                                hasSomeSpeciesSeized = false,
                                isFromPoseidon = true,
                                flagState = CountryCode.FR,
                                userTrigram = "LTH",
                                completion = Completion.TO_COMPLETE,
                            ),
                        ),
                    ).contentType(MediaType.APPLICATION_JSON),
            )
            // Then
            .andExpect(status().isBadRequest)

        runBlocking {
            Mockito.verify(updateMissionAction, Mockito.never()).execute(any(), any())
        }
    }

    @Test
    fun `Should return BAD_REQUEST When updating a mission action with a missing control`() {
        // Given
        val gearControl =
            GearControlDataInput(
                gearCode = "OTB",
                gearName = null,
                gearWasControlled = false,
                comments = null,
                control = objectMapper.readTree("""{"type":"TRAWL"}"""),
            )
        val payload = objectMapper.valueToTree<ObjectNode>(missionActionInput(gearControl))
        (payload.get("gearOnboard")[0] as ObjectNode).remove("control")

        // When
        api
            .perform(
                put("/bff/v1/mission_actions/123")
                    .content(objectMapper.writeValueAsString(payload))
                    .contentType(MediaType.APPLICATION_JSON),
            )
            // Then
            .andExpect(status().isBadRequest)

        runBlocking {
            Mockito.verify(updateMissionAction, Mockito.never()).execute(any(), any())
        }
    }

    @Test
    fun `Should return BAD_REQUEST When updating a mission action with a non-object control`() {
        // Given
        givenGear("OTB", GearControlType.TRAWL)
        val gearControl =
            GearControlDataInput(
                gearCode = "OTB",
                gearName = null,
                gearWasControlled = false,
                comments = null,
                control = objectMapper.readTree("""[]"""),
            )

        // When
        putMissionActionWithGearControl(gearControl)
            // Then
            .andExpect(status().isBadRequest)

        runBlocking {
            Mockito.verify(updateMissionAction, Mockito.never()).execute(any(), any())
        }
    }

    @Test
    fun `Should return BAD_REQUEST When updating a mission action with an OTT control missing starboard`() {
        // Given
        givenGear("OTT", GearControlType.OTT)
        val gearControl =
            GearControlDataInput(
                gearCode = "OTT",
                gearName = null,
                gearWasControlled = false,
                comments = null,
                control = objectMapper.readTree("""{"type":"OTT","port":{}}"""),
            )

        // When
        putMissionActionWithGearControl(gearControl)
            // Then
            .andExpect(status().isBadRequest)

        runBlocking {
            Mockito.verify(updateMissionAction, Mockito.never()).execute(any(), any())
        }
    }

    @Test
    fun `Should return BAD_REQUEST When updating a mission action with a wrong control field type`() {
        // Given
        givenGear("OTB", GearControlType.TRAWL)
        val gearControl =
            GearControlDataInput(
                gearCode = "OTB",
                gearName = null,
                gearWasControlled = false,
                comments = null,
                control = objectMapper.readTree("""{"type":"TRAWL","declaredMeshMillimeters":{"invalid":true}}"""),
            )

        // When
        putMissionActionWithGearControl(gearControl)
            // Then
            .andExpect(status().isBadRequest)

        runBlocking {
            Mockito.verify(updateMissionAction, Mockito.never()).execute(any(), any())
        }
    }

    @Test
    fun `Should keep the species onboard tolerance margin When updating a mission action`() {
        // Given
        val dateTime = ZonedDateTime.parse("2022-05-05T03:04:05.000Z")
        given(updateMissionAction.execute(any(), any())).willReturn(TestUtils.getDummyMissionAction(dateTime))

        // When
        api
            .perform(
                put("/bff/v1/mission_actions/123")
                    .content(
                        objectMapper.writeValueAsString(
                            AddMissionActionDataInput(
                                actionDatetimeUtc = dateTime,
                                missionId = 2,
                                vesselId = 2,
                                actionType = MissionActionType.LAND_CONTROL,
                                speciesOnboard =
                                    listOf(
                                        SpeciesOnboardControlDataInput(
                                            speciesCode = "MNZ",
                                            nbFish = null,
                                            declaredWeight = 302.5,
                                            controlledWeight = 450.0,
                                            underSized = false,
                                            underSizedWeight = null,
                                            presentationCodes = listOf("WHL"),
                                            faoZones = listOf("27.8.b"),
                                            toleranceMargin = 10.0,
                                        ),
                                    ),
                                hasSomeGearsSeized = false,
                                hasSomeSpeciesSeized = false,
                                isFromPoseidon = true,
                                flagState = CountryCode.FR,
                                userTrigram = "LTH",
                                completion = Completion.TO_COMPLETE,
                            ),
                        ),
                    ).contentType(MediaType.APPLICATION_JSON),
            )
            // Then
            .andExpect(status().isCreated)

        val actionCaptor = argumentCaptor<MissionAction>()
        Mockito.verify(updateMissionAction).execute(eq(123), actionCaptor.capture())
        Assertions.assertThat(actionCaptor.firstValue.speciesOnboard).hasSize(1)
        Assertions
            .assertThat(
                actionCaptor.firstValue.speciesOnboard
                    .first()
                    .toleranceMargin,
            ).isEqualTo(10.0)
    }

    @Test
    fun `Should update a mission action with a missing flagState`() {
        // Given
        val dateTime = ZonedDateTime.parse("2022-05-05T03:04:05.000Z")
        val newMission = TestUtils.getDummyMissionAction(dateTime).copy(flagState = CountryCode.UNDEFINED)
        given(updateMissionAction.execute(any(), any())).willReturn(newMission)

        // When
        api
            .perform(
                put("/bff/v1/mission_actions/123")
                    .content(
                        """
                        {
                            "id": 3540,
                            "vesselId": 1778775,
                            "vesselName": "TEST",
                            "internalReferenceNumber": "FRA000936666",
                            "externalReferenceNumber": "SEGESGES",
                            "ircs": "FEFGEGSGE",
                            "flagState": null,
                            "districtCode": "AD",
                            "faoAreas": [],
                            "userTrigram": "LTH",
                            "completion": "COMPLETED",
                            "flightGoals": [],
                            "missionId": 10556,
                            "actionType": "OBSERVATION",
                            "actionDatetimeUtc": "2024-02-01T14:29:00Z"
                        }
                        """.trimIndent(),
                    ).contentType(MediaType.APPLICATION_JSON),
            )
            // Then
            .andExpect(status().isCreated)
    }

    @Test
    fun `Should delete a mission action`() {
        // When
        api
            .perform(delete("/bff/v1/mission_actions/2"))
            // Then
            .andExpect(status().isNoContent())

        Mockito.verify(deleteMissionAction).execute(2)
    }

    @Test
    fun `Should return a 400 with an explicit code When the mission action to delete is locked`() {
        // Given
        given(deleteMissionAction.execute(any())).willThrow(
            BackendUsageException(BackendUsageErrorCode.MISSION_ACTION_LOCKED),
        )

        // When
        api
            .perform(delete("/bff/v1/mission_actions/2"))
            // Then
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.code", equalTo("MISSION_ACTION_LOCKED")))
    }

    @Test
    fun `Should get the lock state of the actions of a mission`() {
        // Given
        given(getMissionActionsLocks.execute(35)).willReturn(
            listOf(
                MissionActionLock(
                    id = 1,
                    isLocked = true,
                    lastLockDatetimeUtc = ZonedDateTime.parse("2023-01-02T10:00:00Z"),
                ),
                MissionActionLock(id = 2, isLocked = false, lastLockDatetimeUtc = null),
            ),
        )

        // When
        api
            .perform(get("/bff/v1/mission_actions/locks?missionId=35"))
            // Then
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.length()", equalTo(2)))
            .andExpect(jsonPath("$[0].id", equalTo(1)))
            .andExpect(jsonPath("$[0].isLocked", equalTo(true)))
            .andExpect(jsonPath("$[0].lastLockDatetimeUtc", equalTo("2023-01-02T10:00:00Z")))
            .andExpect(jsonPath("$[1].isLocked", equalTo(false)))
            .andExpect(jsonPath("$[1].lastLockDatetimeUtc").doesNotExist())
    }

    @Test
    fun `Should get all activity reports for a given date range and JDP`() {
        // Given
        runBlocking {
            given(getActivityReports.execute(any(), any(), any())).willReturn(
                ActivityReports(
                    activityReports =
                        listOf(
                            ActivityReport(
                                action =
                                    MissionAction(
                                        1,
                                        1,
                                        1,
                                        actionType = MissionActionType.SEA_CONTROL,
                                        actionDatetimeUtc = ZonedDateTime.now(),
                                        isDeleted = false,
                                        hasSomeGearsSeized = false,
                                        hasSomeSpeciesSeized = false,
                                        isFromPoseidon = true,
                                        flagState = CountryCode.FR,
                                        userTrigram = "LTH",
                                        completion = Completion.TO_COMPLETE,
                                    ),
                                activityCode = ActivityCode.FIS,
                                vesselNationalIdentifier = "AYFR000654",
                                controlUnits = listOf(LegacyControlUnit(1234, "DIRM", false, "Cross Etel", listOf())),
                                faoArea = "27.7.c",
                                segment = "NS01",
                                vessel =
                                    Vessel(
                                        id = 1,
                                        internalReferenceNumber = "FR00022680",
                                        vesselName = "MY AWESOME VESSEL",
                                        flagState = CountryCode.FR,
                                        declaredFishingGears = listOf("Trémails"),
                                        vesselType = "Fishing",
                                        districtCode = "AY",
                                        hasLogbookEsacapt = false,
                                    ),
                                infractions =
                                    listOf(
                                        ActivityReportInfraction(
                                            isrCode = "AUT-020",
                                            isrName = "Licence and authorisation",
                                        ),
                                        ActivityReportInfraction(
                                            isrCode = "VAM-020",
                                            isrName = "Automatic Identification System (AIS)",
                                        ),
                                    ),
                            ),
                        ),
                    jdpSpecies = listOf("BSS", "MAK", "LTH"),
                ),
            )
        }

        // When
        api
            .perform(
                get(
                    "/bff/v1/mission_actions/controls/activity_reports?beforeDateTime=2020-05-04T03:04:05.000Z&afterDateTime=2020-03-04T03:04:05.000Z&jdp=MEDITERRANEAN_AND_EASTERN_ATLANTIC",
                ),
            )
            // Then
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.activityReports.length()", equalTo(1)))
            .andExpect(jsonPath("$.activityReports[0].action.id", equalTo(1)))
            .andExpect(jsonPath("$.activityReports[0].activityCode", equalTo("FIS")))
            .andExpect(jsonPath("$.activityReports[0].vesselNationalIdentifier", equalTo("AYFR000654")))
            .andExpect(jsonPath("$.activityReports[0].controlUnits[0].id", equalTo(1234)))
            .andExpect(jsonPath("$.activityReports[0].vessel.vesselId", equalTo(1)))
            .andExpect(jsonPath("$.activityReports[0].infractions.length()", equalTo(2)))
            .andExpect(jsonPath("$.activityReports[0].infractions[0].isrCode", equalTo("AUT-020")))
            .andExpect(jsonPath("$.activityReports[0].infractions[0].isrName", equalTo("Licence and authorisation")))
            .andExpect(jsonPath("$.activityReports[0].infractions[1].isrCode", equalTo("VAM-020")))
            .andExpect(
                jsonPath(
                    "$.activityReports[0].infractions[1].isrName",
                    equalTo("Automatic Identification System (AIS)"),
                ),
            ).andExpect(jsonPath("$.jdpSpecies.length()", equalTo(3)))
            .andExpect(jsonPath("$.jdpSpecies[0]", equalTo("BSS")))

        runBlocking {
            Mockito.verify(getActivityReports).execute(
                ZonedDateTime.parse("2020-05-04T03:04:05Z"),
                ZonedDateTime.parse("2020-03-04T03:04:05Z"),
                JointDeploymentPlan.MEDITERRANEAN_AND_EASTERN_ATLANTIC,
            )
        }
    }
}
