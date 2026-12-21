import { Mission } from '@features/Mission/mission.types'
import { expect } from '@jest/globals'
import { GearControlType } from 'domain/types/GearControlType'

import { MissionAction } from '../../../missionAction.types'
import {
  getGearControlMesh,
  getGearControlMeshMeasurements,
  getMissionActionsToCreateUpdateOrDelete,
  getMissionDataFromMissionFormValues,
  getUpdatedMissionFromMissionMainFormValues,
  hasApplicableLastHaulGear
} from '../utils'

import MissionActionType = MissionAction.MissionActionType
import CompletionStatus = MissionAction.CompletionStatus
import MissionType = Mission.MissionType
import MissionSource = Mission.MissionSource

describe('features/Mission/components/MissionForm/utils', () => {
  it('getMissionActionsToCreateUpdateOrDelete() Should delete a previous action delete from the list and create a new action', () => {
    // Given
    const missionId = 123
    const actionsFormValues = [
      {
        actionDatetimeUtc: '2023-12-08T08:27:00Z',
        actionEndDatetimeUtc: undefined,
        actionType: MissionActionType.SEA_CONTROL,
        completedBy: undefined,
        controlQualityComments: undefined,
        controlUnits: [],
        discardedSpecies: [],
        districtCode: 'AY',
        emitsAis: undefined,
        emitsVms: undefined,
        externalReferenceNumber: 'DONTSINK',
        facade: 'NAMO',
        faoAreas: ['27.8.b', '27.8.c'],
        flagState: 'FR',
        flightGoals: [],
        gangwayPresentAndCompliant: undefined,
        gearOnboard: [
          {
            comments: undefined,
            control: {
              controlledMeshMillimeters: undefined,
              controlledMeshSquareMeshPanelMillimeters: undefined,
              declaredAverageWireThicknessMillimeters: undefined,
              declaredMeshMillimeters: 70.0,
              declaredMeshSquareMeshPanelMillimeters: undefined,
              declaredWireType: undefined,
              type: GearControlType.TRAWL as const
            },
            gearCode: 'OTB',
            gearInWater: undefined,
            gearMarkingIsCompliant: undefined,
            gearName: 'Chaluts de fond à panneaux',
            gearWasControlled: undefined
          }
        ],
        hasSomeGearsSeized: false,
        hasSomeSpeciesSeized: false,
        infractions: [],
        internalReferenceNumber: 'FAK000999999',
        ircs: 'CALLME',
        isAdministrativeControl: undefined,
        isComplianceWithWaterRegulationsControl: undefined,
        isEISR: undefined,
        isFromPoseidon: false,
        isINNControl: false,
        isLastHaul: false,
        isLocked: undefined,
        isPrioritized: false,
        isSafetyEquipmentAndStandardsComplianceControl: undefined,
        isSeafarersControl: undefined,
        isUnitBoarded: undefined,
        isValid: true,
        lastLockDatetimeUtc: undefined,
        latitude: 47.648401281163814,
        licencesAndLogbookObservations: undefined,
        licencesMatchActivity: undefined,
        logbookMatchesActivity: undefined,
        logbookOpenedPriorToControl: undefined,
        longitude: -4.281934312813745,
        numberOfVesselsFlownOver: undefined,
        observationsByUnit: undefined,
        otherComments: undefined,
        portLocode: undefined,
        segments: [{ segment: 'SWW01/02/03', segmentName: 'Bottom trawls' }],
        seizureAndDiversion: false,
        seizureAndDiversionComments: undefined,
        separateStowageOfPreservedSpecies: undefined,
        speciesObservations: undefined,
        speciesOnboard: [
          {
            controlledWeight: undefined,
            declaredWeight: 471.2,
            nbFish: undefined,
            rejectedWeight: undefined,
            speciesCode: 'HKE',
            speciesName: undefined,
            toleranceMargin: undefined,
            underSized: false,
            underSizedWeight: undefined
          },
          {
            controlledWeight: undefined,
            declaredWeight: 13.46,
            nbFish: undefined,
            rejectedWeight: undefined,
            speciesCode: 'BLI',
            speciesName: undefined,
            toleranceMargin: undefined,
            underSized: false,
            underSizedWeight: undefined
          }
        ],
        speciesSizeControlled: undefined,
        speciesWeightControlled: undefined,
        unitWithoutOmegaGauge: false,
        userTrigram: 'LT',
        vesselId: 1,
        vesselName: 'PHENOMENE'
      }
    ]
    const originalMissionActions = [
      {
        actionDatetimeUtc: '2023-12-08T08:27:00Z',
        actionEndDatetimeUtc: undefined,
        actionType: MissionActionType.SEA_CONTROL,
        approvedWeighingOperatorInformation: undefined,
        completedBy: undefined,
        completion: CompletionStatus.TO_COMPLETE,
        controlQualityComments: undefined,
        controlUnits: [],
        discardedSpecies: [],
        districtCode: 'AY',
        emitsAis: undefined,
        emitsVms: undefined,
        europeanFishingLicenceValid: undefined,
        externalReferenceNumber: 'DONTSINK',
        facade: 'NAMO',
        faoAreas: ['27.8.b', '27.8.c'],
        flagState: 'FR',
        flightGoals: [],
        gangwayPresentAndCompliant: undefined,
        gearOnboard: [
          {
            comments: undefined,
            control: {
              controlledMeshMillimeters: undefined,
              controlledMeshSquareMeshPanelMillimeters: undefined,
              declaredAverageWireThicknessMillimeters: undefined,
              declaredMeshMillimeters: 70.0,
              declaredMeshSquareMeshPanelMillimeters: undefined,
              declaredWireType: undefined,
              type: GearControlType.TRAWL as const
            },
            gearCode: 'OTB',
            gearInWater: undefined,
            gearMarkingIsCompliant: undefined,
            gearName: 'Chaluts de fond à panneaux',
            gearWasControlled: undefined
          }
        ],
        goodsDestination: undefined,
        hasSomeGearsSeized: false,
        hasSomeSpeciesSeized: false,
        holdControlledAfterUnloading: undefined,
        id: 20,
        infractions: [],
        internalReferenceNumber: 'FAK000999999',
        ircs: 'CALLME',
        isAdministrativeControl: undefined,
        isComplianceWithWaterRegulationsControl: undefined,
        isEISR: undefined,
        isFromPoseidon: false,
        isINNControl: false,
        isLastHaul: false,
        isLocked: undefined,
        isPrioritized: false,
        isSafetyEquipmentAndStandardsComplianceControl: undefined,
        isSeafarersControl: undefined,
        isUnitBoarded: undefined,
        lastLockDatetimeUtc: undefined,
        latitude: 47.648401281163814,
        licencesAndLogbookObservations: undefined,
        licencesMatchActivity: undefined,
        logbookMatchesActivity: undefined,
        logbookOpenedPriorToControl: undefined,
        longitude: -4.281934312813745,
        missionId: 43,
        numberOfVesselsFlownOver: undefined,
        observationsByUnit: undefined,
        onboardWeighingPermit: undefined,
        otherComments: undefined,
        portEntranceAndLandingAuthorized: undefined,
        portLocode: undefined,
        portName: undefined,
        propulsionEnginePowerControl: undefined,
        segments: [{ segment: 'SWW01/02/03', segmentName: 'Bottom trawls' }],
        seizureAndDiversion: false,
        seizureAndDiversionComments: undefined,
        separateStowageOfPreservedSpecies: undefined,
        speciesObservations: undefined,
        speciesOnboard: [
          {
            controlledWeight: undefined,
            declaredWeight: 471.2,
            nbFish: undefined,
            rejectedWeight: undefined,
            speciesCode: 'HKE',
            speciesName: undefined,
            toleranceMargin: undefined,
            underSized: false,
            underSizedWeight: undefined
          },
          {
            controlledWeight: undefined,
            declaredWeight: 13.46,
            nbFish: undefined,
            rejectedWeight: undefined,
            speciesCode: 'BLI',
            speciesName: undefined,
            toleranceMargin: undefined,
            underSized: false,
            underSizedWeight: undefined
          }
        ],
        speciesQuantitySeized: undefined,
        speciesSizeControlled: undefined,
        speciesWeightControlled: undefined,
        stowagePlanPresent: undefined,
        tripReportings: [],
        underSizedSeparateRecording: undefined,
        underSizedSeparateStowage: undefined,
        unitWithoutOmegaGauge: false,
        userTrigram: 'LT',
        vesselGroups: [],
        vesselId: 1,
        vesselName: 'PHENOMENE',
        vmsEmissionControlBeforeArrival: undefined,
        weighingCertificateAndSystemsValid: undefined,
        weighingDerogation: undefined,
        weighingDerogationType: undefined,
        weighingDerogationValid: undefined,
        weightControlMethod: undefined
      }
    ]

    // When
    const { createdOrUpdatedMissionActions, deletedMissionActionIds } = getMissionActionsToCreateUpdateOrDelete(
      missionId,
      actionsFormValues,
      originalMissionActions
    )

    // Then
    expect(deletedMissionActionIds).toHaveLength(1)
    expect(deletedMissionActionIds[0]).toEqual(20)
    expect(createdOrUpdatedMissionActions).toHaveLength(1)
    expect(createdOrUpdatedMissionActions[0]?.id).toEqual(undefined)
  })

  it('getMissionActionsToCreateUpdateOrDelete() Should get deleted actions When the action is no more in the action form list', () => {
    // Given
    const missionId = 123
    const actionsFormValues = [
      {
        actionDatetimeUtc: '2023-12-08T08:27:00Z',
        actionEndDatetimeUtc: undefined,
        actionType: MissionActionType.SEA_CONTROL,
        completedBy: undefined,
        controlQualityComments: undefined,
        controlUnits: [],
        discardedSpecies: [],
        districtCode: 'AY',
        emitsAis: undefined,
        emitsVms: undefined,
        externalReferenceNumber: 'DONTSINK',
        facade: 'NAMO',
        faoAreas: ['27.8.b', '27.8.c'],
        flagState: 'FR',
        flightGoals: [],
        gangwayPresentAndCompliant: undefined,
        gearOnboard: [
          {
            comments: undefined,
            control: {
              controlledMeshMillimeters: undefined,
              controlledMeshSquareMeshPanelMillimeters: undefined,
              declaredAverageWireThicknessMillimeters: undefined,
              declaredMeshMillimeters: 70.0,
              declaredMeshSquareMeshPanelMillimeters: undefined,
              declaredWireType: undefined,
              type: GearControlType.TRAWL as const
            },
            gearCode: 'OTB',
            gearInWater: undefined,
            gearMarkingIsCompliant: undefined,
            gearName: 'Chaluts de fond à panneaux',
            gearWasControlled: undefined
          }
        ],
        hasSomeGearsSeized: false,
        hasSomeSpeciesSeized: false,
        id: 20,
        infractions: [],
        internalReferenceNumber: 'FAK000999999',
        ircs: 'CALLME',
        isAdministrativeControl: undefined,
        isComplianceWithWaterRegulationsControl: undefined,
        isEISR: undefined,
        isFromPoseidon: false,
        isINNControl: false,
        isLastHaul: false,
        isLocked: undefined,
        isPrioritized: false,
        isSafetyEquipmentAndStandardsComplianceControl: undefined,
        isSeafarersControl: undefined,
        isUnitBoarded: undefined,
        isValid: true,
        lastLockDatetimeUtc: undefined,
        latitude: 47.648401281163814,
        licencesAndLogbookObservations: undefined,
        licencesMatchActivity: undefined,
        logbookMatchesActivity: undefined,
        logbookOpenedPriorToControl: undefined,
        longitude: -4.281934312813745,
        missionId: 43,
        numberOfVesselsFlownOver: undefined,
        observationsByUnit: undefined,
        otherComments: undefined,
        portLocode: undefined,
        portName: undefined,
        segments: [{ segment: 'SWW01/02/03', segmentName: 'Bottom trawls' }],
        seizureAndDiversion: false,
        seizureAndDiversionComments: undefined,
        separateStowageOfPreservedSpecies: undefined,
        speciesObservations: undefined,
        speciesOnboard: [
          {
            controlledWeight: undefined,
            declaredWeight: 471.2,
            nbFish: undefined,
            rejectedWeight: undefined,
            speciesCode: 'HKE',
            speciesName: undefined,
            toleranceMargin: undefined,
            underSized: false,
            underSizedWeight: undefined
          },
          {
            controlledWeight: undefined,
            declaredWeight: 13.46,
            nbFish: undefined,
            rejectedWeight: undefined,
            speciesCode: 'BLI',
            speciesName: undefined,
            toleranceMargin: undefined,
            underSized: false,
            underSizedWeight: undefined
          }
        ],
        speciesQuantitySeized: undefined,
        speciesSizeControlled: undefined,
        speciesWeightControlled: undefined,
        unitWithoutOmegaGauge: false,
        userTrigram: 'LT',
        vesselId: 1,
        vesselName: 'PHENOMENE'
      }
    ]
    const originalMissionActions = [
      {
        actionDatetimeUtc: '2023-12-08T08:27:00Z',
        actionEndDatetimeUtc: undefined,
        actionType: MissionActionType.SEA_CONTROL,
        approvedWeighingOperatorInformation: undefined,
        completedBy: undefined,
        completion: CompletionStatus.TO_COMPLETE,
        controlQualityComments: undefined,
        controlUnits: [],
        discardedSpecies: [],
        districtCode: 'AY',
        emitsAis: undefined,
        emitsVms: undefined,
        europeanFishingLicenceValid: undefined,
        externalReferenceNumber: 'DONTSINK',
        facade: 'NAMO',
        faoAreas: ['27.8.b', '27.8.c'],
        flagState: 'FR',
        flightGoals: [],
        gangwayPresentAndCompliant: undefined,
        gearOnboard: [
          {
            comments: undefined,
            control: {
              controlledMeshMillimeters: undefined,
              controlledMeshSquareMeshPanelMillimeters: undefined,
              declaredAverageWireThicknessMillimeters: undefined,
              declaredMeshMillimeters: 70.0,
              declaredMeshSquareMeshPanelMillimeters: undefined,
              declaredWireType: undefined,
              type: GearControlType.TRAWL as const
            },
            gearCode: 'OTB',
            gearInWater: undefined,
            gearMarkingIsCompliant: undefined,
            gearName: 'Chaluts de fond à panneaux',
            gearWasControlled: undefined
          }
        ],
        goodsDestination: undefined,
        hasSomeGearsSeized: false,
        hasSomeSpeciesSeized: false,
        holdControlledAfterUnloading: undefined,
        id: 20,
        infractions: [],
        internalReferenceNumber: 'FAK000999999',
        ircs: 'CALLME',
        isAdministrativeControl: undefined,
        isComplianceWithWaterRegulationsControl: undefined,
        isEISR: undefined,
        isFromPoseidon: false,
        isINNControl: false,
        isLastHaul: false,
        isLocked: undefined,
        isPrioritized: false,
        isSafetyEquipmentAndStandardsComplianceControl: undefined,
        isSeafarersControl: undefined,
        isUnitBoarded: undefined,
        lastLockDatetimeUtc: undefined,
        latitude: 47.648401281163814,
        licencesAndLogbookObservations: undefined,
        licencesMatchActivity: undefined,
        logbookMatchesActivity: undefined,
        logbookOpenedPriorToControl: undefined,
        longitude: -4.281934312813745,
        missionId: 43,
        numberOfVesselsFlownOver: undefined,
        observationsByUnit: undefined,
        onboardWeighingPermit: undefined,
        otherComments: undefined,
        portEntranceAndLandingAuthorized: undefined,
        portLocode: undefined,
        portName: undefined,
        propulsionEnginePowerControl: undefined,
        segments: [{ segment: 'SWW01/02/03', segmentName: 'Bottom trawls' }],
        seizureAndDiversion: false,
        seizureAndDiversionComments: undefined,
        separateStowageOfPreservedSpecies: undefined,
        speciesObservations: undefined,
        speciesOnboard: [
          {
            controlledWeight: undefined,
            declaredWeight: 471.2,
            nbFish: undefined,
            rejectedWeight: undefined,
            speciesCode: 'HKE',
            speciesName: undefined,
            toleranceMargin: undefined,
            underSized: false,
            underSizedWeight: undefined
          },
          {
            controlledWeight: undefined,
            declaredWeight: 13.46,
            nbFish: undefined,
            rejectedWeight: undefined,
            speciesCode: 'BLI',
            speciesName: undefined,
            toleranceMargin: undefined,
            underSized: false,
            underSizedWeight: undefined
          }
        ],
        speciesQuantitySeized: undefined,
        speciesSizeControlled: undefined,
        speciesWeightControlled: undefined,
        stowagePlanPresent: undefined,
        tripReportings: [],
        underSizedSeparateRecording: undefined,
        underSizedSeparateStowage: undefined,
        unitWithoutOmegaGauge: false,
        userTrigram: 'LT',
        vesselGroups: [],
        vesselId: 1,
        vesselName: 'PHENOMENE',
        vmsEmissionControlBeforeArrival: undefined,
        weighingCertificateAndSystemsValid: undefined,
        weighingDerogation: undefined,
        weighingDerogationType: undefined,
        weighingDerogationValid: undefined,
        weightControlMethod: undefined
      }
    ]

    // When
    const { createdOrUpdatedMissionActions, deletedMissionActionIds } = getMissionActionsToCreateUpdateOrDelete(
      missionId,
      actionsFormValues,
      originalMissionActions
    )

    // Then
    expect(deletedMissionActionIds).toHaveLength(0)
    expect(createdOrUpdatedMissionActions).toHaveLength(1)
    expect(createdOrUpdatedMissionActions[0]?.id).toEqual(20)
  })

  it('getMissionDataFromMissionFormValues() should keep the existing missionSource if previously set', () => {
    // Given
    const missionForm = {
      controlUnits: [
        {
          administration: 'DDTM',
          contact: undefined,
          id: 10499,
          isArchived: false,
          name: 'Cultures marines 56',
          resources: [
            {
              id: 314,
              name: 'Brezel - FAH 7185',
              type: 'CAR'
            }
          ]
        }
      ],
      endDateTimeUtc: '2023-12-31T23:30:00.000000Z',
      id: undefined,
      isGeometryComputedFromControls: true,
      isUnderJdp: true,
      isValid: true,
      missionSource: MissionSource.POSEIDON_CNSP,
      missionTypes: [MissionType.SEA],
      startDateTimeUtc: '2022-12-31T23:30:00.000000Z'
    }

    // When
    const result = getMissionDataFromMissionFormValues(missionForm)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { isValid, ...missionFormWithoutIsValid } = missionForm

    // Then
    expect(result).toStrictEqual(missionFormWithoutIsValid)
  })

  it('hasApplicableLastHaulGear() should return whether the last haul field applies to the onboard gears', () => {
    const gears = [
      { category: 'Chaluts', code: 'OTB' },
      { category: 'Dragues', code: 'DRB' },
      { category: 'Filets soulevés', code: 'LNB' },
      { category: 'Gangui', code: 'TMB' },
      { category: 'Pièges et casiers', code: 'FPO' },
      { category: 'Engins de pêche récréative', code: 'RG' },
      { category: 'Engins de récolte', code: 'HMX' },
      { category: 'Engins divers', code: 'HAR' },
      { category: 'Engin inconnu', code: 'MIS' },
      { category: "Pas d'engin", code: 'NO' }
    ]

    expect(hasApplicableLastHaulGear(undefined, gears)).toBe(false)
    expect(hasApplicableLastHaulGear([], gears)).toBe(false)
    expect(hasApplicableLastHaulGear([{ gearCode: 'DRB' }], gears)).toBe(false)
    expect(hasApplicableLastHaulGear([{ gearCode: 'DRB' }, { gearCode: 'FPO' }], gears)).toBe(false)
    expect(hasApplicableLastHaulGear([{ gearCode: 'NO' }], gears)).toBe(false)
    expect(hasApplicableLastHaulGear([{ gearCode: 'OTB' }], gears)).toBe(true)
    expect(hasApplicableLastHaulGear([{ gearCode: 'OTB' }, { gearCode: 'DRB' }], gears)).toBe(true)
  })
})

describe('features/Mission/components/MissionForm/utils.getGearControlMesh()', () => {
  it('Should take the smallest mesh of both sides for an OTT gear control', () => {
    // Given
    const gearControl = {
      control: {
        port: { controlledMeshMillimeters: 90 },
        starboard: { declaredMeshMillimeters: 80 },
        type: GearControlType.OTT
      },
      gearCode: 'OTT'
    } as MissionAction.GearControl

    // When
    const mesh = getGearControlMesh(gearControl)

    // Then
    expect(mesh).toBe(80)
  })

  it('Should use the only filled side for an OTT gear control', () => {
    // Given
    const gearControl = {
      control: {
        port: { declaredMeshMillimeters: 70 },
        starboard: {},
        type: GearControlType.OTT
      },
      gearCode: 'OTT'
    } as MissionAction.GearControl

    // When
    const mesh = getGearControlMesh(gearControl)

    // Then
    expect(mesh).toBe(70)
  })
})

describe('features/Mission/components/MissionForm/utils.getGearControlMeshMeasurements()', () => {
  it('Should read the rings diameter for a DREDGE gear control', () => {
    // Given
    const gearControl = {
      control: {
        controlledRingsDiameterMillimeters: 105,
        declaredRingsDiameterMillimeters: 100,
        type: GearControlType.DREDGE
      },
      gearCode: 'DRB'
    } as MissionAction.GearControl

    // When
    const measurements = getGearControlMeshMeasurements(gearControl)

    // Then
    expect(measurements).toStrictEqual({
      controlledMesh: 105,
      declaredMesh: 100
    })
  })
})

describe('features/Mission/components/MissionForm/utils.getUpdatedMissionFromMissionMainFormValues()', () => {
  it('Should use the given mission id rather than the one held by the form values', () => {
    // Given: the form values do not carry the id yet, the creation having answered after they were built
    const mainFormValues = {
      controlUnits: [],
      endDateTimeUtc: '2026-09-02T06:00:00Z',
      id: undefined,
      isGeometryComputedFromControls: false,
      isValid: true,
      missionTypes: [MissionType.SEA],
      openBy: 'CAR',
      startDateTimeUtc: '2026-08-26T06:00:00Z'
    }

    // When
    const updatedMission = getUpdatedMissionFromMissionMainFormValues(43969, mainFormValues)

    // Then
    expect(updatedMission.id).toBe(43969)
  })
})
