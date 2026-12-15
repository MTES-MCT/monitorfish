package fr.gouv.cnsp.monitorfish.domain.entities.logbook

/**
 * Type of a catch declared in a FAR (`FA_CATCH_TYPE`).
 *
 * When the `catchType` attribute is omitted in a catch, it is assumed to be `ONBOARD`.
 */
enum class LogbookCatchType {
    ONBOARD,
    ALLOCATED_TO_QUOTA,
    SAMPLE,
    KEPT_IN_NET,
    TAKEN_ONBOARD,
    RELEASED,
    DISCARDED,
    DEMINIMIS,
    UNLOADED,
    LOADED,
    BY_CATCH,
}
