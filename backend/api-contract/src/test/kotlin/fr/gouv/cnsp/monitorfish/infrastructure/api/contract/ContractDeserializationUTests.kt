package fr.gouv.cnsp.monitorfish.infrastructure.api.contract

import com.fasterxml.jackson.databind.DeserializationFeature
import com.fasterxml.jackson.databind.json.JsonMapper
import com.fasterxml.jackson.datatype.jdk8.Jdk8Module
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule
import com.fasterxml.jackson.module.kotlin.KotlinModule
import com.fasterxml.jackson.module.kotlin.readValue
import com.neovisionaries.i18n.CountryCode
import org.assertj.core.api.Assertions.assertThat
import java.time.ZonedDateTime
import java.util.Optional
import kotlin.test.Test
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v2.PublicMissionActionDataOutput as PublicMissionActionDataOutputV2
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.PublicMissionActionDataOutput as PublicMissionActionDataOutputV3
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.TrawlData as TrawlDataV3

class ContractDeserializationUTests {
    private val mapper =
        JsonMapper
            .builder()
            .addModule(KotlinModule.Builder().build())
            .addModule(JavaTimeModule())
            .addModule(Jdk8Module())
            .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build()

    private val publicMissionActionJson =
        """
        {
          "id": 12,
          "flagState": "FR",
          "missionId": 34,
          "actionType": "SEA_CONTROL",
          "actionDatetimeUtc": "2026-06-10T08:42:00Z",
          "emitsVms": "YES",
          "infractions": [{ "infractionType": "WITH_RECORD", "natinf": 27689, "threat": "Obligations déclaratives" }],
          "gearOnboard": [{ "gearCode": "OTB", "hasUncontrolledMesh": false, "wireType": "SINGLE" }],
          "speciesOnboard": [{ "speciesCode": "SOL", "isNotLanded": true }],
          "discardedSpecies": [{ "speciesCode": "HKE", "discardReason": "DIM", "discardReasonName": "de minimis" }],
          "segments": [{ "segment": "NWW01", "segmentName": "Chalutiers" }],
          "vesselGroups": [{ "id": 1, "name": "Groupe", "color": "#ff0000", "type": "FIXED" }],
          "tripReportings": [{ "id": 5, "type": "ALERT", "threats": [{ "natinfCode": 7059 }] }],
          "controlUnits": [{
            "id": 1, "administration": "DIRM", "isArchived": false, "name": "PAM Jeanne Barret",
            "resources": [{ "id": 2, "name": "Jeanne Barret", "type": "PATROL_BOAT" }]
          }],
          "userTrigram": "LTH",
          "hasSomeGearsSeized": false,
          "hasSomeSpeciesSeized": false,
          "completion": "TO_COMPLETE",
          "isFromPoseidon": false,
          "isLastHaul": false,
          "vesselType": "Chalutier",
          "pnoPurpose": "LAN",
          "someFieldAddedLater": "is ignored"
        }
        """.trimIndent()

    @Test
    fun `PublicMissionActionDataOutput Should be read from the flattened public API payload`() {
        // When
        val output = mapper.readValue<PublicMissionActionDataOutput>(publicMissionActionJson)

        // Then
        assertThat(output.vesselType).isEqualTo("Chalutier")
        assertThat(output.pnoPurpose).isEqualTo(LogbookMessagePurpose.LAN)
        with(output.missionAction) {
            assertThat(id).isEqualTo(12)
            assertThat(flagState).isEqualTo(CountryCode.FR)
            assertThat(actionType).isEqualTo(MissionActionType.SEA_CONTROL)
            assertThat(actionDatetimeUtc.toInstant()).isEqualTo(ZonedDateTime.parse("2026-06-10T08:42:00Z").toInstant())
            assertThat(emitsVms).isEqualTo(ControlCheck.YES)
            assertThat(infractions.single().natinf).isEqualTo(27689)
            assertThat(gearOnboard.single().wireType).isEqualTo(WireType.SINGLE)
            assertThat(speciesOnboard.single().isNotLanded).isTrue()
            assertThat(discardedSpecies.single().discardReason).isEqualTo(DiscardReason.DIM)
            assertThat(segments.single().segment).isEqualTo("NWW01")
            assertThat(vesselGroups.single().type).isEqualTo(GroupType.FIXED)
            assertThat(
                tripReportings
                    .single()
                    .threats
                    .single()
                    .natinfCode,
            ).isEqualTo(7059)
            assertThat(
                controlUnits
                    .single()
                    .resources
                    .single()
                    .type,
            ).isEqualTo(ControlUnitResourceType.PATROL_BOAT)
            assertThat(completion).isEqualTo(Completion.TO_COMPLETE)
        }
    }

    @Test
    fun `MissionActionDataOutput Should be read from the public API payload, ignoring public-only fields`() {
        // When
        val output = mapper.readValue<MissionActionDataOutput>(publicMissionActionJson)

        // Then
        assertThat(output.id).isEqualTo(12)
        assertThat(output.controlUnits.single().name).isEqualTo("PAM Jeanne Barret")
    }

    @Test
    fun `v2 PublicMissionActionDataOutput Should be read from the flattened public API payload with the weighing derogation`() {
        // Given
        val json =
            """
            {
              "id": 12,
              "flagState": "FR",
              "missionId": 34,
              "actionType": "LAND_CONTROL",
              "actionDatetimeUtc": "2026-06-10T08:42:00Z",
              "weightControlMethod": "CRATE_COUNT",
              "weighingDerogation": "YES",
              "weighingDerogationType": "WEIGHING_AFTER_TRANSPORT",
              "weighingDerogationValid": "NO",
              "goodsDestination": "LANDING_MEMBER_STATE",
              "gearOnboard": [{ "gearCode": "OTB", "declaredMesh": 70.0, "wireType": "SINGLE" }],
              "speciesOnboard": [
                { "speciesCode": "HKE", "presentationCodes": ["WHL"] },
                { "speciesCode": "HKE", "presentationCodes": ["GUT"] }
              ],
              "userTrigram": "LTH",
              "hasSomeGearsSeized": false,
              "hasSomeSpeciesSeized": false,
              "completion": "TO_COMPLETE",
              "isFromPoseidon": false,
              "isLastHaul": false,
              "tripNumber": "20210001"
            }
            """.trimIndent()

        // When
        val output = mapper.readValue<PublicMissionActionDataOutputV2>(json)

        // Then
        assertThat(output.tripNumber).isEqualTo("20210001")
        with(output.missionAction) {
            assertThat(weightControlMethod).isEqualTo(WeightControlMethod.CRATE_COUNT)
            assertThat(weighingDerogation).isEqualTo(ControlCheck.YES)
            assertThat(weighingDerogationType).isEqualTo(WeighingDerogationType.WEIGHING_AFTER_TRANSPORT)
            assertThat(weighingDerogationValid).isEqualTo(ControlCheck.NO)
            assertThat(goodsDestination).isEqualTo(GoodsDestination.LANDING_MEMBER_STATE)
            assertThat(gearOnboard.single().declaredMesh).isEqualTo(70.0)
            assertThat(gearOnboard.single().wireType).isEqualTo(WireType.SINGLE)
            assertThat(speciesOnboard.map { it.presentationCodes }).containsExactly(listOf("WHL"), listOf("GUT"))
        }
    }

    @Test
    fun `v3 PublicMissionActionDataOutput Should be read from the flattened public API payload with typed gear controls`() {
        // Given
        val json =
            """
            {
              "id": 12,
              "flagState": "FR",
              "missionId": 34,
              "actionType": "SEA_CONTROL",
              "actionDatetimeUtc": "2026-06-10T08:42:00Z",
              "gearOnboard": [
                {
                  "gearCode": "OTB",
                  "gearInWater": true,
                  "control": {
                    "type": "TRAWL",
                    "declaredWireType": "SINGLE",
                    "declaredMeshMillimeters": 70.0
                  }
                }
              ],
              "userTrigram": "LTH",
              "hasSomeGearsSeized": false,
              "hasSomeSpeciesSeized": false,
              "completion": "TO_COMPLETE",
              "isFromPoseidon": false,
              "isLastHaul": false,
              "tripNumber": "20210001"
            }
            """.trimIndent()

        // When
        val output = mapper.readValue<PublicMissionActionDataOutputV3>(json)

        // Then
        assertThat(output.tripNumber).isEqualTo("20210001")
        with(output.missionAction) {
            val gearControl = gearOnboard.single()
            val control = gearControl.control as TrawlDataV3
            assertThat(gearControl.gearInWater).isTrue()
            assertThat(control.declaredMeshMillimeters).isEqualTo(70.0)
            assertThat(control.declaredWireType).isEqualTo(WireType.SINGLE)
        }
    }

    @Test
    fun `PatchableMissionActionDataInput Should omit untouched fields and send cleared ones as null`() {
        // Given
        val input =
            PatchableMissionActionDataInput(
                actionDatetimeUtc = null,
                actionEndDatetimeUtc = Optional.empty(),
                observationsByUnit = Optional.of("RAS"),
            )

        // When
        val json = mapper.writeValueAsString(input)

        // Then
        assertThat(json).isEqualTo("""{"actionEndDatetimeUtc":null,"observationsByUnit":"RAS"}""")
    }

    @Test
    fun `PatchableMissionActionDataInput Should send the lock fields When they are set`() {
        // Given
        val input =
            PatchableMissionActionDataInput(
                actionDatetimeUtc = null,
                actionEndDatetimeUtc = null,
                observationsByUnit = null,
                isLocked = Optional.of(true),
                lastLockDatetimeUtc = Optional.empty(),
            )

        // When
        val json = mapper.writeValueAsString(input)

        // Then
        assertThat(json).isEqualTo("""{"isLocked":true,"lastLockDatetimeUtc":null}""")
    }
}
