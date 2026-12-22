package fr.gouv.cnsp.monitorfish.infrastructure.api.public_api.outputs

import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.DiscardReason
import fr.gouv.cnsp.monitorfish.domain.use_cases.mission.mission_actions.EnrichedMissionAction
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.DiscardedSpeciesControlDataOutput
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.PublicMissionActionDataOutput
import fr.gouv.cnsp.monitorfish.infrastructure.api.outputs.toMissionActionDataOutput
import fr.gouv.cnsp.monitorfish.infrastructure.api.outputs.toMissionActionDataOutputV2
import fr.gouv.cnsp.monitorfish.infrastructure.api.outputs.toMissionActionDataOutputV3
import fr.gouv.cnsp.monitorfish.infrastructure.api.outputs.utils.toContract
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v2.PublicMissionActionDataOutput as PublicMissionActionDataOutputV2
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.PublicMissionActionDataOutput as PublicMissionActionDataOutputV3

fun EnrichedMissionAction.toPublicMissionActionDataOutput() =
    PublicMissionActionDataOutput(
        missionAction =
            missionAction
                .toMissionActionDataOutput(useThreatHierarchyForForm = false)
                .let { it.copy(discardedSpecies = it.discardedSpecies.withNames(discardedSpeciesNamesByCode)) },
        vesselLength = vessel?.length,
        vesselType = vessel?.vesselType,
        imo = vessel?.imo,
        proprietorName = vessel?.proprietorName,
        proprietorPhones = vessel?.proprietorPhones,
        proprietorEmails = vessel?.proprietorEmails,
        proprietorNationality = vessel?.proprietorNationality,
        proprietorAddress = vessel?.proprietorAddress,
        chartererName = vessel?.operatorName,
        chartererPhones = vessel?.operatorPhones,
        chartererEmail = vessel?.operatorEmail,
        chartererNationality = vessel?.operatorNationality,
        chartererAddress = vessel?.operatorAddress,
        tripNumber = tripNumber,
        pnoReportId = pnoReportId,
        pnoPurpose = pnoPurpose?.toContract(),
        lastDeparturePortLocode = lastDeparturePortLocode,
        lastDeparturePortName = lastDeparturePortName,
        lastDepartureDateTime = lastDepartureDateTime,
    )

fun EnrichedMissionAction.toPublicMissionActionDataOutputV2() =
    PublicMissionActionDataOutputV2(
        missionAction =
            missionAction
                .toMissionActionDataOutputV2(useThreatHierarchyForForm = false)
                .let { it.copy(discardedSpecies = it.discardedSpecies.withNames(discardedSpeciesNamesByCode)) },
        vesselLength = vessel?.length,
        vesselType = vessel?.vesselType,
        imo = vessel?.imo,
        proprietorName = vessel?.proprietorName,
        proprietorPhones = vessel?.proprietorPhones,
        proprietorEmails = vessel?.proprietorEmails,
        proprietorNationality = vessel?.proprietorNationality,
        proprietorAddress = vessel?.proprietorAddress,
        chartererName = vessel?.operatorName,
        chartererPhones = vessel?.operatorPhones,
        chartererEmail = vessel?.operatorEmail,
        chartererNationality = vessel?.operatorNationality,
        chartererAddress = vessel?.operatorAddress,
        tripNumber = tripNumber,
        pnoReportId = pnoReportId,
        pnoPurpose = pnoPurpose?.toContract(),
        lastDeparturePortLocode = lastDeparturePortLocode,
        lastDeparturePortName = lastDeparturePortName,
        lastDepartureDateTime = lastDepartureDateTime,
    )

fun EnrichedMissionAction.toPublicMissionActionDataOutputV3() =
    PublicMissionActionDataOutputV3(
        missionAction =
            missionAction
                .toMissionActionDataOutputV3(useThreatHierarchyForForm = false)
                .let { it.copy(discardedSpecies = it.discardedSpecies.withNames(discardedSpeciesNamesByCode)) },
        vesselLength = vessel?.length,
        vesselType = vessel?.vesselType,
        imo = vessel?.imo,
        proprietorName = vessel?.proprietorName,
        proprietorPhones = vessel?.proprietorPhones,
        proprietorEmails = vessel?.proprietorEmails,
        proprietorNationality = vessel?.proprietorNationality,
        proprietorAddress = vessel?.proprietorAddress,
        chartererName = vessel?.operatorName,
        chartererPhones = vessel?.operatorPhones,
        chartererEmail = vessel?.operatorEmail,
        chartererNationality = vessel?.operatorNationality,
        chartererAddress = vessel?.operatorAddress,
        tripNumber = tripNumber,
        pnoReportId = pnoReportId,
        pnoPurpose = pnoPurpose?.toContract(),
        lastDeparturePortLocode = lastDeparturePortLocode,
        lastDeparturePortName = lastDeparturePortName,
        lastDepartureDateTime = lastDepartureDateTime,
    )

private fun List<DiscardedSpeciesControlDataOutput>.withNames(speciesNamesByCode: Map<String, String>) =
    map {
        it.copy(
            speciesName = speciesNamesByCode[it.speciesCode],
            discardReasonName = it.discardReason?.let { reason -> DiscardReason.valueOf(reason.name).label },
        )
    }
