package fr.gouv.cnsp.monitorfish.infrastructure.api.outputs

import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.ControlsSummary
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.MissionActionDataOutput

data class ControlsSummaryDataOutput(
    val vesselId: Int,
    val numberOfDiversions: Int,
    val numberOfControlsWithSomeGearsSeized: Int,
    val numberOfControlsWithSomeSpeciesSeized: Int,
    val controls: List<MissionActionDataOutput>,
    val inquiries: List<InquiryDataOutput>,
) {
    companion object {
        fun fromControlsSummary(controlsSummary: ControlsSummary) =
            ControlsSummaryDataOutput(
                vesselId = controlsSummary.vesselId,
                numberOfDiversions = controlsSummary.numberOfDiversions,
                numberOfControlsWithSomeGearsSeized = controlsSummary.numberOfControlsWithSomeGearsSeized,
                numberOfControlsWithSomeSpeciesSeized = controlsSummary.numberOfControlsWithSomeSpeciesSeized,
                controls =
                    controlsSummary.controls.map {
                        it.toMissionActionDataOutputV3(useThreatHierarchyForForm = false)
                    },
                inquiries = controlsSummary.inquiries.map { InquiryDataOutput.fromInquiry(it) },
            )
    }
}
