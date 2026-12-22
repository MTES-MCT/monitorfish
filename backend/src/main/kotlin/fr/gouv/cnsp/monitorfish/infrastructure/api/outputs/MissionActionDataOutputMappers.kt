package fr.gouv.cnsp.monitorfish.infrastructure.api.outputs

import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.Infraction
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.InfractionType
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.MissionAction
import fr.gouv.cnsp.monitorfish.domain.entities.mission.mission_actions.WeightControlMethod
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.MissionActionDataOutput
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.MissionActionInfractionDataOutput
import fr.gouv.cnsp.monitorfish.infrastructure.api.outputs.utils.toContract
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.ControlCheck as ContractControlCheck
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.InfractionType as ContractInfractionType
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v2.MissionActionDataOutput as MissionActionDataOutputV2
import fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3.MissionActionDataOutput as MissionActionDataOutputV3

fun Infraction.toMissionActionInfractionDataOutputWithThreatHierarchy(): MissionActionInfractionDataOutput {
    // A pending infraction may have no threat/NATINF yet, so there is no hierarchy to build
    if (infractionType == InfractionType.PENDING && natinf == null) {
        return MissionActionInfractionDataOutput(
            infractionType = ContractInfractionType.PENDING,
            comments = comments,
        )
    }

    return MissionActionInfractionDataOutput(
        infractionType = infractionType!!.toContract(),
        threats = listOf(InfractionThreatCharacterizationDataOutput.fromInfraction(this)),
        comments = comments,
    )
}

fun Infraction.toMissionActionInfractionDataOutput() =
    MissionActionInfractionDataOutput(
        infractionType = infractionType!!.toContract(),
        natinf = natinf,
        natinfDescription = natinfDescription,
        threat = threat ?: "Famille inconnue",
        threatCharacterization = threatCharacterization ?: "Type inconnu",
        comments = comments,
    )

fun MissionAction.toMissionActionDataOutput(useThreatHierarchyForForm: Boolean = true) =
    MissionActionDataOutput(
        id = id,
        vesselId = vesselId,
        vesselName = vesselName,
        internalReferenceNumber = internalReferenceNumber,
        externalReferenceNumber = externalReferenceNumber,
        ircs = ircs,
        flagState = flagState,
        districtCode = districtCode,
        faoAreas = faoAreas,
        flightGoals = flightGoals.map { it.toContract() },
        missionId = missionId,
        actionType = actionType.toContract(),
        actionDatetimeUtc = actionDatetimeUtc,
        actionEndDatetimeUtc = actionEndDatetimeUtc,
        emitsVms = emitsVms?.toContract(),
        emitsAis = emitsAis?.toContract(),
        vmsEmissionControlBeforeArrival = vmsEmissionControlBeforeArrival?.toContract(),
        portEntranceAndLandingAuthorized = portEntranceAndLandingAuthorized?.toContract(),
        logbookOpenedPriorToControl = logbookOpenedPriorToControl?.toContract(),
        logbookMatchesActivity = logbookMatchesActivity?.toContract(),
        licencesMatchActivity = licencesMatchActivity?.toContract(),
        speciesWeightControlled = speciesWeightControlled?.toContract(),
        speciesSizeControlled = speciesSizeControlled?.toContract(),
        separateStowageOfPreservedSpecies = separateStowageOfPreservedSpecies?.toContract(),
        propulsionEnginePowerControl = propulsionEnginePowerControl?.toContract(),
        gangwayPresentAndCompliant = gangwayPresentAndCompliant?.toContract(),
        europeanFishingLicenceValid = europeanFishingLicenceValid?.toContract(),
        stowagePlanPresent = stowagePlanPresent?.toContract(),
        onboardWeighingPermit = onboardWeighingPermit?.toContract(),
        weighingCertificateAndSystemsValid = weighingCertificateAndSystemsValid?.toContract(),
        underSizedSeparateStowage = underSizedSeparateStowage?.toContract(),
        underSizedSeparateRecording = underSizedSeparateRecording?.toContract(),
        weightControlMethod = weightControlMethod?.toContract(),
        approvedWeighingOperatorInformation = approvedWeighingOperatorInformation?.toContract(),
        holdControlledAfterUnloading = holdControlledAfterUnloading?.toContract(),
        weighingOperationsMonitoredByInspectors = getWeighingOperationsMonitoredByInspectors(weightControlMethod),
        licencesAndLogbookObservations = licencesAndLogbookObservations,
        infractions =
            infractions.map {
                if (useThreatHierarchyForForm) {
                    it.toMissionActionInfractionDataOutputWithThreatHierarchy()
                } else {
                    it.toMissionActionInfractionDataOutput()
                }
            },
        speciesObservations = speciesObservations,
        seizureAndDiversion = seizureAndDiversion,
        numberOfVesselsFlownOver = numberOfVesselsFlownOver,
        unitWithoutOmegaGauge = unitWithoutOmegaGauge,
        controlQualityComments = controlQualityComments,
        segments = segments.map { it.toMissionActionFleetSegmentDataOutput() },
        facade = facade,
        longitude = longitude,
        latitude = latitude,
        portLocode = portLocode,
        portName = portName,
        seizureAndDiversionComments = seizureAndDiversionComments,
        otherComments = otherComments,
        gearOnboard = gearOnboard.map { it.toGearControlDataOutputV1V2() },
        speciesOnboard = speciesOnboard.map { it.toSpeciesOnboardControlDataOutput() },
        discardedSpecies = discardedSpecies.map { it.toDiscardedSpeciesControlDataOutput() },
        vesselGroups = vesselGroups.map { it.toMissionActionVesselGroupDataOutput() },
        tripReportings = tripReportings.map { it.toMissionActionReportingDataOutput() },
        controlUnits = controlUnits.map { it.toMissionActionControlUnitDataOutput() },
        userTrigram = userTrigram,
        isPrioritized = isPrioritized,
        hasSomeGearsSeized = hasSomeGearsSeized,
        hasSomeSpeciesSeized = hasSomeSpeciesSeized,
        speciesQuantitySeized = speciesQuantitySeized,
        completedBy = completedBy,
        completion = completion.toContract(),
        isFromPoseidon = isFromPoseidon,
        isLastHaul = isLastHaul,
        isAdministrativeControl = isAdministrativeControl,
        isComplianceWithWaterRegulationsControl = isComplianceWithWaterRegulationsControl,
        isSafetyEquipmentAndStandardsComplianceControl =
        isSafetyEquipmentAndStandardsComplianceControl,
        isSeafarersControl = isSeafarersControl,
        isINNControl = isINNControl,
        isUnitBoarded = isUnitBoarded,
        isEISR = isEISR,
        observationsByUnit = observationsByUnit,
        isLocked = isLocked,
        lastLockDatetimeUtc = lastLockDatetimeUtc,
    )

fun MissionAction.toMissionActionDataOutputV2(useThreatHierarchyForForm: Boolean = true) =
    MissionActionDataOutputV2(
        id = id,
        vesselId = vesselId,
        vesselName = vesselName,
        internalReferenceNumber = internalReferenceNumber,
        externalReferenceNumber = externalReferenceNumber,
        ircs = ircs,
        flagState = flagState,
        districtCode = districtCode,
        faoAreas = faoAreas,
        flightGoals = flightGoals.map { it.toContract() },
        missionId = missionId,
        actionType = actionType.toContract(),
        actionDatetimeUtc = actionDatetimeUtc,
        actionEndDatetimeUtc = actionEndDatetimeUtc,
        emitsVms = emitsVms?.toContract(),
        emitsAis = emitsAis?.toContract(),
        vmsEmissionControlBeforeArrival = vmsEmissionControlBeforeArrival?.toContract(),
        portEntranceAndLandingAuthorized = portEntranceAndLandingAuthorized?.toContract(),
        logbookOpenedPriorToControl = logbookOpenedPriorToControl?.toContract(),
        logbookMatchesActivity = logbookMatchesActivity?.toContract(),
        licencesMatchActivity = licencesMatchActivity?.toContract(),
        speciesWeightControlled = speciesWeightControlled?.toContract(),
        speciesSizeControlled = speciesSizeControlled?.toContract(),
        separateStowageOfPreservedSpecies = separateStowageOfPreservedSpecies?.toContract(),
        propulsionEnginePowerControl = propulsionEnginePowerControl?.toContract(),
        gangwayPresentAndCompliant = gangwayPresentAndCompliant?.toContract(),
        europeanFishingLicenceValid = europeanFishingLicenceValid?.toContract(),
        stowagePlanPresent = stowagePlanPresent?.toContract(),
        onboardWeighingPermit = onboardWeighingPermit?.toContract(),
        weighingCertificateAndSystemsValid = weighingCertificateAndSystemsValid?.toContract(),
        underSizedSeparateStowage = underSizedSeparateStowage?.toContract(),
        underSizedSeparateRecording = underSizedSeparateRecording?.toContract(),
        weightControlMethod = weightControlMethod?.toContract(),
        approvedWeighingOperatorInformation = approvedWeighingOperatorInformation?.toContract(),
        holdControlledAfterUnloading = holdControlledAfterUnloading?.toContract(),
        weighingDerogation = weighingDerogation?.toContract(),
        weighingDerogationType = weighingDerogationType?.toContract(),
        weighingDerogationValid = weighingDerogationValid?.toContract(),
        goodsDestination = goodsDestination?.toContract(),
        licencesAndLogbookObservations = licencesAndLogbookObservations,
        infractions =
            infractions.map {
                if (useThreatHierarchyForForm) {
                    it.toMissionActionInfractionDataOutputWithThreatHierarchy()
                } else {
                    it.toMissionActionInfractionDataOutput()
                }
            },
        speciesObservations = speciesObservations,
        seizureAndDiversion = seizureAndDiversion,
        numberOfVesselsFlownOver = numberOfVesselsFlownOver,
        unitWithoutOmegaGauge = unitWithoutOmegaGauge,
        controlQualityComments = controlQualityComments,
        segments = segments.map { it.toMissionActionFleetSegmentDataOutput() },
        facade = facade,
        longitude = longitude,
        latitude = latitude,
        portLocode = portLocode,
        portName = portName,
        seizureAndDiversionComments = seizureAndDiversionComments,
        otherComments = otherComments,
        gearOnboard = gearOnboard.map { it.toGearControlDataOutputV1V2() },
        speciesOnboard = speciesOnboard.map { it.toSpeciesOnboardControlDataOutput() },
        discardedSpecies = discardedSpecies.map { it.toDiscardedSpeciesControlDataOutput() },
        vesselGroups = vesselGroups.map { it.toMissionActionVesselGroupDataOutput() },
        tripReportings = tripReportings.map { it.toMissionActionReportingDataOutput() },
        controlUnits = controlUnits.map { it.toMissionActionControlUnitDataOutput() },
        userTrigram = userTrigram,
        isPrioritized = isPrioritized,
        hasSomeGearsSeized = hasSomeGearsSeized,
        hasSomeSpeciesSeized = hasSomeSpeciesSeized,
        speciesQuantitySeized = speciesQuantitySeized,
        completedBy = completedBy,
        completion = completion.toContract(),
        isFromPoseidon = isFromPoseidon,
        isLastHaul = isLastHaul,
        isAdministrativeControl = isAdministrativeControl,
        isComplianceWithWaterRegulationsControl = isComplianceWithWaterRegulationsControl,
        isSafetyEquipmentAndStandardsComplianceControl =
        isSafetyEquipmentAndStandardsComplianceControl,
        isSeafarersControl = isSeafarersControl,
        isINNControl = isINNControl,
        isUnitBoarded = isUnitBoarded,
        isEISR = isEISR,
        observationsByUnit = observationsByUnit,
        isLocked = isLocked,
        lastLockDatetimeUtc = lastLockDatetimeUtc,
    )

fun MissionAction.toMissionActionDataOutputV3(useThreatHierarchyForForm: Boolean = true) =
    MissionActionDataOutputV3(
        id = id,
        vesselId = vesselId,
        vesselName = vesselName,
        internalReferenceNumber = internalReferenceNumber,
        externalReferenceNumber = externalReferenceNumber,
        ircs = ircs,
        flagState = flagState,
        districtCode = districtCode,
        faoAreas = faoAreas,
        flightGoals = flightGoals.map { it.toContract() },
        missionId = missionId,
        actionType = actionType.toContract(),
        actionDatetimeUtc = actionDatetimeUtc,
        actionEndDatetimeUtc = actionEndDatetimeUtc,
        emitsVms = emitsVms?.toContract(),
        emitsAis = emitsAis?.toContract(),
        vmsEmissionControlBeforeArrival = vmsEmissionControlBeforeArrival?.toContract(),
        portEntranceAndLandingAuthorized = portEntranceAndLandingAuthorized?.toContract(),
        logbookOpenedPriorToControl = logbookOpenedPriorToControl?.toContract(),
        logbookMatchesActivity = logbookMatchesActivity?.toContract(),
        licencesMatchActivity = licencesMatchActivity?.toContract(),
        speciesWeightControlled = speciesWeightControlled?.toContract(),
        speciesSizeControlled = speciesSizeControlled?.toContract(),
        separateStowageOfPreservedSpecies = separateStowageOfPreservedSpecies?.toContract(),
        propulsionEnginePowerControl = propulsionEnginePowerControl?.toContract(),
        gangwayPresentAndCompliant = gangwayPresentAndCompliant?.toContract(),
        europeanFishingLicenceValid = europeanFishingLicenceValid?.toContract(),
        stowagePlanPresent = stowagePlanPresent?.toContract(),
        onboardWeighingPermit = onboardWeighingPermit?.toContract(),
        weighingCertificateAndSystemsValid = weighingCertificateAndSystemsValid?.toContract(),
        underSizedSeparateStowage = underSizedSeparateStowage?.toContract(),
        underSizedSeparateRecording = underSizedSeparateRecording?.toContract(),
        weightControlMethod = weightControlMethod?.toContract(),
        approvedWeighingOperatorInformation = approvedWeighingOperatorInformation?.toContract(),
        holdControlledAfterUnloading = holdControlledAfterUnloading?.toContract(),
        weighingDerogation = weighingDerogation?.toContract(),
        weighingDerogationType = weighingDerogationType?.toContract(),
        weighingDerogationValid = weighingDerogationValid?.toContract(),
        goodsDestination = goodsDestination?.toContract(),
        licencesAndLogbookObservations = licencesAndLogbookObservations,
        infractions =
            infractions.map {
                if (useThreatHierarchyForForm) {
                    it.toMissionActionInfractionDataOutputWithThreatHierarchy()
                } else {
                    it.toMissionActionInfractionDataOutput()
                }
            },
        speciesObservations = speciesObservations,
        seizureAndDiversion = seizureAndDiversion,
        numberOfVesselsFlownOver = numberOfVesselsFlownOver,
        unitWithoutOmegaGauge = unitWithoutOmegaGauge,
        controlQualityComments = controlQualityComments,
        segments = segments.map { it.toMissionActionFleetSegmentDataOutput() },
        facade = facade,
        longitude = longitude,
        latitude = latitude,
        portLocode = portLocode,
        portName = portName,
        seizureAndDiversionComments = seizureAndDiversionComments,
        otherComments = otherComments,
        gearOnboard = gearOnboard.map { it.toGearControlDataOutputV3() },
        speciesOnboard = speciesOnboard.map { it.toSpeciesOnboardControlDataOutput() },
        discardedSpecies = discardedSpecies.map { it.toDiscardedSpeciesControlDataOutput() },
        vesselGroups = vesselGroups.map { it.toMissionActionVesselGroupDataOutput() },
        tripReportings = tripReportings.map { it.toMissionActionReportingDataOutput() },
        controlUnits = controlUnits.map { it.toMissionActionControlUnitDataOutput() },
        userTrigram = userTrigram,
        isPrioritized = isPrioritized,
        hasSomeGearsSeized = hasSomeGearsSeized,
        hasSomeSpeciesSeized = hasSomeSpeciesSeized,
        speciesQuantitySeized = speciesQuantitySeized,
        completedBy = completedBy,
        completion = completion.toContract(),
        isFromPoseidon = isFromPoseidon,
        isLastHaul = isLastHaul,
        isAdministrativeControl = isAdministrativeControl,
        isComplianceWithWaterRegulationsControl = isComplianceWithWaterRegulationsControl,
        isSafetyEquipmentAndStandardsComplianceControl =
        isSafetyEquipmentAndStandardsComplianceControl,
        isSeafarersControl = isSeafarersControl,
        isINNControl = isINNControl,
        isUnitBoarded = isUnitBoarded,
        isEISR = isEISR,
        observationsByUnit = observationsByUnit,
        isLocked = isLocked,
        lastLockDatetimeUtc = lastLockDatetimeUtc,
    )

/**
 * The v1 `weighingOperationsMonitoredByInspectors` check is now the [WeightControlMethod.WEIGHING] weight control method.
 */
private fun getWeighingOperationsMonitoredByInspectors(
    weightControlMethod: WeightControlMethod?,
): ContractControlCheck? =
    when (weightControlMethod) {
        WeightControlMethod.WEIGHING -> ContractControlCheck.YES
        WeightControlMethod.CRATE_COUNT, WeightControlMethod.SAMPLING -> ContractControlCheck.NO
        WeightControlMethod.NOT_APPLICABLE -> ContractControlCheck.NOT_APPLICABLE
        null -> null
    }
