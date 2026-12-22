package fr.gouv.cnsp.monitorfish.infrastructure.database.repositories

import com.neovisionaries.i18n.CountryCode
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.Completion
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.ControlCheck
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.EmptyData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GearControl
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GoodsDestination
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.InfractionType
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionAction
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionReporting
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionReportingThreat
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionType
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionActionVesselGroup
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.SpeciesOnboardControl
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.TrawlData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.WeighingDerogationType
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.WeightControlMethod
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.WireType
import fr.gouv.cnsp.monitorfish.domain.entities.reporting.ReportingType
import fr.gouv.cnsp.monitorfish.domain.entities.vessel_group.GroupType
import fr.gouv.cnsp.monitorfish.infrastructure.database.repositories.TestUtils.getDummyMissionAction
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.catchThrowable
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.transaction.annotation.Transactional
import java.time.ZoneId
import java.time.ZoneOffset
import java.time.ZonedDateTime

class JpaMissionActionRepositoryITests : AbstractDBTests() {
    @Autowired
    private lateinit var jpaMissionActionsRepository: JpaMissionActionsRepository

    @Test
    @Transactional
    fun `findVesselMissionActionsAfterDateTime Should filter vessel's controls around the date time`() {
        // Given
        // This test is written to prevent time zone error
        val dateTime = ZonedDateTime.of(2019, 1, 18, 7, 19, 45, 45, ZoneOffset.UTC)

        // When
        val controls = jpaMissionActionsRepository.findVesselMissionActionsAfterDateTime(1, dateTime)

        // Then
        assertThat(controls).hasSize(6)
    }

    @Test
    @Transactional
    fun `findVesselMissionActionsAfterDateTime Should return all vessel's controls after a date time`() {
        // Given
        val dateTime =
            ZonedDateTime
                .now()
                .minusYears(1)
                .minusMonths(1)

        // When
        val controls = jpaMissionActionsRepository.findVesselMissionActionsAfterDateTime(1, dateTime)

        // Then
        assertThat(controls).hasSize(2)
        val firstControl = controls.first()

        assertThat(firstControl.emitsVms).isEqualTo(
            ControlCheck.YES,
        )
        assertThat(firstControl.emitsAis).isEqualTo(
            ControlCheck.NOT_APPLICABLE,
        )
        assertThat(firstControl.logbookMatchesActivity).isEqualTo(
            ControlCheck.NO,
        )
        assertThat(firstControl.speciesWeightControlled).isEqualTo(ControlCheck.YES)
        assertThat(firstControl.speciesSizeControlled).isEqualTo(ControlCheck.YES)
        assertThat(firstControl.separateStowageOfPreservedSpecies).isEqualTo(
            ControlCheck.YES,
        )
        assertThat(firstControl.propulsionEnginePowerControl).isEqualTo(ControlCheck.YES)
        assertThat(firstControl.gangwayPresentAndCompliant).isEqualTo(ControlCheck.YES)
        assertThat(firstControl.europeanFishingLicenceValid).isEqualTo(ControlCheck.NO)
        assertThat(firstControl.stowagePlanPresent).isEqualTo(ControlCheck.YES)
        assertThat(firstControl.onboardWeighingPermit).isEqualTo(ControlCheck.YES)
        assertThat(firstControl.weighingCertificateAndSystemsValid).isEqualTo(ControlCheck.NOT_APPLICABLE)
        assertThat(firstControl.underSizedSeparateStowage).isEqualTo(ControlCheck.YES)
        assertThat(firstControl.underSizedSeparateRecording).isEqualTo(ControlCheck.NO)
        assertThat(firstControl.faoAreas).hasSize(2)
        assertThat(firstControl.faoAreas.first()).isEqualTo("27.7.d")
        assertThat(firstControl.faoAreas.last()).isEqualTo("27.7.e")
        assertThat(firstControl.licencesAndLogbookObservations).isEqualTo(
            "C'est pas très très bien réglo toute cette poissecalle non déclarée",
        )
        assertThat(firstControl.infractions).hasSize(6)
        assertThat(firstControl.infractions.first().infractionType).isEqualTo(
            InfractionType.WITH_RECORD,
        )
        assertThat(firstControl.infractions.first().natinf).isEqualTo(23581)
        assertThat(firstControl.infractions.first().comments).isEqualTo("Maille trop petite")
        assertThat(firstControl.infractions[2].natinf).isEqualTo(28346)
        assertThat(firstControl.infractions[2].comments).isEqualTo("Sous taille de 8cm")
        assertThat(firstControl.speciesObservations).isEqualTo("Saisie de l'ensemble des captures à bord")
        assertThat(firstControl.seizureAndDiversion).isTrue
        assertThat(firstControl.infractions[3].infractionType).isEqualTo(
            InfractionType.WITH_RECORD,
        )
        assertThat(firstControl.infractions[3].natinf).isEqualTo(23588)
        assertThat(firstControl.infractions[3].comments).isEqualTo(
            "Chalutage répété dans les 3 milles sur Piste VMS - confirmé de visu",
        )
        assertThat(firstControl.infractions.last().infractionType).isEqualTo(
            InfractionType.WITH_RECORD,
        )
        assertThat(firstControl.infractions.last().natinf).isEqualTo(27689)
        assertThat(firstControl.infractions.last().comments).contains(
            "Poids à bord MNZ supérieur de 50% au poids déclaré",
        )
        assertThat(firstControl.numberOfVesselsFlownOver).isNull()
        assertThat(firstControl.unitWithoutOmegaGauge).isFalse
        assertThat(firstControl.controlQualityComments).isEqualTo("Ciblage CNSP non respecté")
        assertThat(firstControl.userTrigram).isEqualTo("DEF")
        assertThat(firstControl.segments).hasSize(2)
        assertThat(firstControl.segments.first().segment).isEqualTo("SWW04")
        assertThat(firstControl.segments.first().segmentName).isEqualTo("Midwater trawls")
        assertThat(firstControl.facade).isEqualTo("NAMO")
        assertThat(firstControl.longitude).isEqualTo(-0.52)
        assertThat(firstControl.latitude).isEqualTo(47.44)
        assertThat(firstControl.portLocode).isNull()
        assertThat(firstControl.isPrioritized).isFalse
        assertThat(firstControl.seizureAndDiversion).isTrue
        assertThat(firstControl.seizureAndDiversionComments).isEqualTo("Saisie de la pêche")
        assertThat(firstControl.otherComments).isEqualTo("Commentaires post contrôle")
        assertThat(firstControl.gearOnboard).hasSize(2)
        assertThat(firstControl.gearOnboard.first().gearCode).isEqualTo("OTB")
        assertThat(firstControl.gearOnboard.first().gearWasControlled).isFalse
        assertThat(firstControl.gearOnboard.first().gearMarkingIsCompliant).isEqualTo(ControlCheck.YES)
        val firstGearControl = firstControl.gearOnboard.first().control as TrawlData
        assertThat(firstGearControl.declaredMeshMillimeters).isEqualTo(60.0)
        assertThat(firstGearControl.controlledMeshMillimeters).isNull()
        assertThat(firstGearControl.declaredAverageWireThicknessMillimeters).isNull()
        assertThat(firstGearControl.declaredWireType).isNull()
        assertThat(firstControl.speciesOnboard).hasSize(2)
        assertThat(firstControl.speciesOnboard.first().speciesCode).isEqualTo("MNZ")
        assertThat(firstControl.speciesOnboard.first().declaredWeight).isEqualTo(302.5)
        assertThat(firstControl.speciesOnboard.first().controlledWeight).isEqualTo(450.0)
        assertThat(firstControl.speciesOnboard.first().nbFish).isNull()
        assertThat(firstControl.speciesOnboard.first().underSized).isTrue
        assertThat(firstControl.controlUnits).hasSize(0)
        assertThat(firstControl.actionType).isEqualTo(MissionActionType.SEA_CONTROL)
    }

    @Test
    @Transactional
    fun `findVesselMissionActionsAfterDateTime Should return no vessel controls before a date time`() {
        // Given
        val dateTime = ZonedDateTime.now().plusYears(2)

        // When
        val controls = jpaMissionActionsRepository.findVesselMissionActionsAfterDateTime(1, dateTime)

        // Then
        assertThat(controls).hasSize(0)
    }

    @Test
    @Transactional
    fun `save Should save a new mission action`() {
        // Given
        val dateTime = ZonedDateTime.now(ZoneId.of("UTC"))
        val newMission = getDummyMissionAction(dateTime)

        // When
        val missionAction = jpaMissionActionsRepository.save(newMission)
        val loaded = jpaMissionActionsRepository.findById(missionAction.id!!)

        // Then
        assertThat(missionAction.id).isNotNull()
        assertThat(missionAction.actionDatetimeUtc).isEqualTo(dateTime)
        assertThat(missionAction.userTrigram).isEqualTo("DEF")
        // The land control obligation checks round-trip correctly
        assertThat(loaded.vmsEmissionControlBeforeArrival).isEqualTo(ControlCheck.YES)
        assertThat(loaded.portEntranceAndLandingAuthorized).isEqualTo(ControlCheck.NO)
        // The land control species checks round-trip correctly
        assertThat(loaded.weightControlMethod).isEqualTo(WeightControlMethod.WEIGHING)
        assertThat(loaded.approvedWeighingOperatorInformation).isEqualTo(ControlCheck.NOT_APPLICABLE)
        assertThat(loaded.holdControlledAfterUnloading).isEqualTo(ControlCheck.YES)
        assertThat(loaded.weighingDerogation).isEqualTo(ControlCheck.YES)
        assertThat(loaded.weighingDerogationType).isEqualTo(WeighingDerogationType.WEIGHING_AFTER_TRANSPORT)
        assertThat(loaded.weighingDerogationValid).isEqualTo(ControlCheck.NO)
        assertThat(loaded.goodsDestination).isEqualTo(GoodsDestination.OTHER_MEMBER_STATE)
    }

    @Test
    @Transactional
    fun `save Should persist GearControl wire fields and round-trip them correctly`() {
        // Given
        val dateTime = ZonedDateTime.now(ZoneId.of("UTC"))
        val gearControl =
            GearControl().also {
                it.gearCode = "OTB"
                it.gearName = "Chaluts de fond à panneaux"
                it.gearWasControlled = true
                it.gearMarkingIsCompliant = ControlCheck.YES
                it.control =
                    TrawlData(declaredAverageWireThicknessMillimeters = 1.5, declaredWireType = WireType.SINGLE)
            }
        val newMission = getDummyMissionAction(dateTime).copy(gearOnboard = listOf(gearControl))

        // When
        val saved = jpaMissionActionsRepository.save(newMission)
        val loaded = jpaMissionActionsRepository.findById(saved.id!!)

        // Then
        assertThat(loaded.gearOnboard).hasSize(1)
        val loadedGear = loaded.gearOnboard.first()
        assertThat(loadedGear.gearCode).isEqualTo("OTB")
        assertThat(loadedGear.gearMarkingIsCompliant).isEqualTo(ControlCheck.YES)
        val loadedControl = loadedGear.control as TrawlData
        assertThat(loadedControl.declaredAverageWireThicknessMillimeters).isEqualTo(1.5)
        assertThat(loadedControl.declaredWireType).isEqualTo(WireType.SINGLE)
    }

    @Test
    @Transactional
    fun `save Should persist EmptyData gear control and round-trip it correctly`() {
        // Given
        val dateTime = ZonedDateTime.now(ZoneId.of("UTC"))
        val gearControl =
            GearControl().also {
                it.gearCode = "MIS"
                it.gearName = "Engin divers"
                it.gearWasControlled = false
                it.gearMarkingIsCompliant = ControlCheck.NO
                it.control = EmptyData
            }
        val newMission = getDummyMissionAction(dateTime).copy(gearOnboard = listOf(gearControl))

        // When
        val saved = jpaMissionActionsRepository.save(newMission)
        val loaded = jpaMissionActionsRepository.findById(saved.id!!)

        // Then
        assertThat(loaded.gearOnboard).hasSize(1)
        val loadedGear = loaded.gearOnboard.first()
        assertThat(loadedGear.gearCode).isEqualTo("MIS")
        assertThat(loadedGear.control).isEqualTo(EmptyData)
    }

    @Test
    @Transactional
    fun `save Should persist the species onboard tolerance margin and round-trip it correctly`() {
        // Given
        val dateTime = ZonedDateTime.now(ZoneId.of("UTC"))
        val speciesOnboard =
            SpeciesOnboardControl().also {
                it.speciesCode = "MNZ"
                it.declaredWeight = 302.5
                it.controlledWeight = 450.0
                it.toleranceMargin = 10.0
            }
        val newMission = getDummyMissionAction(dateTime).copy(speciesOnboard = listOf(speciesOnboard))

        // When
        val saved = jpaMissionActionsRepository.save(newMission)
        val loaded = jpaMissionActionsRepository.findById(saved.id!!)

        // Then
        assertThat(loaded.speciesOnboard).hasSize(1)
        val loadedSpecies = loaded.speciesOnboard.first()
        assertThat(loadedSpecies.speciesCode).isEqualTo("MNZ")
        assertThat(loadedSpecies.declaredWeight).isEqualTo(302.5)
        assertThat(loadedSpecies.toleranceMargin).isEqualTo(10.0)
    }

    @Test
    @Transactional
    fun `save Should persist the e-ISR mode and round-trip it correctly`() {
        // Given
        val dateTime = ZonedDateTime.now(ZoneId.of("UTC"))
        val newMission = getDummyMissionAction(dateTime).copy(isEISR = true)

        // When
        val saved = jpaMissionActionsRepository.save(newMission)
        val loaded = jpaMissionActionsRepository.findById(saved.id!!)

        // Then
        assertThat(loaded.isEISR).isTrue()
    }

    @Test
    @Transactional
    fun `save Should default the e-ISR mode to null When not provided`() {
        // Given
        val dateTime = ZonedDateTime.now(ZoneId.of("UTC"))
        val newMission = getDummyMissionAction(dateTime)

        // When
        val saved = jpaMissionActionsRepository.save(newMission)
        val loaded = jpaMissionActionsRepository.findById(saved.id!!)

        // Then
        assertThat(loaded.isEISR).isNull()
    }

    @Test
    @Transactional
    fun `save Should persist the lock fields and round-trip them correctly`() {
        // Given
        val dateTime = ZonedDateTime.now(ZoneId.of("UTC"))
        val lastLockDatetimeUtc = ZonedDateTime.parse("2026-11-18T10:00:00Z")
        val newMission =
            getDummyMissionAction(dateTime).copy(
                isLocked = true,
                lastLockDatetimeUtc = lastLockDatetimeUtc,
            )

        // When
        val saved = jpaMissionActionsRepository.save(newMission)
        val loaded = jpaMissionActionsRepository.findById(saved.id!!)

        // Then
        assertThat(loaded.isLocked).isTrue()
        assertThat(loaded.lastLockDatetimeUtc).isEqualTo(lastLockDatetimeUtc)
    }

    @Test
    @Transactional
    fun `save Should default the lock fields to null When not provided`() {
        // Given
        val dateTime = ZonedDateTime.now(ZoneId.of("UTC"))
        val newMission = getDummyMissionAction(dateTime)

        // When
        val saved = jpaMissionActionsRepository.save(newMission)
        val loaded = jpaMissionActionsRepository.findById(saved.id!!)

        // Then
        assertThat(loaded.isLocked).isNull()
        assertThat(loaded.lastLockDatetimeUtc).isNull()
    }

    @Test
    @Transactional
    fun `save Should persist the vesselGroups and tripReportings snapshot and round-trip it intact`() {
        // Given
        val dateTime = ZonedDateTime.now(ZoneId.of("UTC"))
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
                    title = "Suspicion d'infraction",
                    threats =
                        listOf(
                            MissionActionReportingThreat(
                                natinfCode = 27689,
                                threat = "Pêche sans autorisation",
                            ),
                        ),
                ),
            )
        val newMission =
            getDummyMissionAction(dateTime).copy(
                vesselGroups = vesselGroups,
                tripReportings = tripReportings,
            )

        // When
        val saved = jpaMissionActionsRepository.save(newMission)
        val loaded = jpaMissionActionsRepository.findById(saved.id!!)

        // Then the frozen snapshot (groups and reportings with their threats) is stored and read back intact
        assertThat(loaded.vesselGroups).isEqualTo(vesselGroups)
        assertThat(loaded.tripReportings).isEqualTo(tripReportings)
    }

    @Test
    @Transactional
    fun `save Should default the vesselGroups and tripReportings snapshot to an empty array When not provided`() {
        // Given
        val dateTime = ZonedDateTime.now(ZoneId.of("UTC"))
        val newMission = getDummyMissionAction(dateTime)

        // When
        val saved = jpaMissionActionsRepository.save(newMission)
        val loaded = jpaMissionActionsRepository.findById(saved.id!!)

        // Then
        assertThat(loaded.vesselGroups).isEmpty()
        assertThat(loaded.tripReportings).isEmpty()
    }

    @Test
    @Transactional
    fun `save Should throw an exception When save a new mission action with bad facade`() {
        // Given
        val dateTime = ZonedDateTime.now(ZoneId.of("UTC"))
        val newMission = getDummyMissionAction(dateTime)

        // When
        val throwable =
            catchThrowable {
                jpaMissionActionsRepository.save(newMission.copy(facade = "BAD_FACADE"))
            }

        // Then
        assertThat(throwable).isNotNull()
        assertThat(throwable.message).contains("Seafront BAD_FACADE not found.")
    }

    @Test
    @Transactional
    fun `save Should update an existing mission action`() {
        // Given
        val expectedId = 2
        val existingAction = jpaMissionActionsRepository.findById(expectedId)
        assertThat(existingAction.latitude).isEqualTo(47.44)
        assertThat(existingAction.longitude).isEqualTo(-0.52)
        val updatedMission = existingAction.copy(isDeleted = true, isFromPoseidon = true)

        // When
        val updatedMissionAction = jpaMissionActionsRepository.save(updatedMission)

        // Then
        assertThat(updatedMissionAction.id).isEqualTo(expectedId)
        assertThat(updatedMissionAction.isDeleted).isTrue()
        assertThat(updatedMissionAction.isFromPoseidon).isTrue()
        assertThat(updatedMissionAction.latitude).isEqualTo(47.44)
        assertThat(updatedMissionAction.longitude).isEqualTo(-0.52)
    }

    @Test
    @Transactional
    fun `save Should update another mission action When findById is not used to find the existing entity`() {
        // Given
        val expectedId = 9
        val existingAction = jpaMissionActionsRepository.findById(expectedId)
        assertThat(existingAction.internalReferenceNumber).isNull()

        val actionToUpdate =
            MissionAction(
                actionDatetimeUtc = ZonedDateTime.now(),
                actionType = MissionActionType.SEA_CONTROL,
                controlQualityComments = null,
                controlUnits = listOf(),
                districtCode = null,
                emitsAis = null,
                emitsVms = ControlCheck.NOT_APPLICABLE,
                externalReferenceNumber = "DONTSINK",
                facade = "Sud Océan Indien",
                faoAreas = listOf(),
                flagState = CountryCode.FR,
                flightGoals = listOf(),
                gearOnboard = listOf(),
                id = expectedId,
                internalReferenceNumber = "FAK000999999",
                ircs = "CALLME",
                latitude = 49.44,
                licencesAndLogbookObservations = null,
                licencesMatchActivity = ControlCheck.NOT_APPLICABLE,
                logbookMatchesActivity = ControlCheck.NOT_APPLICABLE,
                longitude = -0.56,
                missionId = 34,
                numberOfVesselsFlownOver = null,
                otherComments = "Commentaires post contrôle",
                portLocode = null,
                portName = null,
                segments = listOf(),
                seizureAndDiversion = false,
                seizureAndDiversionComments = null,
                separateStowageOfPreservedSpecies = ControlCheck.NO,
                infractions = listOf(),
                speciesObservations = null,
                speciesOnboard = listOf(),
                speciesSizeControlled = null,
                speciesWeightControlled = null,
                unitWithoutOmegaGauge = false,
                userTrigram = "JKL",
                vesselId = 1,
                vesselName = "PHENOMENE",
                isPrioritized = true,
                isDeleted = false,
                hasSomeGearsSeized = false,
                hasSomeSpeciesSeized = false,
                completedBy = "XYZ",
                isFromPoseidon = false,
                completion = Completion.TO_COMPLETE,
            )

        // When
        val updatedMissionAction = jpaMissionActionsRepository.save(actionToUpdate)

        // Then
        assertThat(updatedMissionAction.id).isEqualTo(expectedId)
        assertThat(updatedMissionAction.internalReferenceNumber).isEqualTo("FAK000999999")

        val updatedActionWithFindById = jpaMissionActionsRepository.findById(expectedId)
        assertThat(updatedActionWithFindById.internalReferenceNumber).isEqualTo("FAK000999999")
    }

    @Test
    @Transactional
    fun `findByMissionId Should return actions of a given mission`() {
        // When
        val actions = jpaMissionActionsRepository.findByMissionId(6)

        // Then
        assertThat(actions).hasSize(2)
        assertThat(actions.last().actionDatetimeUtc).isEqualTo(ZonedDateTime.parse("2021-02-10T12:11:18.884456Z"))
        assertThat(actions.last().actionType).isEqualTo(MissionActionType.AIR_CONTROL)
    }

    @Test
    @Transactional
    fun `findMissionActionsIn Should return all mission actions with multiple mission ids`() {
        // When
        val actions = jpaMissionActionsRepository.findMissionActionsIn(listOf(1, 2, 3, 34))

        // Then
        assertThat(actions).hasSize(4)
        assertThat(actions.first().vesselName).isEqualTo("PHENOMENE")
        assertThat(actions.first().internalReferenceNumber).isEqualTo("FAK000999999")
    }

    @Test
    @Transactional
    fun `findControlsInDates Should return controls included in dates`() {
        // Given
        val afterDateTime = ZonedDateTime.now().minusWeeks(2)
        val beforeDateTime = ZonedDateTime.now().plusWeeks(1)

        // When
        val controls = jpaMissionActionsRepository.findSeaLandAndAirControlBetweenDates(beforeDateTime, afterDateTime)

        // Then
        assertThat(controls).hasSize(1)
        assertThat(controls.first().id).isEqualTo(2)
        assertThat(controls.first().internalReferenceNumber).isEqualTo("FAK000999999")
        assertThat(controls.first().missionId).isEqualTo(2)
    }

    @Test
    @Transactional
    fun `findControlsInDates Should return controls included in old dates`() {
        // Given
        val beforeDateTime = ZonedDateTime.now().minusYears(4)
        val afterDateTime = ZonedDateTime.now().minusYears(4).minusWeeks(2)

        // When
        val controls = jpaMissionActionsRepository.findSeaLandAndAirControlBetweenDates(beforeDateTime, afterDateTime)

        // Then
        assertThat(controls).hasSize(1)
        assertThat(controls.first().id).isEqualTo(5)
        assertThat(controls.first().internalReferenceNumber).isEqualTo("FAK000999999")
        assertThat(controls.first().missionId).isEqualTo(5)
    }

    @Test
    @Transactional
    fun `findLocksByMissionId Should return the lock state of the mission actions`() {
        // When
        val locks = jpaMissionActionsRepository.findLocksByMissionId(35)

        // Then
        assertThat(locks).hasSize(3)
        assertThat(locks).allSatisfy {
            assertThat(it.isLocked).isTrue()
            assertThat(it.lastLockDatetimeUtc).isEqualTo(ZonedDateTime.parse("2023-01-02T10:00:00Z"))
        }
    }

    @Test
    @Transactional
    fun `findLocksByMissionId Should return the unlocked and not deleted mission actions`() {
        // When
        val locks = jpaMissionActionsRepository.findLocksByMissionId(34)

        // Then
        assertThat(locks.map { it.id })
            .containsExactlyInAnyOrderElementsOf(jpaMissionActionsRepository.findByMissionId(34).map { it.id })
        assertThat(locks).isNotEmpty.allSatisfy {
            assertThat(it.isLocked).isFalse()
            assertThat(it.lastLockDatetimeUtc).isNull()
        }
    }
}
