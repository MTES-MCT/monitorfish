package fr.gouv.cnsp.monitorfish.domain.entities.gear

/**
 * Classifies a gear for mission controls, discriminating which control measurements apply to it.
 *
 * The value is stored on the gear referential (`fishing_gear_codes.control_type`, seeded from
 * `pipeline/src/data/fishing_gear_control_types.csv`) and read via [Gear.controlType], so it is not
 * derived from the gear code and category.
 */
enum class GearControlType {
    TRAWL,
    OTT,
    NET,
    LINE,
    TRAP,
    DREDGE,
    GENERIC,
}
