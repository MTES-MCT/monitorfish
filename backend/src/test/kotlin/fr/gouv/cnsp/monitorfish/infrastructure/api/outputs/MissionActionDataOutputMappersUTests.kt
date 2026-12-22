package fr.gouv.cnsp.monitorfish.infrastructure.api.outputs

import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.DredgeData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.GearControl
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.Infraction
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.InfractionType
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.OttData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.TrawlData
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.WireType
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.InfractionType as ContractInfractionType
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.WireType as ContractWireType
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.OttData as ContractOttData

class MissionActionDataOutputMappersUTests {
    @Test
    fun `toMissionActionInfractionDataOutputWithThreatHierarchy Should map a pending infraction without any threat`() {
        // Given
        val infraction =
            Infraction(
                infractionType = InfractionType.PENDING,
                comments = "En attente de PV",
            )

        // When
        val output = infraction.toMissionActionInfractionDataOutputWithThreatHierarchy()

        // Then
        assertThat(output.infractionType).isEqualTo(ContractInfractionType.PENDING)
        assertThat(output.threats).isNull()
        assertThat(output.natinf).isNull()
        assertThat(output.comments).isEqualTo("En attente de PV")
    }

    @Test
    fun `toMissionActionInfractionDataOutputWithThreatHierarchy Should map a pending infraction with its threat`() {
        // Given
        val infraction =
            Infraction(
                infractionType = InfractionType.PENDING,
                natinf = 27689,
                threat = "Obligations déclaratives",
                threatCharacterization = "DEP",
                comments = "En attente de PV",
            )

        // When
        val output = infraction.toMissionActionInfractionDataOutputWithThreatHierarchy()

        // Then
        assertThat(output.infractionType).isEqualTo(ContractInfractionType.PENDING)
        val threat = output.threats!!.single()
        assertThat(threat.value).isEqualTo("Obligations déclaratives")
        assertThat(threat.children.single().value).isEqualTo("DEP")
        assertThat(
            threat.children
                .single()
                .children
                .single()
                .value,
        ).isEqualTo(27689)
        assertThat(output.comments).isEqualTo("En attente de PV")
    }

    @Test
    fun `toGearControlDataOutputV1V2 Should expose the legacy flat fields from typed controls`() {
        // Given
        val ott =
            GearControl().apply {
                gearCode = "OTT"
                control =
                    OttData(
                        port =
                            TrawlData(
                                declaredMeshMillimeters = 70.0,
                                controlledMeshMillimeters = 68.0,
                                declaredAverageWireThicknessMillimeters = 1.5,
                                declaredWireType = WireType.SINGLE,
                            ),
                        starboard =
                            TrawlData(
                                declaredMeshMillimeters = 50.0,
                                controlledMeshMillimeters = 60.0,
                            ),
                    )
            }
        val dredge =
            GearControl().apply {
                gearCode = "DRB"
                control =
                    DredgeData(
                        declaredRingsDiameterMillimeters = 96.0,
                        controlledRingsDiameterMillimeters = 95.0,
                    )
            }

        // When
        val legacyOtt = ott.toGearControlDataOutputV1V2()
        val legacyDredge = dredge.toGearControlDataOutputV1V2()
        val v3Ott = ott.toGearControlDataOutputV3()

        // Then
        assertThat(legacyOtt.declaredMesh).isEqualTo(50.0)
        assertThat(legacyOtt.controlledMesh).isEqualTo(60.0)
        assertThat(legacyOtt.averageWireThickness).isEqualTo(1.5)
        assertThat(legacyOtt.wireType).isEqualTo(ContractWireType.SINGLE)
        assertThat(legacyOtt.hasUncontrolledMesh).isFalse()
        assertThat(legacyDredge.declaredMesh).isEqualTo(96.0)
        assertThat(legacyDredge.controlledMesh).isEqualTo(95.0)
        assertThat(v3Ott.control).isInstanceOf(ContractOttData::class.java)
    }
}
