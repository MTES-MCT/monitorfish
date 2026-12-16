package fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions

import com.neovisionaries.i18n.CountryCode
import fr.gouv.cnsp.monitorfish.config.Patchable
import fr.gouv.cnsp.monitorfish.domain.EU_COUNTRY_CODES
import fr.gouv.cnsp.monitorfish.domain.FRENCH_COUNTRY_CODES
import fr.gouv.cnsp.monitorfish.domain.entities.control_unit.LegacyControlUnit
import fr.gouv.cnsp.monitorfish.domain.exceptions.BackendUsageErrorCode
import fr.gouv.cnsp.monitorfish.domain.exceptions.BackendUsageException
import java.time.ZonedDateTime

data class MissionAction(
    val id: Int? = null,
    val missionId: Int,
    val vesselId: Int? = null,
    val vesselName: String? = null,
    val internalReferenceNumber: String? = null,
    val externalReferenceNumber: String? = null,
    val ircs: String? = null,
    val flagState: CountryCode,
    val districtCode: String? = null,
    val faoAreas: List<String> = listOf(),
    val actionType: MissionActionType,
    @Patchable
    var actionDatetimeUtc: ZonedDateTime,
    @Patchable
    var actionEndDatetimeUtc: ZonedDateTime? = null,
    val emitsVms: ControlCheck? = null,
    val emitsAis: ControlCheck? = null,
    val vmsEmissionControlBeforeArrival: ControlCheck? = null,
    val portEntranceAndLandingAuthorized: ControlCheck? = null,
    val flightGoals: List<FlightGoal> = listOf(),
    val logbookOpenedPriorToControl: ControlCheck? = null,
    val logbookMatchesActivity: ControlCheck? = null,
    val licencesMatchActivity: ControlCheck? = null,
    val speciesWeightControlled: ControlCheck? = null,
    val speciesSizeControlled: ControlCheck? = null,
    val separateStowageOfPreservedSpecies: ControlCheck? = null,
    val propulsionEnginePowerControl: ControlCheck? = null,
    val gangwayPresentAndCompliant: ControlCheck? = null,
    val europeanFishingLicenceValid: ControlCheck? = null,
    val stowagePlanPresent: ControlCheck? = null,
    val onboardWeighingPermit: ControlCheck? = null,
    val weighingCertificateAndSystemsValid: ControlCheck? = null,
    val underSizedSeparateStowage: ControlCheck? = null,
    val underSizedSeparateRecording: ControlCheck? = null,
    val weightControlMethod: WeightControlMethod? = null,
    val approvedWeighingOperatorInformation: ControlCheck? = null,
    val holdControlledAfterUnloading: ControlCheck? = null,
    val weighingDerogation: ControlCheck? = null,
    val weighingDerogationType: WeighingDerogationType? = null,
    val weighingDerogationValid: ControlCheck? = null,
    val goodsDestination: GoodsDestination? = null,
    val licencesAndLogbookObservations: String? = null,
    val infractions: List<Infraction> = listOf(),
    val speciesObservations: String? = null,
    val seizureAndDiversion: Boolean? = null,
    val numberOfVesselsFlownOver: Int? = null,
    val unitWithoutOmegaGauge: Boolean? = null,
    val controlQualityComments: String? = null,
    val userTrigram: String,
    val segments: List<FleetSegment> = listOf(),
    val facade: String? = null,
    val longitude: Double? = null,
    val latitude: Double? = null,
    val portLocode: String? = null,
    // This field is only used when fetching missions
    var portName: String? = null,
    val isPrioritized: Boolean = false,
    val seizureAndDiversionComments: String? = null,
    val otherComments: String? = null,
    val gearOnboard: List<GearControl> = listOf(),
    val speciesOnboard: List<SpeciesOnboardControl> = listOf(),
    val discardedSpecies: List<DiscardedSpeciesControl> = listOf(),
    val vesselGroups: List<MissionActionVesselGroup> = listOf(),
    val tripReportings: List<MissionActionReporting> = listOf(),
    val isFromPoseidon: Boolean,
    val isLastHaul: Boolean = false,
    /**
     * This field is only used by the `GetVesselControls` use-case.
     * /!\ Do not use it to get `controlUnits` as the field will be empty be default.
     */
    var controlUnits: List<LegacyControlUnit> = listOf(),
    val isDeleted: Boolean,
    val hasSomeGearsSeized: Boolean,
    val hasSomeSpeciesSeized: Boolean,
    val speciesQuantitySeized: Int? = null,
    val completedBy: String? = null,
    val completion: Completion,
    val isAdministrativeControl: Boolean? = null,
    val isComplianceWithWaterRegulationsControl: Boolean? = null,
    val isSafetyEquipmentAndStandardsComplianceControl: Boolean? = null,
    val isSeafarersControl: Boolean? = null,
    val isINNControl: Boolean = false,
    val isUnitBoarded: Boolean? = null,
    val isEISR: Boolean? = null,
    @Patchable
    var observationsByUnit: String? = null,
    @Patchable
    var isLocked: Boolean? = null,
    @Patchable
    var lastLockDatetimeUtc: ZonedDateTime? = null,
) {
    fun verify() {
        val controlTypes =
            listOf(
                MissionActionType.AIR_CONTROL,
                MissionActionType.LAND_CONTROL,
                MissionActionType.SEA_CONTROL,
            )

        if (controlTypes.any { it == this.actionType }) {
            require(this.vesselId != null) {
                "A control must specify a vessel: the `vesselId` must be given."
            }

            require(this.userTrigram.isNotEmpty()) {
                "A control must specify a user trigram: the `userTrigram` must be given."
            }

            when (this.actionType) {
                MissionActionType.AIR_CONTROL -> checkControlPosition()
                MissionActionType.SEA_CONTROL -> checkControlPosition()
                MissionActionType.LAND_CONTROL -> checkControlPort()
                else -> {}
            }
        }
    }

    fun verifyIsNotLocked() {
        if (isLocked == true) {
            throw BackendUsageException(
                BackendUsageErrorCode.MISSION_ACTION_LOCKED,
                "Mission action $id cannot be modified: it is locked by the control unit.",
            )
        }
    }

    /**
     * A control targets a prioritized vessel when, at the moment of control, the vessel belonged to a
     * priority group or had a reporting opened during its current trip (both derived from the snapshot),
     * when the control is an INN one, or when a third country vessel lands in a French port.
     *
     * /!\ Kept in sync with `getPriorityTargetReasons()` in the frontend, which displays the reasons.
     */
    fun computeIsPrioritized(): Boolean =
        vesselGroups.any { it.isPriorityGroup } ||
            tripReportings.isNotEmpty() ||
            isINNControl ||
            isThirdCountryVesselLandingInFrance()

    /**
     * A UN/LOCODE is prefixed with the ISO alpha-2 code of the territory the port belongs to, so overseas
     * ports carry their own code (`RE`, `GF`...) rather than `FR`.
     */
    private fun isThirdCountryVesselLandingInFrance(): Boolean {
        val portCountryCode = portLocode?.take(2) ?: return false

        return actionType == MissionActionType.LAND_CONTROL &&
            FRENCH_COUNTRY_CODES.contains(portCountryCode) &&
            flagState != CountryCode.UNDEFINED &&
            !EU_COUNTRY_CODES.contains(flagState.alpha2)
    }

    fun containsNoInfractions(): Boolean = infractions.isEmpty()

    fun containsInfractionsWithRecord(): Boolean = infractions.any { it.infractionType == InfractionType.WITH_RECORD }

    fun containsInfractionsWithoutRecord(): Boolean =
        infractions.any { it.infractionType == InfractionType.WITHOUT_RECORD }

    private fun checkControlPosition() {
        require(this.longitude != null) {
            "A control must specify a position: the `longitude` must be given."
        }
        require(this.latitude != null) {
            "A control must specify a position: the `latitude` must be given."
        }
    }

    private fun checkControlPort() {
        require(this.portLocode != null) {
            "A land control must specify a port: the `portLocode` must be given."
        }
    }
}
