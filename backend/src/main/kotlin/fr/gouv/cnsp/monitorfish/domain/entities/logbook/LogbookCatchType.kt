package fr.gouv.cnsp.monitorfish.domain.entities.logbook

import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.DiscardReason

enum class LogbookCatchType(
    val discardReason: DiscardReason? = null,
) {
    ONBOARD,
    ALLOCATED_TO_QUOTA,
    SAMPLE,
    KEPT_IN_NET,
    TAKEN_ONBOARD,
    RELEASED,
    DISCARDED(DiscardReason.DIS),
    DEMINIMIS(DiscardReason.DIM),
    UNLOADED,
    LOADED,
    BY_CATCH,
}
