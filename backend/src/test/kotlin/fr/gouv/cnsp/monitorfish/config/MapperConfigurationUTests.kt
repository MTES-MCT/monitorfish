package fr.gouv.cnsp.monitorfish.config

import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.EmptyData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GearControl
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.TrawlData
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.PatchableMissionActionDataInput
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import java.time.ZonedDateTime
import java.util.Optional

class MapperConfigurationUTests {
    private val mapper = MapperConfiguration().objectMapper()

    @Test
    fun `objectMapper Should register the Jdk8 module required to deserialize Optional fields`() {
        // The MVC mapper must not depend on classpath scanning to find the Jdk8 module:
        // jackson-datatype-jdk8 is present on the test classpath through test-only
        // dependencies, but production only has the dependencies declared in build.gradle.kts.
        assertThat(mapper.registeredModuleIds).contains("com.fasterxml.jackson.datatype.jdk8.Jdk8Module")
    }

    @Test
    fun `objectMapper Should deserialize Optional datetime fields of a PATCH mission action payload`() {
        // Given
        val payload =
            """{"observationsByUnit":null,"actionDatetimeUtc":"2026-06-10T08:42:00Z","actionEndDatetimeUtc":"2026-06-10T09:30:59Z"}"""

        // When
        val input = mapper.readValue(payload, PatchableMissionActionDataInput::class.java)

        // Then
        assertThat(input.actionDatetimeUtc).isEqualTo(Optional.of(ZonedDateTime.parse("2026-06-10T08:42:00Z")))
        assertThat(input.actionEndDatetimeUtc).isEqualTo(Optional.of(ZonedDateTime.parse("2026-06-10T09:30:59Z")))
        assertThat(input.observationsByUnit).isEqualTo(Optional.empty<String>())
    }

    @Test
    fun `objectMapper Should deserialize the lock fields of a PATCH mission action payload`() {
        // Given
        val payload = """{"isLocked":true,"lastLockDatetimeUtc":null}"""

        // When
        val input = mapper.readValue(payload, PatchableMissionActionDataInput::class.java)

        // Then
        assertThat(input.isLocked).isEqualTo(Optional.of(true))
        assertThat(input.lastLockDatetimeUtc).isEqualTo(Optional.empty<ZonedDateTime>())
        assertThat(input.observationsByUnit).isNull()
    }

    @Test
    fun `objectMapper Should serialize the gear type discriminator inside the control object`() {
        // Given
        val gearControl =
            GearControl().also {
                it.gearCode = "OTB"
                it.control = TrawlData(declaredMeshMillimeters = 80.0, controlledMeshMillimeters = 82.0)
            }

        // When
        val json = mapper.writeValueAsString(gearControl)

        // Then
        val tree = mapper.readTree(json)
        assertThat(tree.get("type")).isNull()
        assertThat(tree.path("control").path("type").asText()).isEqualTo("TRAWL")
        assertThat(tree.path("control").path("declaredMeshMillimeters").asDouble()).isEqualTo(80.0)
    }

    @Test
    fun `objectMapper Should serialize and deserialize an EmptyData gear control`() {
        // Given
        val gearControl =
            GearControl().also {
                it.gearCode = "MIS"
                it.control = EmptyData
            }

        // When
        val json = mapper.writeValueAsString(gearControl)

        // Then
        val tree = mapper.readTree(json)
        assertThat(tree.path("control").path("type").asText()).isEqualTo("EMPTY")
        assertThat(tree.path("control").size()).isEqualTo(1)

        // When
        val deserialized = mapper.readValue(json, GearControl::class.java)

        // Then
        assertThat(deserialized.control).isEqualTo(EmptyData)
    }

    @Test
    fun `objectMapper Should deserialize the gear control field from its type discriminator`() {
        // Given
        val json =
            """{"gearCode":"OTB","control":""" +
                """{"type":"TRAWL","declaredMeshMillimeters":80.0,"controlledMeshMillimeters":82.0}}"""

        // When
        val gearControl = mapper.readValue(json, GearControl::class.java)

        // Then
        assertThat(gearControl.control).isInstanceOf(TrawlData::class.java)
        val trawl = gearControl.control as TrawlData
        assertThat(trawl.declaredMeshMillimeters).isEqualTo(80.0)
        assertThat(trawl.controlledMeshMillimeters).isEqualTo(82.0)
    }
}
