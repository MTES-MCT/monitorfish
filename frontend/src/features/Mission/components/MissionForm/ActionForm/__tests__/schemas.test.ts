import { MissionAction } from '@features/Mission/missionAction.types'
import { expect } from '@jest/globals'
import { GearControlType } from 'domain/types/GearControlType'

import {
  // eslint-disable-next-line import/first
  getLandControlFormCompletionSchema,
  getSeaControlFormCompletionSchema,
  InfractionFormCompletionSchema,
  InfractionFormLiveSchema,
  makeGearOnboardSchema
} from '../schemas'

jest.mock('store/index', () => ({
  mainStore: {
    getState: () => ({
      gear: {
        gears: [
          { category: 'Chaluts', code: 'OTB', controlType: GearControlType.TRAWL, isMeshRequiredForSegment: false },
          { category: 'Chaluts', code: 'OTT', controlType: GearControlType.OTT, isMeshRequiredForSegment: true },
          {
            category: 'Lignes et hameçons',
            code: 'LLS',
            controlType: GearControlType.LINE,
            isMeshRequiredForSegment: true
          },
          {
            category: 'Dragues',
            code: 'DRB',
            controlType: GearControlType.DREDGE,
            isMeshRequiredForSegment: true
          }
        ]
      },
      missionForm: { draft: null }
    })
  }
}))

describe('ActionForm/schemas', () => {
  describe('InfractionFormLiveSchema', () => {
    it('should pass validation When infraction type is PENDING without threats', () => {
      const data = InfractionFormLiveSchema.validateSync({
        infractionType: MissionAction.InfractionType.PENDING
      })

      expect(data).toBeTruthy()
      expect(data.infractionType).toBe(MissionAction.InfractionType.PENDING)
    })

    it('should pass validation When infraction type is WITH_RECORD with threats', () => {
      const data = InfractionFormLiveSchema.validateSync({
        infractionType: MissionAction.InfractionType.WITH_RECORD,
        threats: [{ natinfCode: 1234 }]
      })

      expect(data).toBeTruthy()
      expect(data.infractionType).toBe(MissionAction.InfractionType.WITH_RECORD)
    })

    it('should pass validation When infraction type is WITHOUT_RECORD with threats', () => {
      const data = InfractionFormLiveSchema.validateSync({
        infractionType: MissionAction.InfractionType.WITHOUT_RECORD,
        threats: [{ natinfCode: 5678 }]
      })

      expect(data).toBeTruthy()
      expect(data.infractionType).toBe(MissionAction.InfractionType.WITHOUT_RECORD)
    })

    it('should fail validation When infraction type is WITH_RECORD without threats', () => {
      expect.assertions(2)

      try {
        InfractionFormLiveSchema.validateSync(
          {
            infractionType: MissionAction.InfractionType.WITH_RECORD
          },
          { abortEarly: false }
        )
      } catch (err: any) {
        expect(err.errors).toHaveLength(1)
        expect(err.errors[0]).toBe('HIDDEN_ERROR')
      }
    })

    it('should fail validation When infraction type is WITHOUT_RECORD without threats', () => {
      expect.assertions(2)

      try {
        InfractionFormLiveSchema.validateSync(
          {
            infractionType: MissionAction.InfractionType.WITHOUT_RECORD
          },
          { abortEarly: false }
        )
      } catch (err: any) {
        expect(err.errors).toHaveLength(1)
        expect(err.errors[0]).toBe('HIDDEN_ERROR')
      }
    })
  })

  describe('InfractionFormCompletionSchema', () => {
    it('should pass validation When infraction type is WITH_RECORD with threats', () => {
      const data = InfractionFormCompletionSchema.validateSync({
        infractionType: MissionAction.InfractionType.WITH_RECORD,
        threats: [{ natinfCode: 1234 }]
      })

      expect(data).toBeTruthy()
      expect(data.infractionType).toBe(MissionAction.InfractionType.WITH_RECORD)
    })

    it('should pass validation When infraction type is WITHOUT_RECORD with threats', () => {
      const data = InfractionFormCompletionSchema.validateSync({
        infractionType: MissionAction.InfractionType.WITHOUT_RECORD,
        threats: [{ natinfCode: 5678 }]
      })

      expect(data).toBeTruthy()
      expect(data.infractionType).toBe(MissionAction.InfractionType.WITHOUT_RECORD)
    })

    it('should fail validation When infraction type is PENDING', () => {
      expect.assertions(2)

      try {
        InfractionFormCompletionSchema.validateSync(
          {
            infractionType: MissionAction.InfractionType.PENDING
          },
          { abortEarly: false }
        )
      } catch (err: any) {
        expect(err.errors).toHaveLength(1)
        expect(err.errors[0]).toBe('HIDDEN_ERROR')
      }
    })
  })

  describe('makeGearOnboardSchema', () => {
    it('should fail validation with a message When no mesh is filled for a gear requiring a mesh for its segment', () => {
      expect(() =>
        makeGearOnboardSchema(false).validateSync({
          control: { port: {}, starboard: {}, type: GearControlType.OTT },
          gearCode: 'OTT',
          gearWasControlled: true
        })
      ).toThrow('Au moins un maillage déclaré ou contrôlé est requis pour cet engin.')
    })

    it('should fail validation When only one side mesh is filled for an OTT gear requiring a mesh for its segment', () => {
      expect(
        makeGearOnboardSchema(false).isValidSync({
          control: { port: { controlledMeshMillimeters: 80 }, starboard: {}, type: GearControlType.OTT },
          gearCode: 'OTT',
          gearWasControlled: true
        })
      ).toBe(false)
    })

    it('should pass validation When a mesh is filled for both sides of an OTT gear requiring a mesh for its segment', () => {
      expect(
        makeGearOnboardSchema(false).isValidSync({
          control: {
            port: { controlledMeshMillimeters: 80 },
            starboard: { declaredMeshMillimeters: 70 },
            type: GearControlType.OTT
          },
          gearCode: 'OTT',
          gearWasControlled: true
        })
      ).toBe(true)
    })

    it('should pass validation When no mesh is filled for a gear not requiring a mesh for its segment', () => {
      expect(
        makeGearOnboardSchema(false).isValidSync({
          control: { type: GearControlType.TRAWL },
          gearCode: 'OTB',
          gearWasControlled: true
        })
      ).toBe(true)
    })

    it('should pass validation When no mesh is filled for a gear without mesh', () => {
      expect(
        makeGearOnboardSchema(false).isValidSync({
          control: { type: GearControlType.LINE },
          gearCode: 'LLS',
          gearWasControlled: true
        })
      ).toBe(true)
    })

    it('should fail validation When the type does not match the gear control type', () => {
      expect(
        makeGearOnboardSchema(false).isValidSync({
          control: { type: GearControlType.LINE },
          gearCode: 'OTB',
          gearWasControlled: true
        })
      ).toBe(false)
    })

    it('should fail validation with a message When no rings diameter is filled for a dredge requiring a mesh', () => {
      expect(() =>
        makeGearOnboardSchema(false).validateSync({
          control: { type: GearControlType.DREDGE },
          gearCode: 'DRB',
          gearWasControlled: true
        })
      ).toThrow("Au moins un diamètre d'anneaux déclaré ou mesuré est requis pour cet engin.")
    })

    it('should pass validation When only the controlled rings diameter is filled for a dredge requiring a mesh', () => {
      expect(
        makeGearOnboardSchema(false).isValidSync({
          control: { controlledRingsDiameterMillimeters: 80, type: GearControlType.DREDGE },
          gearCode: 'DRB',
          gearWasControlled: true
        })
      ).toBe(true)
    })
  })

  describe('getSeaControlFormCompletionSchema', () => {
    const completionValuesWithoutEISR = {
      actionDatetimeUtc: '2026-06-15T10:00:00Z',
      completedBy: 'DEF',
      emitsAis: MissionAction.ControlCheck.YES,
      emitsVms: MissionAction.ControlCheck.YES,
      gearOnboard: [
        {
          control: { declaredMeshMillimeters: 70, type: GearControlType.TRAWL },
          gearCode: 'OTB',
          gearWasControlled: true
        }
      ],
      isINNControl: false,
      isLastHaul: false,
      latitude: 48.4,
      licencesMatchActivity: MissionAction.ControlCheck.YES,
      logbookMatchesActivity: MissionAction.ControlCheck.YES,
      longitude: -4.5,
      separateStowageOfPreservedSpecies: MissionAction.ControlCheck.YES,
      speciesSizeControlled: MissionAction.ControlCheck.YES,
      speciesWeightControlled: MissionAction.ControlCheck.YES,
      userTrigram: 'ABC',
      vesselId: 1
    }

    const eisrFields = {
      europeanFishingLicenceValid: MissionAction.ControlCheck.YES,
      gangwayPresentAndCompliant: MissionAction.ControlCheck.YES,
      logbookOpenedPriorToControl: MissionAction.ControlCheck.YES,
      onboardWeighingPermit: MissionAction.ControlCheck.NO,
      stowagePlanPresent: MissionAction.ControlCheck.YES,
      underSizedSeparateRecording: MissionAction.ControlCheck.YES,
      underSizedSeparateStowage: MissionAction.ControlCheck.YES
    }

    it('should pass validation without e-ISR fields When e-ISR is disabled', () => {
      expect(getSeaControlFormCompletionSchema(false).isValidSync(completionValuesWithoutEISR)).toBe(true)
    })

    it('should fail validation without e-ISR fields When e-ISR is enabled', () => {
      expect(getSeaControlFormCompletionSchema(true).isValidSync(completionValuesWithoutEISR)).toBe(false)
    })

    it('should pass validation with e-ISR fields When e-ISR is enabled', () => {
      expect(
        getSeaControlFormCompletionSchema(true).isValidSync({
          ...completionValuesWithoutEISR,
          ...eisrFields,
          gearOnboard: [
            {
              control: { declaredMeshMillimeters: 70, type: GearControlType.TRAWL },
              gearCode: 'OTB',
              gearMarkingIsCompliant: MissionAction.ControlCheck.YES,
              gearWasControlled: true
            }
          ]
        })
      ).toBe(true)
    })

    it('should fail validation When e-ISR is enabled and a gear is missing gearMarkingIsCompliant', () => {
      expect(
        getSeaControlFormCompletionSchema(true).isValidSync({
          ...completionValuesWithoutEISR,
          ...eisrFields
        })
      ).toBe(false)
    })

    it('should pass validation When e-ISR is disabled and a gear is missing gearMarkingIsCompliant', () => {
      expect(getSeaControlFormCompletionSchema(false).isValidSync(completionValuesWithoutEISR)).toBe(true)
    })
  })

  describe('getLandControlFormCompletionSchema', () => {
    // On land controls VMS and AIS emissions are still controlled.
    const completionValuesWithoutEISR = {
      actionDatetimeUtc: '2026-06-15T10:00:00Z',
      completedBy: 'DEF',
      emitsAis: MissionAction.ControlCheck.NOT_APPLICABLE,
      emitsVms: MissionAction.ControlCheck.NOT_APPLICABLE,
      gearOnboard: [
        {
          control: { declaredMeshMillimeters: 70, type: GearControlType.TRAWL },
          gearCode: 'OTB',
          gearWasControlled: true
        }
      ],
      isINNControl: false,
      isLastHaul: false,
      licencesMatchActivity: MissionAction.ControlCheck.YES,
      logbookMatchesActivity: MissionAction.ControlCheck.YES,
      portLocode: 'FRAUR',
      separateStowageOfPreservedSpecies: MissionAction.ControlCheck.YES,
      speciesSizeControlled: MissionAction.ControlCheck.YES,
      speciesWeightControlled: MissionAction.ControlCheck.YES,
      userTrigram: 'ABC',
      vesselId: 1
    }

    // e-ISR fields shared with the sea control.
    const eisrFields = {
      europeanFishingLicenceValid: MissionAction.ControlCheck.YES,
      logbookOpenedPriorToControl: MissionAction.ControlCheck.YES,
      stowagePlanPresent: MissionAction.ControlCheck.YES,
      underSizedSeparateRecording: MissionAction.ControlCheck.YES,
      underSizedSeparateStowage: MissionAction.ControlCheck.YES
    }

    // The land-specific obligation check, required only when e-ISR is enabled.
    const landEisrChecks = {
      portEntranceAndLandingAuthorized: MissionAction.ControlCheck.YES,
      weighingDerogation: MissionAction.ControlCheck.NO
    }

    // The land-specific species checks (two subsections), required only when e-ISR is enabled.
    // speciesSizeControlled and speciesWeightControlled are already set in completionValuesWithoutEISR.
    const landEisrSpeciesChecks = {
      holdControlledAfterUnloading: MissionAction.ControlCheck.YES,
      underSizedSeparateRecording: MissionAction.ControlCheck.YES,
      weightControlMethod: MissionAction.WeightControlMethod.CRATE_COUNT
    }

    const gearOnboardWithEISR = [
      {
        control: { declaredMeshMillimeters: 70, type: GearControlType.TRAWL },
        gearCode: 'OTB',
        gearMarkingIsCompliant: MissionAction.ControlCheck.YES,
        gearWasControlled: true
      }
    ]

    it('should pass validation without e-ISR fields When e-ISR is disabled', () => {
      expect(getLandControlFormCompletionSchema(false).isValidSync(completionValuesWithoutEISR)).toBe(true)
    })

    it('should fail validation without e-ISR fields When e-ISR is enabled', () => {
      expect(getLandControlFormCompletionSchema(true).isValidSync(completionValuesWithoutEISR)).toBe(false)
    })

    it('should pass validation with e-ISR fields including the land-specific obligation and species checks When e-ISR is enabled', () => {
      expect(
        getLandControlFormCompletionSchema(true).isValidSync({
          ...completionValuesWithoutEISR,
          ...eisrFields,
          ...landEisrChecks,
          ...landEisrSpeciesChecks,
          gearOnboard: gearOnboardWithEISR
        })
      ).toBe(true)
    })

    it('should fail validation When e-ISR is enabled and the land-specific obligation checks are missing', () => {
      expect(
        getLandControlFormCompletionSchema(true).isValidSync({
          ...completionValuesWithoutEISR,
          ...eisrFields,
          ...landEisrSpeciesChecks,
          gearOnboard: gearOnboardWithEISR
        })
      ).toBe(false)
    })

    it('should fail validation When e-ISR is enabled and the land-specific species checks are missing', () => {
      expect(
        getLandControlFormCompletionSchema(true).isValidSync({
          ...completionValuesWithoutEISR,
          ...eisrFields,
          ...landEisrChecks,
          gearOnboard: gearOnboardWithEISR
        })
      ).toBe(false)
    })

    const validLandEisrValues = {
      ...completionValuesWithoutEISR,
      ...eisrFields,
      ...landEisrChecks,
      ...landEisrSpeciesChecks,
      gearOnboard: gearOnboardWithEISR
    }

    it('should not require the sea control onboard weighing permit When e-ISR is enabled', () => {
      expect(validLandEisrValues).not.toHaveProperty('onboardWeighingPermit')
      expect(getLandControlFormCompletionSchema(true).isValidSync(validLandEisrValues)).toBe(true)
    })

    it('should require the weight control method only When the species weight is controlled', () => {
      const schema = getLandControlFormCompletionSchema(true)

      expect(schema.isValidSync({ ...validLandEisrValues, weightControlMethod: undefined })).toBe(false)
      expect(
        schema.isValidSync({
          ...validLandEisrValues,
          weightControlMethod: MissionAction.WeightControlMethod.NOT_APPLICABLE
        })
      ).toBe(false)
      expect(
        schema.isValidSync({
          ...validLandEisrValues,
          speciesWeightControlled: MissionAction.ControlCheck.NO,
          weightControlMethod: MissionAction.WeightControlMethod.NOT_APPLICABLE
        })
      ).toBe(true)
    })

    it('should require the weighing derogation fields of the selected derogation type', () => {
      const schema = getLandControlFormCompletionSchema(true)
      const withDerogation = { ...validLandEisrValues, weighingDerogation: MissionAction.ControlCheck.YES }

      expect(schema.isValidSync({ ...validLandEisrValues, weighingDerogation: undefined })).toBe(false)
      expect(schema.isValidSync(withDerogation)).toBe(false)
      expect(
        schema.isValidSync({
          ...withDerogation,
          weighingDerogationType: MissionAction.WeighingDerogationType.ONBOARD_WEIGHING
        })
      ).toBe(false)
      expect(
        schema.isValidSync({
          ...withDerogation,
          weighingCertificateAndSystemsValid: MissionAction.ControlCheck.YES,
          weighingDerogationType: MissionAction.WeighingDerogationType.ONBOARD_WEIGHING
        })
      ).toBe(true)
      expect(
        schema.isValidSync({
          ...withDerogation,
          weighingDerogationType: MissionAction.WeighingDerogationType.WEIGHING_AFTER_TRANSPORT,
          weighingDerogationValid: MissionAction.ControlCheck.NO
        })
      ).toBe(false)
      expect(
        schema.isValidSync({
          ...withDerogation,
          goodsDestination: MissionAction.GoodsDestination.OTHER_MEMBER_STATE,
          weighingDerogationType: MissionAction.WeighingDerogationType.WEIGHING_AFTER_TRANSPORT,
          weighingDerogationValid: MissionAction.ControlCheck.NO
        })
      ).toBe(true)
    })

    it('should pass validation When e-ISR is disabled even without the land-specific obligation checks', () => {
      expect(getLandControlFormCompletionSchema(false).isValidSync(completionValuesWithoutEISR)).toBe(true)
    })
  })
})
