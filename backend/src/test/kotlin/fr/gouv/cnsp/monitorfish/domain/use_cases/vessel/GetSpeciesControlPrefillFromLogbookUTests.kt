package fr.gouv.cnsp.monitorfish.domain.use_cases.vessel

import com.nhaarman.mockitokotlin2.any
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.Haul
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.LogbookCatchType
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.LogbookFishingCatch
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.LogbookMessage
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.LogbookOperationType
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.LogbookTransmissionFormat
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.VoyageDatesAndTripNumber
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.DIS
import fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.FAR
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.DiscardReason
import fr.gouv.cnsp.monitorfish.domain.repositories.LogbookReportRepository
import fr.gouv.cnsp.monitorfish.domain.use_cases.logbook.GetLogbookMessages
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.extension.ExtendWith
import org.mockito.BDDMockito.given
import org.springframework.test.context.bean.override.mockito.MockitoBean
import org.springframework.test.context.junit.jupiter.SpringExtension
import java.time.ZonedDateTime

@ExtendWith(SpringExtension::class)
class GetSpeciesControlPrefillFromLogbookUTests {
    @MockitoBean
    private lateinit var logbookReportRepository: LogbookReportRepository

    @MockitoBean
    private lateinit var getLogbookMessages: GetLogbookMessages

    private val cfr = "FR224226850"
    private val trip =
        VoyageDatesAndTripNumber(
            tripNumber = "trip1",
            firstOperationDateTime = ZonedDateTime.parse("2021-08-21T10:00:00+00:00"),
            lastOperationDateTime = ZonedDateTime.parse("2021-08-22T10:00:00+00:00"),
            startDateTime = ZonedDateTime.parse("2021-08-21T06:00:00+00:00"),
            endDateTime = ZonedDateTime.parse("2021-08-22T18:00:00+00:00"),
        )

    private fun makeLogbookMessage(
        messageType: String,
        message: fr.gouv.cnsp.monitorfish.domain.entities.logbook.messages.LogbookMessageValue,
    ) = LogbookMessage(
        id = 1,
        operationNumber = "ON#1",
        tripNumber = trip.tripNumber,
        flagState = "FRA",
        operationType = LogbookOperationType.DAT,
        messageType = messageType,
        message = message,
        transmissionFormat = LogbookTransmissionFormat.ERS,
        integrationDateTime = ZonedDateTime.now(),
        isEnriched = false,
        operationDateTime = ZonedDateTime.now(),
        reportDateTime = ZonedDateTime.now(),
    )

    private fun makeFarMessage(catches: List<LogbookFishingCatch>): LogbookMessage {
        val haul = Haul().also { it.catches = catches }
        val far = FAR().also { it.hauls = listOf(haul) }
        return makeLogbookMessage("FAR", far)
    }

    private fun makeDisMessage(catches: List<LogbookFishingCatch>): LogbookMessage {
        val dis = DIS().also { it.catches = catches }
        return makeLogbookMessage("DIS", dis)
    }

    @Test
    fun `execute Should return empty list When vessel has no trips`() {
        given(logbookReportRepository.findAllTrips(any())).willReturn(emptyList())

        val result = GetSpeciesControlPrefillFromLogbook(logbookReportRepository, getLogbookMessages).execute(cfr)

        assertThat(result).isEmpty()
    }

    @Test
    fun `execute Should return faoZones and presentationCodes from FAR catches`() {
        given(logbookReportRepository.findAllTrips(any())).willReturn(listOf(trip))
        val catch =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.faoZone = "27.8.a"
                it.presentation = "GUT"
                it.weight = 500.0
            }
        given(getLogbookMessages.execute(any(), any(), any(), any())).willReturn(listOf(makeFarMessage(listOf(catch))))

        val result = GetSpeciesControlPrefillFromLogbook(logbookReportRepository, getLogbookMessages).execute(cfr)

        assertThat(result).hasSize(1)
        val species = result.first()
        assertThat(species.speciesCode).isEqualTo("HKE")
        assertThat(species.faoZones).containsExactly("27.8.a")
        assertThat(species.presentationCodes).containsExactly("GUT")
        assertThat(species.declaredWeight).isEqualTo(500.0)
        assertThat(species.rejectedWeight).isNull()
        assertThat(species.discardReason).isNull()
    }

    @Test
    fun `execute Should only count onboard FAR catches as declared and use discarded ones as discards`() {
        given(logbookReportRepository.findAllTrips(any())).willReturn(listOf(trip))
        val onboardCatch = LogbookFishingCatch(species = "HKE", weight = 100.0)
        val explicitOnboardCatch =
            LogbookFishingCatch(species = "HKE", weight = 50.0, catchType = LogbookCatchType.ONBOARD)
        val discardedCatch =
            LogbookFishingCatch(species = "HOM", weight = 175.0, catchType = LogbookCatchType.DISCARDED)
        val deMinimisCatch = LogbookFishingCatch(species = "SCL", weight = 35.0, catchType = LogbookCatchType.DEMINIMIS)
        val releasedCatch = LogbookFishingCatch(species = "RJU", weight = 10.0, catchType = LogbookCatchType.RELEASED)
        given(getLogbookMessages.execute(any(), any(), any(), any()))
            .willReturn(
                listOf(
                    makeFarMessage(
                        listOf(onboardCatch, explicitOnboardCatch, discardedCatch, deMinimisCatch, releasedCatch),
                    ),
                ),
            )

        val result = GetSpeciesControlPrefillFromLogbook(logbookReportRepository, getLogbookMessages).execute(cfr)

        assertThat(result).hasSize(3)
        assertThat(result.single { it.speciesCode == "HKE" }.declaredWeight).isEqualTo(150.0)
        val hom = result.single { it.speciesCode == "HOM" }
        assertThat(hom.rejectedWeight).isEqualTo(175.0)
        assertThat(hom.discardReason).isEqualTo(DiscardReason.DIS)
        assertThat(hom.declaredWeight).isNull()
        val scl = result.single { it.speciesCode == "SCL" }
        assertThat(scl.rejectedWeight).isEqualTo(35.0)
        assertThat(scl.discardReason).isEqualTo(DiscardReason.DIM)
    }

    @Test
    fun `execute Should compute the net declaredWeight from FAR catches using the conversion factors`() {
        given(logbookReportRepository.findAllTrips(any())).willReturn(listOf(trip))
        val convertedCatch =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.weight = 500.0
                it.conversionFactor = 1.25
            }
        val catchWithoutFactor =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.weight = 100.0
            }
        given(getLogbookMessages.execute(any(), any(), any(), any()))
            .willReturn(listOf(makeFarMessage(listOf(convertedCatch, catchWithoutFactor))))

        val result = GetSpeciesControlPrefillFromLogbook(logbookReportRepository, getLogbookMessages).execute(cfr)

        assertThat(result).hasSize(1)
        // 500.0 (live weight) / 1.25 + 100.0 (no conversion factor: kept as is)
        assertThat(result.first().declaredWeight).isEqualTo(500.0)
    }

    @Test
    fun `execute Should return one catch entry per presentation, with the faoZones of its own catches`() {
        given(logbookReportRepository.findAllTrips(any())).willReturn(listOf(trip))
        val catchWhole =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.faoZone = "27.8.a"
                it.presentation = "WHL"
                it.weight = 200.0
            }
        val catchGutted =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.faoZone = "27.8.c"
                it.presentation = "GUT"
                it.weight = 300.0
            }
        val catchWholeAgain =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.faoZone = "27.8.b"
                it.presentation = "WHL"
                it.weight = 100.0
            }
        val haul1 = Haul().also { it.catches = listOf(catchWhole, catchGutted) }
        val haul2 = Haul().also { it.catches = listOf(catchWholeAgain) }
        val far = FAR().also { it.hauls = listOf(haul1, haul2) }
        given(getLogbookMessages.execute(any(), any(), any(), any()))
            .willReturn(listOf(makeLogbookMessage("FAR", far)))

        val result = GetSpeciesControlPrefillFromLogbook(logbookReportRepository, getLogbookMessages).execute(cfr)

        assertThat(result).hasSize(2)
        val whole = result.single { it.presentationCodes == listOf("WHL") }
        assertThat(whole.speciesCode).isEqualTo("HKE")
        assertThat(whole.declaredWeight).isEqualTo(300.0)
        assertThat(whole.faoZones).containsExactlyInAnyOrder("27.8.a", "27.8.b")
        val gutted = result.single { it.presentationCodes == listOf("GUT") }
        assertThat(gutted.speciesCode).isEqualTo("HKE")
        assertThat(gutted.declaredWeight).isEqualTo(300.0)
        assertThat(gutted.faoZones).containsExactly("27.8.c")
    }

    @Test
    fun `execute Should collect distinct faoZones across multiple FAR hauls`() {
        given(logbookReportRepository.findAllTrips(any())).willReturn(listOf(trip))
        val catchA =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.faoZone = "27.8.a"
                it.weight = 200.0
            }
        val catchB =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.faoZone = "27.8.b"
                it.weight = 300.0
            }
        val catchC =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.faoZone = "27.8.a"
                it.weight = 100.0
            }

        val haul1 = Haul().also { it.catches = listOf(catchA, catchB) }
        val haul2 = Haul().also { it.catches = listOf(catchC) }
        val far = FAR().also { it.hauls = listOf(haul1, haul2) }
        given(getLogbookMessages.execute(any(), any(), any(), any()))
            .willReturn(listOf(makeLogbookMessage("FAR", far)))

        val result = GetSpeciesControlPrefillFromLogbook(logbookReportRepository, getLogbookMessages).execute(cfr)

        assertThat(result).hasSize(1)
        assertThat(result.first().faoZones).containsExactlyInAnyOrder("27.8.a", "27.8.b")
    }

    @Test
    fun `execute Should return rejectedWeight and discardReason DIS from DIS catches`() {
        given(logbookReportRepository.findAllTrips(any())).willReturn(listOf(trip))
        val catchA =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.weight = 50.0
            }
        val catchB =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.weight = 30.0
            }
        given(getLogbookMessages.execute(any(), any(), any(), any()))
            .willReturn(listOf(makeDisMessage(listOf(catchA, catchB))))

        val result = GetSpeciesControlPrefillFromLogbook(logbookReportRepository, getLogbookMessages).execute(cfr)

        assertThat(result).hasSize(1)
        val species = result.first()
        assertThat(species.speciesCode).isEqualTo("HKE")
        assertThat(species.rejectedWeight).isEqualTo(80.0)
        assertThat(species.discardReason).isEqualTo(DiscardReason.DIS)
        assertThat(species.faoZones).isNull()
        assertThat(species.presentationCodes).isNull()
    }

    @Test
    fun `execute Should split DIS catches into separate DIM and DIS discard entries`() {
        given(logbookReportRepository.findAllTrips(any())).willReturn(listOf(trip))
        val catchDim =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.weight = 20.0
                it.presentation = "DIM"
            }
        val catchOther =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.weight = 10.0
            }
        given(getLogbookMessages.execute(any(), any(), any(), any()))
            .willReturn(listOf(makeDisMessage(listOf(catchDim, catchOther))))

        val result = GetSpeciesControlPrefillFromLogbook(logbookReportRepository, getLogbookMessages).execute(cfr)

        assertThat(result).hasSize(2)
        val dim = result.first { it.discardReason == DiscardReason.DIM }
        assertThat(dim.speciesCode).isEqualTo("HKE")
        assertThat(dim.rejectedWeight).isEqualTo(20.0)
        val dis = result.first { it.discardReason == DiscardReason.DIS }
        assertThat(dis.speciesCode).isEqualTo("HKE")
        assertThat(dis.rejectedWeight).isEqualTo(10.0)
    }

    @Test
    fun `execute Should use the catchType of FLUX DIS catches to split DIM and DIS discard entries`() {
        given(logbookReportRepository.findAllTrips(any())).willReturn(listOf(trip))
        val catchDim =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.weight = 20.0
                it.catchType = LogbookCatchType.DEMINIMIS
            }
        val catchDiscarded =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.weight = 10.0
                it.catchType = LogbookCatchType.DISCARDED
            }
        val catchUntyped =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.weight = 5.0
            }
        given(getLogbookMessages.execute(any(), any(), any(), any()))
            .willReturn(listOf(makeDisMessage(listOf(catchDim, catchDiscarded, catchUntyped))))

        val result = GetSpeciesControlPrefillFromLogbook(logbookReportRepository, getLogbookMessages).execute(cfr)

        assertThat(result).hasSize(2)
        assertThat(result.first { it.discardReason == DiscardReason.DIM }.rejectedWeight).isEqualTo(20.0)
        assertThat(result.first { it.discardReason == DiscardReason.DIS }.rejectedWeight).isEqualTo(15.0)
    }

    @Test
    fun `execute Should collect faoZones on DIS discard entries`() {
        given(logbookReportRepository.findAllTrips(any())).willReturn(listOf(trip))
        val catchA =
            LogbookFishingCatch().also {
                it.species = "NCA"
                it.faoZone = "27.7.b"
                it.weight = 200.0
            }
        val catchB =
            LogbookFishingCatch().also {
                it.species = "NCA"
                it.faoZone = "27.7.c"
                it.weight = 100.0
            }
        given(getLogbookMessages.execute(any(), any(), any(), any()))
            .willReturn(listOf(makeDisMessage(listOf(catchA, catchB))))

        val result = GetSpeciesControlPrefillFromLogbook(logbookReportRepository, getLogbookMessages).execute(cfr)

        assertThat(result).hasSize(1)
        val species = result.first()
        assertThat(species.discardReason).isEqualTo(DiscardReason.DIS)
        assertThat(species.rejectedWeight).isEqualTo(300.0)
        assertThat(species.faoZones).containsExactlyInAnyOrder("27.7.b", "27.7.c")
    }

    @Test
    fun `execute Should return separate catch and discard entries for the same species`() {
        given(logbookReportRepository.findAllTrips(any())).willReturn(listOf(trip))
        val farCatch =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.faoZone = "27.8.a"
                it.presentation = "GUT"
                it.weight = 500.0
            }
        val disCatch =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.weight = 50.0
            }
        given(getLogbookMessages.execute(any(), any(), any(), any()))
            .willReturn(listOf(makeFarMessage(listOf(farCatch)), makeDisMessage(listOf(disCatch))))

        val result = GetSpeciesControlPrefillFromLogbook(logbookReportRepository, getLogbookMessages).execute(cfr)

        assertThat(result).hasSize(2)
        val catch = result.first { it.discardReason == null }
        assertThat(catch.speciesCode).isEqualTo("HKE")
        assertThat(catch.faoZones).containsExactly("27.8.a")
        assertThat(catch.presentationCodes).containsExactly("GUT")
        assertThat(catch.rejectedWeight).isNull()
        val discard = result.first { it.discardReason == DiscardReason.DIS }
        assertThat(discard.speciesCode).isEqualTo("HKE")
        assertThat(discard.rejectedWeight).isEqualTo(50.0)
    }

    @Test
    fun `execute Should include species from FAR only and DIS only in the result`() {
        given(logbookReportRepository.findAllTrips(any())).willReturn(listOf(trip))
        val farCatch =
            LogbookFishingCatch().also {
                it.species = "COD"
                it.faoZone = "27.4"
                it.weight = 200.0
            }
        val disCatch =
            LogbookFishingCatch().also {
                it.species = "HKE"
                it.weight = 30.0
            }
        given(getLogbookMessages.execute(any(), any(), any(), any()))
            .willReturn(listOf(makeFarMessage(listOf(farCatch)), makeDisMessage(listOf(disCatch))))

        val result = GetSpeciesControlPrefillFromLogbook(logbookReportRepository, getLogbookMessages).execute(cfr)

        assertThat(result).hasSize(2)
        val cod = result.first { it.speciesCode == "COD" }
        assertThat(cod.faoZones).containsExactly("27.4")
        assertThat(cod.rejectedWeight).isNull()
        val hke = result.first { it.speciesCode == "HKE" }
        assertThat(hke.rejectedWeight).isEqualTo(30.0)
        assertThat(hke.faoZones).isNull()
    }
}
