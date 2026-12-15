package fr.gouv.cnsp.monitorfish.infrastructure.database.repositories

import com.neovisionaries.i18n.CountryCode
import fr.gouv.cnsp.monitorfish.config.MapperConfiguration
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.LogbookCatchType
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.LogbookMessagePurpose
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.LogbookOperationType
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.Acknowledgment
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.COE
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.COX
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.CPS
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.CRO
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.DEP
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.DIS
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.EOF
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.FAR
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.LAN
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.PNO
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.RTP
import fr.gouv.cnsp.monitorfish.domain.entities.prior_notification.filters.PriorNotificationsFilter
import fr.gouv.cnsp.monitorfish.infrastructure.cache.CacheName
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.within
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.cache.CacheManager
import org.springframework.context.annotation.Import
import org.springframework.transaction.annotation.Transactional
import java.time.ZoneOffset.UTC
import java.time.ZonedDateTime
import java.time.temporal.ChronoUnit

@Import(MapperConfiguration::class)
@SpringBootTest
class JpaLogbookReportRepositoryITests : AbstractDBTests() {
    @Autowired
    private lateinit var jpaLogbookReportRepository: JpaLogbookReportRepository

    @Autowired
    private lateinit var jpaLogbookRawMessageRepository: JpaLogbookRawMessageRepository

    @Autowired
    private lateinit var jpaRiskFactorRepository: JpaRiskFactorRepository

    @Autowired
    private lateinit var jpaVesselRepository: JpaVesselRepository

    @Autowired
    lateinit var cacheManager: CacheManager

    @BeforeEach
    fun setup() {
        cacheManager.getCache(CacheName.ALL_TRIPS)?.clear()
        cacheManager.getCache(CacheName.LAST_DEP_CURRENT_TRIPS_BY_CFR)?.clear()
        cacheManager.getCache(CacheName.LAST_LOGBOOK_OPERATION_DATETIME_UTC)?.clear()
        cacheManager.getCache(CacheName.LOGBOOK_MESSAGES)?.clear()
        cacheManager.getCache(CacheName.LOGBOOK_PNO_TYPES)?.clear()
        cacheManager.getCache(CacheName.PNO_FOR_ACTIVE_VESSELS)?.clear()
        cacheManager.getCache(CacheName.PNO_TO_VERIFY)?.clear()
    }

    @AfterEach
    fun after() {
        jpaLogbookReportRepository.deleteAll()
    }

    /**
     *                               Trips overlap in test data (see V666.5__Insert_logbook.sql)
     *
     *        <- 2019-01-18T11:45Z
     *        +----------------------------------+
     *        | Trip number 13                   |
     *        +----------------------------------+
     *                        2019-02-23T13:08Z ->
     *
     *                                <- 2019-02-17T01:05Z
     *                                +--------------------------------------+
     *                                | Trip number 14                       |
     *                                +--------------------------------------+
     *                                                    2019-10-15T12:01Z ->
     *
     *                                                                            <- 2019-10-11T01:06Z
     *                                                                            +------------------------+
     *                                                                            | Trip number 15         |
     *                                                                            +------------------------+
     *                                                                                  2019-10-22T11:06Z ->
     */

    @Test
    @Transactional
    fun `findAllTrips Should retrieve all trips When the CFR is given`() {
        val trips = jpaLogbookReportRepository.findAllTrips("FAK000999999")
        assertThat(trips.size).isEqualTo(4)
    }

    @Test
    @Transactional
    fun `findAllMessagesByTripNumberBetweenOperationDates Should deserialize the catchType of FAR catches`() {
        // When
        val messages =
            jpaLogbookReportRepository.findAllMessagesByTripNumberBetweenOperationDates(
                "ABC000042310",
                ZonedDateTime.now().minusDays(3),
                ZonedDateTime.now(),
                "20261210",
            )

        // Then
        val far = messages.single { it.messageType == "FAR" }.message as FAR
        val catches = far.hauls.single().catches
        assertThat(catches).hasSize(6)
        // `catchType` omitted: assumed to be ONBOARD
        val omittedCatchType = catches.single { it.species == "ANF" }
        assertThat(omittedCatchType.catchType).isNull()
        assertThat(omittedCatchType.isOnboard).isTrue()
        assertThat(catches.single { it.species == "RJU" }.catchType).isEqualTo(LogbookCatchType.ONBOARD)
        assertThat(catches.single { it.species == "HOM" }.catchType).isEqualTo(LogbookCatchType.DISCARDED)
        assertThat(catches.single { it.species == "SCL" }.catchType).isEqualTo(LogbookCatchType.DEMINIMIS)
        assertThat(catches.single { it.species == "SOL" }.catchType).isEqualTo(LogbookCatchType.RELEASED)
        assertThat(catches.filter { it.isOnboard }.map { it.species }).containsExactlyInAnyOrder("ANF", "RJU", "SYC")
    }

    @Test
    @Transactional
    fun `findAllMessagesByTripNumberBetweenDates Should retrieve all messages When the CFR is given`() {
        // Given
        val lastDepartureDate = ZonedDateTime.of(2019, 10, 11, 0, 4, 0, 0, UTC)
        val now = ZonedDateTime.now()

        // When
        val messages =
            jpaLogbookReportRepository
                .findAllMessagesByTripNumberBetweenOperationDates("FAK000999999", lastDepartureDate, now, "9463715")

        // Then
        assertThat(messages).hasSize(23)

        // LAN
        assertThat(messages[1].message).isInstanceOf(LAN::class.java)
        val lanMessage = messages[1].message as LAN
        assertThat(lanMessage.port).isEqualTo("AEAJM")
        assertThat(lanMessage.sender).isEqualTo("MAS")
        assertThat(lanMessage.catchLanded).hasSize(6)
        assertThat(lanMessage.landingDateTime).isAfter(ZonedDateTime.now().minusDays(5))

        // RTP
        assertThat(messages[2].message).isInstanceOf(RTP::class.java)
        val rtpMessage = messages[2].message as RTP
        assertThat(rtpMessage.dateTime).isAfter(ZonedDateTime.now().minusDays(5))

        // PNO
        assertThat(messages[3].message).isInstanceOf(PNO::class.java)
        val pnoMessage = messages[3].message as PNO
        assertThat(pnoMessage.port).isEqualTo("AEJAZ")
        assertThat(pnoMessage.purpose).isEqualTo(LogbookMessagePurpose.LAN)
        assertThat(pnoMessage.catchOnboard).hasSize(4)
        assertThat(pnoMessage.catchOnboard.first().weight).isEqualTo(20.0)
        assertThat(pnoMessage.catchOnboard.first().nbFish).isEqualTo(null)
        assertThat(pnoMessage.catchOnboard.first().species).isEqualTo("SLS")
        assertThat(pnoMessage.catchOnboard.first().faoZone).isEqualTo("27.8.a")
        assertThat(pnoMessage.catchOnboard.first().effortZone).isEqualTo("C")
        assertThat(pnoMessage.catchOnboard.first().economicZone).isEqualTo("FRA")
        assertThat(pnoMessage.catchOnboard.first().statisticalRectangle).isEqualTo("23E6")
        assertThat(pnoMessage.catchToLand).hasSize(4)
        assertThat(pnoMessage.catchToLand.first().weight).isEqualTo(15.0)
        assertThat(pnoMessage.catchToLand.first().nbFish).isEqualTo(null)
        assertThat(pnoMessage.catchToLand.first().species).isEqualTo("SLS")
        assertThat(pnoMessage.catchToLand.first().faoZone).isEqualTo("27.8.a")
        assertThat(pnoMessage.catchToLand.first().effortZone).isEqualTo("C")
        assertThat(pnoMessage.catchToLand.first().economicZone).isEqualTo("FRA")
        assertThat(pnoMessage.catchToLand.first().statisticalRectangle).isEqualTo("23E6")
        assertThat(pnoMessage.tripStartDate).isAfter(ZonedDateTime.now().minusDays(5))
        assertThat(pnoMessage.predictedArrivalDatetimeUtc).isAfter(ZonedDateTime.now().minusDays(5))

        // EOF
        assertThat(messages[4].message).isInstanceOf(EOF::class.java)
        val eofMessage = messages[4].message as EOF
        assertThat(eofMessage.endOfFishingDateTime.toString()).isEqualTo("2019-10-20T12:16Z")

        // DIS
        assertThat(messages[5].message).isInstanceOf(DIS::class.java)
        val disMessage = messages[5].message as DIS
        assertThat(disMessage.catches).hasSize(2)
        assertThat(disMessage.catches.first().weight).isEqualTo(5.0)
        assertThat(disMessage.catches.first().nbFish).isEqualTo(1.0)
        assertThat(disMessage.catches.first().species).isEqualTo("NEP")

        // INS
        assertThat(messages[6].operationType).isEqualTo(LogbookOperationType.COR)
        assertThat(messages[6].referencedReportId).isNotNull
        assertThat(messages[6].message).isNull()

        // FAR
        assertThat(messages[7].operationType).isEqualTo(LogbookOperationType.COR)
        assertThat(messages[7].referencedReportId).isNotNull
        assertThat(messages[7].message).isInstanceOf(FAR::class.java)
        val farMessageOneCorrected = messages[7].message as FAR
        assertThat(farMessageOneCorrected.hauls.size).isEqualTo(1)
        val farMessageOneCorrectedHaul = farMessageOneCorrected.hauls.first()
        assertThat(farMessageOneCorrectedHaul.gear).isEqualTo("GTN")
        assertThat(farMessageOneCorrectedHaul.mesh).isEqualTo(150.0)
        assertThat(farMessageOneCorrectedHaul.dimensions).isEqualTo("120.0")

        assertThat(farMessageOneCorrectedHaul.catches).hasSize(20)
        assertThat(farMessageOneCorrectedHaul.catches.first().weight).isEqualTo(1500.0)
        assertThat(farMessageOneCorrectedHaul.catches.first().nbFish).isEqualTo(null)
        assertThat(farMessageOneCorrectedHaul.catches.first().species).isEqualTo("BON")
        assertThat(farMessageOneCorrectedHaul.catches.first().faoZone).isEqualTo("27.8.a")
        assertThat(farMessageOneCorrectedHaul.catches.first().effortZone).isEqualTo("C")
        assertThat(farMessageOneCorrectedHaul.catches.first().economicZone).isEqualTo("FRA")
        assertThat(farMessageOneCorrectedHaul.catches.first().statisticalRectangle).isEqualTo("23E6")

        // FAR
        assertThat(messages[8].message).isInstanceOf(FAR::class.java)
        val farMessageOne = messages[8].message as FAR
        assertThat(farMessageOne.hauls.size).isEqualTo(1)
        val farMessageOneHaul = farMessageOne.hauls.first()
        assertThat(farMessageOneHaul.gear).isEqualTo("GTN")
        assertThat(farMessageOneHaul.mesh).isEqualTo(100.0)
        assertThat(farMessageOneHaul.dimensions).isEqualTo("150.0;120.0")

        assertThat(farMessageOneHaul.catchDateTime.toString()).isEqualTo("2019-10-17T11:32Z")
        assertThat(farMessageOneHaul.catches).hasSize(4)
        assertThat(farMessageOneHaul.catches.first().weight).isEqualTo(1500.0)
        assertThat(farMessageOneHaul.catches.first().nbFish).isEqualTo(null)
        assertThat(farMessageOneHaul.catches.first().species).isEqualTo("BON")
        assertThat(farMessageOneHaul.catches.first().faoZone).isEqualTo("27.8.a")
        assertThat(farMessageOneHaul.catches.first().effortZone).isEqualTo("C")
        assertThat(farMessageOneHaul.catches.first().economicZone).isEqualTo("FRA")
        assertThat(farMessageOneHaul.catches.first().statisticalRectangle).isEqualTo("23E6")

        // CRO
        assertThat(messages[9].messageType).isEqualTo("CRO")
        assertThat(messages[9].message).isInstanceOf(CRO::class.java)

        // COE
        assertThat(messages[10].reportDateTime.toString()).isEqualTo("2019-10-17T01:32Z")
        assertThat(messages[10].messageType).isEqualTo("COE")
        assertThat(messages[10].message).isInstanceOf(COE::class.java)

        // COX
        assertThat(messages[11].reportDateTime.toString()).isEqualTo("2019-10-15T11:23Z")
        assertThat(messages[11].messageType).isEqualTo("COX")
        assertThat(messages[11].message).isInstanceOf(COX::class.java)

        // CPS
        assertThat(messages[12].reportDateTime.toString()).isEqualTo("2019-10-11T01:06Z")
        assertThat(messages[12].message).isInstanceOf(CPS::class.java)
        val cpsMessage = messages[12].message as CPS
        assertThat(cpsMessage.gear).isEqualTo("GTR")
        assertThat(cpsMessage.cpsDatetime.toString()).isEqualTo("2019-10-11T03:06Z")

        // DEP
        assertThat(messages[13].reportDateTime.toString()).isEqualTo("2019-10-11T02:06Z")
        assertThat(messages[13].message).isInstanceOf(DEP::class.java)
        val depMessage = messages[13].message as DEP
        assertThat(depMessage.gearOnboard).hasSize(2)
        assertThat(depMessage.gearOnboard.first().gear).isEqualTo("GTN")
        assertThat(depMessage.gearOnboard.first().mesh).isEqualTo(100.0)
        assertThat(depMessage.departurePort).isEqualTo("AEJAZ")
        assertThat(depMessage.anticipatedActivity).isEqualTo("FSH")
        assertThat(depMessage.departureDateTime.toString()).isEqualTo("2019-10-11T01:40Z")

        // RET
        assertThat(messages[14].message).isInstanceOf(Acknowledgment::class.java)
        assertThat(messages[14].operationType).isEqualTo(LogbookOperationType.RET)
        val ackMessage1 = messages[14].message as Acknowledgment
        assertThat(ackMessage1.returnStatus).isEqualTo("000")

        // RET
        assertThat(messages[15].reportDateTime.toString()).isEqualTo("2021-01-18T07:19:29.384921Z")
        assertThat(messages[15].message).isInstanceOf(Acknowledgment::class.java)
        assertThat(messages[15].operationType).isEqualTo(LogbookOperationType.RET)
        val ackMessage2 = messages[15].message as Acknowledgment
        assertThat(ackMessage2.returnStatus).isEqualTo("000")

        // RET
        assertThat(messages[16].message).isInstanceOf(Acknowledgment::class.java)
        assertThat(messages[16].operationType).isEqualTo(LogbookOperationType.RET)
        val ackMessage3 = messages[16].message as Acknowledgment
        assertThat(ackMessage3.returnStatus).isEqualTo("002")

        // RET
        assertThat(messages[17].message).isInstanceOf(Acknowledgment::class.java)
        assertThat(messages[17].operationType).isEqualTo(LogbookOperationType.RET)
        val ackMessage4 = messages[17].message as Acknowledgment
        assertThat(ackMessage4.returnStatus).isEqualTo("000")

        // RET
        assertThat(messages[18].message).isInstanceOf(Acknowledgment::class.java)
        assertThat(messages[18].operationType).isEqualTo(LogbookOperationType.RET)
        val ackMessage5 = messages[18].message as Acknowledgment
        assertThat(ackMessage5.returnStatus).isEqualTo("000")

        // RET
        assertThat(messages[19].reportDateTime.toString()).isEqualTo("2019-10-30T11:32Z")
        assertThat(messages[19].operationType).isEqualTo(LogbookOperationType.RET)
        assertThat(messages[19].message).isInstanceOf(Acknowledgment::class.java)
        val ackMessage6 = messages[19].message as Acknowledgment
        assertThat(ackMessage6.returnStatus).isEqualTo("000")

        // RET
        assertThat(messages[20].reportDateTime.toString()).isEqualTo("2019-10-30T11:32Z")
        assertThat(messages[20].operationType).isEqualTo(LogbookOperationType.RET)
        assertThat(messages[20].message).isInstanceOf(Acknowledgment::class.java)
        val ackMessage7 = messages[20].message as Acknowledgment
        assertThat(ackMessage7.returnStatus).isEqualTo("000")

        // DEL
        assertThat(messages[21].reportDateTime.toString()).isEqualTo("2019-10-30T11:32Z")
        assertThat(messages[21].operationType).isEqualTo(LogbookOperationType.DEL)
        assertThat(messages[21].referencedReportId).isEqualTo("OOF20190627059908")
    }

    @Test
    @Transactional
    fun `findAllMessagesByTripNumberBetweenDates Should retrieve messages around the date time`() {
        // Given
        val afterDate = ZonedDateTime.of(2019, 10, 11, 1, 4, 0, 0, UTC)
        val beforeDate = ZonedDateTime.of(2019, 10, 11, 9, 4, 0, 0, UTC)

        // When
        val messages =
            jpaLogbookReportRepository
                .findAllMessagesByTripNumberBetweenOperationDates("FAK000999999", afterDate, beforeDate, "9463715")

        // Then
        assertThat(messages).hasSize(2)

        // CPS
        assertThat(messages[0].reportDateTime.toString()).isEqualTo("2019-10-11T01:06Z")
        assertThat(messages[0].message).isInstanceOf(CPS::class.java)

        // DEP
        assertThat(messages[1].reportDateTime.toString()).isEqualTo("2019-10-11T02:06Z")
        assertThat(messages[1].message).isInstanceOf(DEP::class.java)
        val depMessage = messages[1].message as DEP
        assertThat(depMessage.gearOnboard).hasSize(2)
        assertThat(depMessage.gearOnboard.first().gear).isEqualTo("GTN")
        assertThat(depMessage.gearOnboard.first().mesh).isEqualTo(100.0)
        assertThat(depMessage.departurePort).isEqualTo("AEJAZ")
        assertThat(depMessage.anticipatedActivity).isEqualTo("FSH")
        assertThat(depMessage.departureDateTime.toString()).isEqualTo("2019-10-11T01:40Z")
    }

    @Test
    @Transactional
    fun `findLastMessageDate Should find the last message datetime before now and not a datetime in the future`() {
        // When
        val dateTime = jpaLogbookReportRepository.findLastMessageDate()

        // Then
        // Because `CURRENT_DATE - INTERVAL '2 days'` is used in the test data
        assertThat(dateTime).isAfter(ZonedDateTime.now().minusDays(3))
    }

    @Test
    @Transactional
    fun `findAllAcknowledgedPriorNotifications Should return PNO logbook reports from ESP & FRA vessels`() {
        // Given
        val filter =
            PriorNotificationsFilter(
                flagStates = listOf("ESP", "FRA"),
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val result = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(filter)

        // Then
        assertThat(result).hasSizeGreaterThan(0)
        val resultVessels =
            result.mapNotNull {
                jpaVesselRepository.findFirstByInternalReferenceNumber(
                    it.logbookMessageAndValue.logbookMessage.internalReferenceNumber!!,
                )
            }
        assertThat(resultVessels).hasSize(result.size)
        assertThat(resultVessels.all { listOf(CountryCode.ES, CountryCode.FR).contains(it.flagState) }).isTrue()
    }

    @Test
    @Transactional
    fun `findAllAcknowledgedPriorNotifications Should return PNO logbook reports with or without reportings`() {
        val expectedLogbookReportIdsWithOneOrMoreReportings = listOf(102L, 104L)

        // Given
        val firstFilter =
            PriorNotificationsFilter(
                hasOneOrMoreReportings = true,
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val firstResult = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(firstFilter)

        // Then
        assertThat(firstResult).hasSizeGreaterThan(0)
        assertThat(
            firstResult.all {
                it.logbookMessageAndValue.logbookMessage.id in expectedLogbookReportIdsWithOneOrMoreReportings
            },
        ).isTrue()

        // Given
        val secondFilter =
            PriorNotificationsFilter(
                hasOneOrMoreReportings = false,
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val secondResult = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(secondFilter)

        // Then
        assertThat(secondResult).hasSizeGreaterThan(0)
        assertThat(
            secondResult.none {
                it.logbookMessageAndValue.logbookMessage.id in expectedLogbookReportIdsWithOneOrMoreReportings
            },
        ).isTrue()
    }

    @Test
    @Transactional
    fun `findAllAcknowledgedPriorNotifications Should return PNO logbook reports for less or more than 12 meters long vessels`() {
        // Given
        val firstFilter =
            PriorNotificationsFilter(
                isLessThanTwelveMetersVessel = true,
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val firstResult = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(firstFilter)

        // Then
        assertThat(firstResult).hasSizeGreaterThan(0)
        val firstResultVessels =
            firstResult.mapNotNull {
                jpaVesselRepository.findFirstByInternalReferenceNumber(
                    it.logbookMessageAndValue.logbookMessage.internalReferenceNumber!!,
                )
            }
        assertThat(firstResultVessels).hasSize(firstResult.size)
        assertThat(firstResultVessels.all { it.length!! < 12 }).isTrue()

        // Given
        val secondFilter =
            PriorNotificationsFilter(
                isLessThanTwelveMetersVessel = false,
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val secondResult = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(secondFilter)

        // Then
        assertThat(secondResult).hasSizeGreaterThan(0)
        val secondResultVessels =
            secondResult.mapNotNull {
                jpaVesselRepository.findFirstByInternalReferenceNumber(
                    it.logbookMessageAndValue.logbookMessage.internalReferenceNumber!!,
                )
            }
        assertThat(secondResultVessels).hasSize(secondResult.size)
        assertThat(secondResultVessels.all { it.length!! >= 12 }).isTrue()
    }

    @Test
    @Transactional
    fun `findAllAcknowledgedPriorNotifications Should return PNO logbook reports for vessels controlled after or before January 1st, 2024`() {
        // Given
        val firstFilter =
            PriorNotificationsFilter(
                lastControlledAfter = "2024-01-01T00:00:00Z",
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val firstResult = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(firstFilter)

        // Then
        assertThat(firstResult).hasSizeGreaterThan(0)
        val firstResultRiskFactors =
            firstResult.mapNotNull {
                jpaRiskFactorRepository.findFirstByInternalReferenceNumber(
                    it.logbookMessageAndValue.logbookMessage.internalReferenceNumber!!,
                )
            }
        assertThat(firstResultRiskFactors).hasSize(firstResult.size)
        assertThat(
            firstResultRiskFactors.all {
                it.lastControlDateTime!!.isAfter(ZonedDateTime.parse("2024-01-01T00:00:00Z"))
            },
        ).isTrue()

        // Given
        val secondFilter =
            PriorNotificationsFilter(
                lastControlledBefore = "2024-01-01T00:00:00Z",
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val secondResult = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(secondFilter)

        // Then
        assertThat(secondResult).hasSizeGreaterThan(0)
        val secondResultRiskFactors =
            secondResult.mapNotNull {
                jpaRiskFactorRepository.findFirstByInternalReferenceNumber(
                    it.logbookMessageAndValue.logbookMessage.internalReferenceNumber!!,
                )
            }
        assertThat(secondResultRiskFactors).hasSize(secondResult.size)
        assertThat(
            secondResultRiskFactors.all {
                it.lastControlDateTime!!.isBefore(ZonedDateTime.parse("2024-01-01T00:00:00Z"))
            },
        ).isTrue()
    }

    @Test
    @Transactional
    fun `findAllAcknowledgedPriorNotifications Should return PNO logbook reports for FRSML & FRVNE ports`() {
        // Given
        val filter =
            PriorNotificationsFilter(
                portLocodes = listOf("FRSML", "FRVNE"),
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val result = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(filter)

        // Then
        assertThat(result).hasSizeGreaterThan(0)
        assertThat(
            result.all {
                listOf("FRSML", "FRVNE").contains(it.logbookMessageAndValue.value.port)
            },
        ).isTrue()
    }

    @Test
    @Transactional
    fun `findAllAcknowledgedPriorNotifications Should return PNO logbook reports When using a vessel name`() {
        // Given
        val firstFilter =
            PriorNotificationsFilter(
                searchQuery = "pheno",
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val firstResult = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(firstFilter)

        // Then
        assertThat(firstResult).hasSizeGreaterThan(0)
        val firstResultVessels =
            firstResult.mapNotNull {
                jpaVesselRepository.findFirstByInternalReferenceNumber(
                    it.logbookMessageAndValue.logbookMessage.internalReferenceNumber!!,
                )
            }
        assertThat(firstResultVessels).hasSize(firstResult.size)
        assertThat(firstResultVessels.all { it.vesselName == "PHENOMENE" }).isTrue()

        // Given
        val secondFilter =
            PriorNotificationsFilter(
                searchQuery = "hénO",
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val secondResult = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(secondFilter)

        // Then
        assertThat(secondResult).hasSizeGreaterThan(0)
        val secondResultVessels =
            secondResult.mapNotNull {
                jpaVesselRepository.findFirstByInternalReferenceNumber(
                    it.logbookMessageAndValue.logbookMessage.internalReferenceNumber!!,
                )
            }
        assertThat(secondResultVessels).hasSize(secondResult.size)
        assertThat(secondResultVessels.all { it.vesselName == "PHENOMENE" }).isTrue()
    }

    @Test
    @Transactional
    fun `findAllAcknowledgedPriorNotifications Should return PNO logbook reports When using a CFR`() {
        // Given
        val firstFilter =
            PriorNotificationsFilter(
                searchQuery = "FAK000999999",
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val firstResult = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(firstFilter)

        // Then
        assertThat(firstResult).hasSizeGreaterThan(0)
        val firstResultVessels =
            firstResult.mapNotNull {
                jpaVesselRepository.findFirstByInternalReferenceNumber(
                    it.logbookMessageAndValue.logbookMessage.internalReferenceNumber!!,
                )
            }
        assertThat(firstResultVessels).hasSize(firstResult.size)
        assertThat(firstResultVessels.all { it.vesselName == "PHENOMENE" }).isTrue()

        // Given
        val secondFilter =
            PriorNotificationsFilter(
                searchQuery = "999999",
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val secondResult = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(secondFilter)

        // Then
        assertThat(secondResult).hasSizeGreaterThan(0)
        val secondResultVessels =
            secondResult.mapNotNull {
                jpaVesselRepository.findFirstByInternalReferenceNumber(
                    it.logbookMessageAndValue.logbookMessage.internalReferenceNumber!!,
                )
            }
        assertThat(secondResultVessels).hasSize(secondResult.size)
        assertThat(secondResultVessels.all { it.vesselName == "PHENOMENE" }).isTrue()
    }

    @Test
    @Transactional
    fun `findAllAcknowledgedPriorNotifications Should return PNO logbook reports for COD & HKE species`() {
        // Given
        val filter =
            PriorNotificationsFilter(
                specyCodes = listOf("COD", "HKE"),
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val result = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(filter)

        // Then
        assertThat(result).hasSizeGreaterThan(0)
        assertThat(
            result.all {
                it.logbookMessageAndValue.value.catchOnboard
                    .any { catch -> listOf("COD", "HKE").contains(catch.species) }
            },
        ).isTrue()
    }

    @Test
    @Transactional
    fun `findAllAcknowledgedPriorNotifications Should return PNO logbook reports for Préavis type A & Préavis type C types`() {
        // Given
        val filter =
            PriorNotificationsFilter(
                priorNotificationTypes = listOf("Préavis type A", "Préavis type C"),
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val result = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(filter)

        // Then
        assertThat(result).hasSizeGreaterThan(0)
        assertThat(
            result.all {
                it.logbookMessageAndValue.value.pnoTypes
                    .any { type -> listOf("Préavis type A", "Préavis type C").contains(type.name) }
            },
        ).isTrue()
    }

    @Test
    @Transactional
    fun `findAllAcknowledgedPriorNotifications Should return PNO logbook reports for SWW06 & NWW03 segments`() {
        // Given
        val filter =
            PriorNotificationsFilter(
                tripSegmentCodes = listOf("SWW06", "NWW03"),
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val result = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(filter)

        // Then
        assertThat(result).hasSizeGreaterThan(0)
        assertThat(
            result.all {
                it.logbookMessageAndValue.logbookMessage.tripSegments!!
                    .any { tripSegment ->
                        listOf("SWW06", "NWW03").contains(
                            tripSegment.code,
                        )
                    }
            },
        ).isTrue()
    }

    @Test
    @Transactional
    fun `findAllAcknowledgedPriorNotifications Should return PNO logbook reports for OTT & TB gears`() {
        // Given
        val filter =
            PriorNotificationsFilter(
                tripGearCodes = listOf("OTT", "TB"),
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val result = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(filter)

        // Then
        assertThat(result).hasSizeGreaterThan(0)
        assertThat(
            result.all {
                it.logbookMessageAndValue.logbookMessage.tripGears!!
                    .any { tripGear -> listOf("OTT", "TB").contains(tripGear.gear) }
            },
        ).isTrue()
    }

    @Test
    @Transactional
    fun `findAllAcknowledgedPriorNotifications Should return PNO logbook reports for vessels arriving after or before January 1st, 2024`() {
        // Given
        val firstFilter =
            PriorNotificationsFilter(
                willArriveAfter = ZonedDateTime.parse("2024-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val firstResult = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(firstFilter)

        // Then
        assertThat(firstResult).hasSizeGreaterThan(0)
        assertThat(
            firstResult.all {
                it.logbookMessageAndValue.value.predictedArrivalDatetimeUtc!!
                    .isAfter(ZonedDateTime.parse("2024-01-01T00:00:00Z"))
            },
        ).isTrue()

        // Given
        val secondFilter =
            PriorNotificationsFilter(
                willArriveAfter = ZonedDateTime.parse("2000-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2024-01-01T00:00:00Z"),
            )

        // When
        val secondResult = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(secondFilter)

        // Then
        assertThat(secondResult).hasSizeGreaterThan(0)
        assertThat(
            secondResult.all {
                it.logbookMessageAndValue.value.predictedArrivalDatetimeUtc!!
                    .isBefore(ZonedDateTime.parse("2024-01-01T00:00:00Z"))
            },
        ).isTrue()
    }

    @Test
    @Transactional
    fun `findAllAcknowledgedPriorNotifications Should return the expected PNO logbook reports with multiple filters`() {
        // Given
        val filter =
            PriorNotificationsFilter(
                priorNotificationTypes = listOf("Préavis type A", "Préavis type C"),
                tripGearCodes = listOf("OTT", "TB"),
                willArriveAfter = ZonedDateTime.parse("2024-01-01T00:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2100-01-01T00:00:00Z"),
            )

        // When
        val result = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(filter)

        // Then
        assertThat(result).hasSizeGreaterThan(0)
        assertThat(
            result.all {
                it.logbookMessageAndValue.value.pnoTypes
                    .any { type -> listOf("Préavis type A", "Préavis type C").contains(type.name) }
            },
        ).isTrue()
        assertThat(
            result.all {
                it.logbookMessageAndValue.logbookMessage.tripGears!!
                    .any { tripGear -> listOf("OTT", "TB").contains(tripGear.gear) }
            },
        ).isTrue()
        assertThat(
            result.all {
                it.logbookMessageAndValue.value.predictedArrivalDatetimeUtc!!
                    .isAfter(ZonedDateTime.parse("2024-01-01T00:00:00Z"))
            },
        ).isTrue()
    }

    // Non-regression test
    @Test
    @Transactional
    fun `findAllAcknowledgedPriorNotifications Should return the expected result with a COR predicted arrival date far away from the DAT one`() {
        // FAKE_OPERATION_122 `predictedArrivalDatetimeUtc` is 2024-09-02T21:00:00Z
        // FAKE_OPERATION_122_COR `predictedArrivalDatetimeUtc` is 2024-09-01T15:00:00Z

        // Given
        val firstFilter =
            PriorNotificationsFilter(
                willArriveAfter = ZonedDateTime.parse("2024-09-01T13:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2024-09-01T17:00:00Z"),
            )

        // When
        val firstResult = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(firstFilter)

        // Then
        assertThat(firstResult).hasSize(1)
        val firstResultPriorNotification = firstResult.first()
        assertThat(firstResultPriorNotification.reportId).isEqualTo("FAKE_OPERATION_122_COR")

        // Given
        val secondFilter =
            PriorNotificationsFilter(
                willArriveAfter = ZonedDateTime.parse("2024-09-02T19:00:00Z"),
                willArriveBefore = ZonedDateTime.parse("2024-09-02T23:00:00Z"),
            )

        // When
        val secondResult = jpaLogbookReportRepository.findAllAcknowledgedPriorNotifications(secondFilter)

        // Then
        assertThat(secondResult).isEmpty()
    }

    @Test
    @Transactional
    fun `findAllPriorNotificationsToVerify Should return logbook reports PNO to verify`() {
        // When
        val result = jpaLogbookReportRepository.findAllPriorNotificationsToVerify()

        // Then
        assertThat(result).hasSizeGreaterThan(0)
        assertThat(result.all { it.logbookMessageAndValue.value.isVerified == false }).isTrue()
        assertThat(result.all { it.logbookMessageAndValue.value.isInVerificationScope == true }).isTrue()
        assertThat(result.all { it.logbookMessageAndValue.value.isInvalidated == null }).isTrue()
    }

    @Test
    @Transactional
    fun `findById Should return the expected PNO logbook report`() {
        // Given
        val id = 101L

        // When
        val result = jpaLogbookReportRepository.findById(id)

        // Then
        assertThat(result.id).isEqualTo(101)
        assertThat(result.messageType).isEqualTo("PNO")
    }

    @Test
    @Transactional
    fun `findLastReportSoftware Should return the software of the last message`() {
        // When
        val software = jpaLogbookReportRepository.findLastReportSoftware("U_W0NTFINDME")

        // Then
        assertThat(software).isEqualTo("TurboCatch (3.7-1)")
    }

    @Test
    @Transactional
    fun `findLastReportSoftware Should return null if no message found`() {
        // When
        val software = jpaLogbookReportRepository.findLastReportSoftware("UNKNOWN_CFR")

        // Then
        assertThat(software).isNull()
    }

    @Test
    @Transactional
    fun `findLastOperationNumber Should return the operation number of the last message`() {
        // When
        val operationNumber = jpaLogbookReportRepository.findLastOperationNumber("U_W0NTFINDME")

        // Then
        assertThat(operationNumber).isEqualTo("OOF20190126036598")
    }

    @Test
    @Transactional
    fun `findLastOperationNumber Should return null if no message found`() {
        // When
        val operationNumber = jpaLogbookReportRepository.findLastOperationNumber("UNKNOWN_CFR")

        // Then
        assertThat(operationNumber).isNull()
    }

    @Test
    @Transactional
    fun `updatePriorNotificationState Should update writable state values for an existing PNO logbook report`() {
        // Given
        val currentCorReport = jpaLogbookReportRepository.findById(103)
        assertThat((currentCorReport.message as PNO).isBeingSent).isEqualTo(false)
        assertThat((currentCorReport.message).isSent).isEqualTo(true)
        assertThat((currentCorReport.message).isVerified).isEqualTo(false)

        // When
        jpaLogbookReportRepository.updatePriorNotificationState(
            "FAKE_OPERATION_103",
            ZonedDateTime.now().minusMinutes(15),
            isBeingSent = true,
            isSent = false,
            isVerified = true,
        )

        // Then
        val updatedCorReport = jpaLogbookReportRepository.findById(103)
        assertThat((updatedCorReport.message as PNO).isBeingSent).isEqualTo(true)
        assertThat((updatedCorReport.message).isSent).isEqualTo(false)
        assertThat((updatedCorReport.message).isVerified).isEqualTo(true)
    }

    @Test
    @Transactional
    fun `updatePriorNotificationNote Should update a note for an existing PNO logbook report`() {
        // Given
        val currentCorReport = jpaLogbookReportRepository.findById(2109)
        assertThat((currentCorReport.message as PNO).note).isNull()

        // When
        jpaLogbookReportRepository.updatePriorNotificationNote(
            reportId = "FAKE_OPERATION_109_COR",
            operationDate = ZonedDateTime.now().minusMinutes(15),
            note = "A wonderful note",
            updatedBy = "editor@example.org",
        )

        // Then
        val updatedCorReport = jpaLogbookReportRepository.findById(2109)
        assertThat((updatedCorReport.message as PNO).authorTrigram).isNull()
        assertThat((updatedCorReport.message).note).isEqualTo("A wonderful note")
        assertThat((updatedCorReport.message).updatedBy).isEqualTo("editor@example.org")
        assertThat((updatedCorReport.message).isBeingSent).isEqualTo(false)
        assertThat(updatedCorReport.message.isVerified).isEqualTo(false)
        assertThat((updatedCorReport.message).isSent).isEqualTo(false)
    }

    @Test
    @Transactional
    fun `invalidate Should invalidate for an existing PNO logbook report`() {
        // Given
        val currentCorReport = jpaLogbookReportRepository.findById(2109)
        assertThat((currentCorReport.message as PNO).isInvalidated).isNull()

        // When
        jpaLogbookReportRepository.invalidate(
            "FAKE_OPERATION_109_COR",
            ZonedDateTime.now().minusMinutes(15),
        )

        // Then
        val updatedCorReport = jpaLogbookReportRepository.findById(2109)
        assertThat((updatedCorReport.message as PNO).isInvalidated).isEqualTo(true)
    }

    @Test
    @Transactional
    fun `findLastDepDatetimeOfCurrentTripsPerCfr Should return empty map When given an empty list`() {
        // When
        val result = jpaLogbookReportRepository.findLastDepDatetimeOfCurrentTripsPerCfr(emptyList())

        // Then
        assertThat(result).isEmpty()
    }

    @Test
    @Transactional
    fun `findLastDepDatetimeOfCurrentTripsPerCfr Should return the trip start datetime When the vessel has no recent RTP`() {
        // Given: FR263454484 has trip SRC-TRP-TTT20200506194051795 starting CURRENT_DATE-2days with no RTP in logbook_reports

        // When
        val result = jpaLogbookReportRepository.findLastDepDatetimeOfCurrentTripsPerCfr(listOf("FR263454484"))

        // Then
        assertThat(result).hasSize(1)
        assertThat(result["FR263454484"]).isAfter(ZonedDateTime.now().minusDays(3))
    }

    @Test
    @Transactional
    fun `findLastDepDatetimeOfCurrentTripsPerCfr Should not return a vessel When CFR is not present in trips_snapshot`() {
        // When
        val result = jpaLogbookReportRepository.findLastDepDatetimeOfCurrentTripsPerCfr(listOf("UNKNOWN_CFR_X"))

        // Then
        assertThat(result).isEmpty()
    }

    @Test
    @Transactional
    fun `findLastDepDatetimeOfCurrentTripsPerCfr Should only return vessels with active trips When given multiple CFRs`() {
        // Given: FR263454484 is in trips_snapshot, UNKNOWN_CFR_X is not

        // When
        val result =
            jpaLogbookReportRepository.findLastDepDatetimeOfCurrentTripsPerCfr(
                listOf("FR263454484", "UNKNOWN_CFR_X"),
            )

        // Then
        assertThat(result).hasSize(1)
        assertThat(result).containsKey("FR263454484")
        assertThat(result).doesNotContainKey("UNKNOWN_CFR_X")
    }

    @Test
    @Transactional
    fun `getCurrentTripDepAndPositionAtSeaDateTime Should return the trip departure and the latest at-sea position before the cutoff`() {
        // Given: FR_ATSEA_TST has a trips_snapshot trip started ~25h ago and FR at-sea positions
        // at -24h, -23h, -3h and -1h (see V666.1 & V666.34 test data). The -1h position is after
        // the `NOW - 2h` cutoff and must be excluded.
        val now = ZonedDateTime.now(UTC)

        // When
        val result = jpaLogbookReportRepository.getCurrentTripDepAndPositionAtSeaDateTime("FR_ATSEA_TST", 48)

        // Then
        assertThat(result).isNotNull
        // Trip departure ≈ NOW - 25h
        assertThat(result!!.departureDateTime).isCloseTo(now.minusHours(25), within(5, ChronoUnit.MINUTES))
        // Latest qualifying at-sea position ≈ NOW - 3h (the -1h one is excluded by the cutoff)
        assertThat(
            result.firstPositionAtSeaOfLastTripDateTime,
        ).isCloseTo(now.minusHours(3), within(5, ChronoUnit.MINUTES))
    }

    @Test
    @Transactional
    fun `getCurrentTripDepAndPositionAtSeaDateTime Should return a null position When the vessel has an active trip but no qualifying at-sea position`() {
        // Given: SOCR4T3 has a trips_snapshot trip but its recent positions have a null time_emitting_at_sea

        // When
        val result = jpaLogbookReportRepository.getCurrentTripDepAndPositionAtSeaDateTime("SOCR4T3", 48)

        // Then
        assertThat(result).isNotNull
        assertThat(result!!.departureDateTime).isNotNull
        assertThat(result.firstPositionAtSeaOfLastTripDateTime).isNull()
    }

    @Test
    @Transactional
    fun `getCurrentTripDepAndPositionAtSeaDateTime Should return null When the CFR has no active trip`() {
        // When
        val result = jpaLogbookReportRepository.getCurrentTripDepAndPositionAtSeaDateTime("DOES_NOT_EXIST", 48)

        // Then
        assertThat(result).isNull()
    }
}
