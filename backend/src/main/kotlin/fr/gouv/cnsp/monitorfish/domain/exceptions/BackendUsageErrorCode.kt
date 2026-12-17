package fr.gouv.cnsp.monitorfish.domain.exceptions

/**
 * Error code thrown when the request is valid but the Backend cannot process it.
 *
 * It's most likely a Frontend error. But it may also be a Backend bug.
 *
 * ## Examples
 * - Attempting to create a resource that has already been created.
 * - Attempting to delete a resource that doesn't exist anymore.
 *
 * ### ⚠️ Important
 * **Don't forget to mirror any update here in the corresponding Frontend enum.**
 */
enum class BackendUsageErrorCode {
    /** Thrown when a related resource is found but has missing required props. */
    MISSING_PROPS_ON_RELATED_RESOURCE,

    /** Thrown when a resource is expected to exist but doesn't. */
    NOT_FOUND,

    /** Thrown when a resource could not be modified because of user rights */
    UNAUTHORIZED,

    /** Thrown when a resource could not be updated. */
    COULD_NOT_UPDATE,

    /** Thrown when a mission action cannot be modified because the control unit has locked it. */
    MISSION_ACTION_LOCKED,

    /** Thrown when a past date is expected but a future one is given. */
    FUTURE_DATE_TIME,

    /** Thrown when a resource does not found, but it may happen. */
    NOT_FOUND_BUT_OK,
}
