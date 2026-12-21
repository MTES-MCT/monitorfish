/* eslint-disable sort-keys-fix/sort-keys-fix */

import { HIDDEN_ERROR } from '@features/Mission/components/MissionForm/constants'
import { hasApplicableLastHaulGear } from '@features/Mission/components/MissionForm/utils'
import { MissionAction } from '@features/Mission/missionAction.types'
import { customDayjs } from '@mtes-mct/monitor-ui'
import { mainStore } from '@store'
import { GearControlType } from 'domain/types/GearControlType'
import { array, boolean, lazy, number, object, string } from 'yup'

function makeEIsrDeclarativeObligationsSchema(isEISR: boolean) {
  return isEISR
    ? object({
        logbookOpenedPriorToControl: string().required(HIDDEN_ERROR),
        europeanFishingLicenceValid: string().required(HIDDEN_ERROR),
        stowagePlanPresent: string().required(HIDDEN_ERROR)
      })
    : object({})
}

function makeSeaControlEIsrObligationsSchema(isEISR: boolean) {
  return isEISR
    ? object({
        gangwayPresentAndCompliant: string().required(HIDDEN_ERROR),
        onboardWeighingPermit: string().required(HIDDEN_ERROR),
        weighingCertificateAndSystemsValid: string().when('onboardWeighingPermit', {
          is: (val?: string) => val === MissionAction.ControlCheck.YES,
          then: schema => schema.required(HIDDEN_ERROR),
          otherwise: schema => schema.notRequired()
        })
      })
    : object({})
}

function makeLandControlEIsrObligationsSchema(isEISR: boolean) {
  return isEISR
    ? object({
        portEntranceAndLandingAuthorized: string().required(HIDDEN_ERROR),
        weighingDerogation: string().required(HIDDEN_ERROR),
        weighingDerogationType: string().when('weighingDerogation', {
          is: (val?: string) => val === MissionAction.ControlCheck.YES,
          then: schema => schema.required(HIDDEN_ERROR),
          otherwise: schema => schema.notRequired()
        }),
        weighingCertificateAndSystemsValid: string().when('weighingDerogationType', {
          is: (val?: string) => val === MissionAction.WeighingDerogationType.ONBOARD_WEIGHING,
          then: schema => schema.required(HIDDEN_ERROR),
          otherwise: schema => schema.notRequired()
        }),
        weighingDerogationValid: string().when('weighingDerogationType', {
          is: (val?: string) => val === MissionAction.WeighingDerogationType.WEIGHING_AFTER_TRANSPORT,
          then: schema => schema.required(HIDDEN_ERROR),
          otherwise: schema => schema.notRequired()
        }),
        goodsDestination: string().when('weighingDerogationType', {
          is: (val?: string) => val === MissionAction.WeighingDerogationType.WEIGHING_AFTER_TRANSPORT,
          then: schema => schema.required(HIDDEN_ERROR),
          otherwise: schema => schema.notRequired()
        })
      })
    : object({})
}

function makeEIsrSpeciesSchema(isEISR: boolean) {
  return isEISR
    ? object({
        underSizedSeparateStowage: string().required(HIDDEN_ERROR),
        underSizedSeparateRecording: string().required(HIDDEN_ERROR)
      })
    : object({})
}

// On land controls under e-ISR, the sea species checks are replaced by these subsection fields.
function makeLandControlEIsrSpeciesSchema(isEISR: boolean) {
  return isEISR
    ? object({
        underSizedSeparateRecording: string().required(HIDDEN_ERROR),
        speciesSizeControlled: string().required(HIDDEN_ERROR),
        speciesWeightControlled: string().required(HIDDEN_ERROR),
        weightControlMethod: string().when('speciesWeightControlled', {
          is: (val?: string) => val === MissionAction.ControlCheck.YES,
          then: schema =>
            schema.required(HIDDEN_ERROR).notOneOf([MissionAction.WeightControlMethod.NOT_APPLICABLE], HIDDEN_ERROR),
          otherwise: schema => schema.notRequired()
        }),
        holdControlledAfterUnloading: string().required(HIDDEN_ERROR)
      })
    : object({})
}

// On non-e-ISR land controls, the legacy species checks are still required.
function makeNonEIsrLandSpeciesSchema(isEISR: boolean) {
  return isEISR
    ? object({})
    : object({
        speciesWeightControlled: string().required(HIDDEN_ERROR),
        speciesSizeControlled: string().required(HIDDEN_ERROR),
        separateStowageOfPreservedSpecies: string().required(HIDDEN_ERROR)
      })
}

function makeEIsrSpeciesOnboardSchema(isEISR: boolean) {
  return isEISR
    ? object({
        faoZones: array().of(string()).required(HIDDEN_ERROR).min(1, HIDDEN_ERROR)
      })
    : object({})
}

function makeDiscardedSpeciesSchema(isEISR: boolean) {
  return isEISR
    ? object({
        discardReason: string().required(HIDDEN_ERROR),
        rejectedWeight: number().required(HIDDEN_ERROR),
        faoZones: array().of(string()).required(HIDDEN_ERROR).min(1, HIDDEN_ERROR)
      })
    : object({})
}

// -----------------------------------------------------------------------------
// Form Schema Validators

const actionDatetimeUtcValidator = string()
  .required(HIDDEN_ERROR)
  .test({
    message: 'La date du contrôle doit être postérieure à la date de début de la mission.',
    test: (actionDatetimeUtc: string | undefined) => {
      const { draft } = mainStore.getState().missionForm
      const mission = draft?.mainFormValues
      if (!mission) {
        return true
      }

      if (!actionDatetimeUtc || !mission.startDateTimeUtc) {
        return true
      }

      return customDayjs(actionDatetimeUtc).isSameOrAfter(mission.startDateTimeUtc)
    }
  })
  .test({
    message: 'La date du contrôle doit être antérieure à la date de fin de la mission.',
    test: (actionDatetimeUtc: string | undefined) => {
      const { draft } = mainStore.getState().missionForm
      const mission = draft?.mainFormValues
      if (!mission) {
        return true
      }

      if (!actionDatetimeUtc || !mission.endDateTimeUtc) {
        return true
      }

      return customDayjs(actionDatetimeUtc).isSameOrBefore(mission.endDateTimeUtc)
    }
  })

const positiveNumber = (label: string) =>
  number().typeError(`Le champ « ${label} » doit être un nombre.`).min(0, `Le champ « ${label} » doit être positif.`)

const positiveInteger = (label: string) => positiveNumber(label).integer(`Le champ « ${label} » doit être un entier.`)

const controlTypeValidator = (controlType: GearControlType) =>
  string().required(HIDDEN_ERROR).oneOf([controlType], HIDDEN_ERROR)

const MESH_REQUIRED_MESSAGE = 'Au moins un maillage déclaré ou contrôlé est requis pour cet engin.'
const RING_DIAMETER_REQUIRED_MESSAGE = "Au moins un diamètre d'anneaux déclaré ou mesuré est requis pour cet engin."

function isMeshRequiredForGear(gearCode: string): boolean {
  const { gears } = mainStore.getState().gear
  const gear = gears.find(({ code }) => code === gearCode)

  return !!gear?.isMeshRequiredForSegment
}

function makeDeclaredMeasurementSchema(
  label: string,
  gearCode: string,
  controlledFieldName: string,
  requiredMessage: string
) {
  return positiveNumber(label).when(controlledFieldName, {
    is: (controlledValue: number | undefined) => controlledValue === undefined,
    then: schema => (isMeshRequiredForGear(gearCode) ? schema.required(requiredMessage) : schema.notRequired()),
    otherwise: schema => schema.notRequired()
  })
}

function makeDeclaredMeshSchema(label: string, gearCode: string) {
  return makeDeclaredMeasurementSchema(label, gearCode, 'controlledMeshMillimeters', MESH_REQUIRED_MESSAGE)
}

function makeTrawlControlSchema(gearCode: string) {
  return object({
    declaredMeshMillimeters: makeDeclaredMeshSchema('Maillage déclaré', gearCode),
    controlledMeshMillimeters: positiveNumber('Maillage mesuré'),
    declaredMeshSquareMeshPanelMillimeters: positiveNumber('Maillage déclaré PMC'),
    controlledMeshSquareMeshPanelMillimeters: positiveNumber('Maillage mesuré PMC'),
    declaredAverageWireThicknessMillimeters: positiveNumber('Épaisseur moyenne de fil'),
    type: controlTypeValidator(GearControlType.TRAWL)
  })
}

function makeOttControlSchema(gearCode: string) {
  return object({
    port: object({
      declaredMeshMillimeters: makeDeclaredMeshSchema('Maillage déclaré', gearCode),
      controlledMeshMillimeters: positiveNumber('Maillage mesuré'),
      declaredMeshSquareMeshPanelMillimeters: positiveNumber('Maillage déclaré PMC'),
      controlledMeshSquareMeshPanelMillimeters: positiveNumber('Maillage mesuré PMC'),
      declaredAverageWireThicknessMillimeters: positiveNumber('Épaisseur moyenne de fil')
    }),
    starboard: object({
      declaredMeshMillimeters: makeDeclaredMeshSchema('Maillage déclaré tribord', gearCode),
      controlledMeshMillimeters: positiveNumber('Maillage mesuré tribord'),
      declaredMeshSquareMeshPanelMillimeters: positiveNumber('Maillage déclaré PMC tribord'),
      controlledMeshSquareMeshPanelMillimeters: positiveNumber('Maillage mesuré PMC tribord'),
      declaredAverageWireThicknessMillimeters: positiveNumber('Épaisseur moyenne de fil tribord')
    }),
    type: controlTypeValidator(GearControlType.OTT)
  })
}

function makeNetControlSchema(gearCode: string) {
  return object({
    declaredMeshMillimeters: makeDeclaredMeshSchema('Maillage déclaré', gearCode),
    controlledMeshMillimeters: positiveNumber('Maillage mesuré'),
    declaredLengthMeters: positiveNumber('Longueur déclarée'),
    controlledLengthMeters: positiveNumber('Longueur mesurée'),
    declaredDropHeightMeters: positiveNumber('Hauteur de chute déclarée'),
    controlledDropHeightMeters: positiveNumber('Hauteur de chute mesurée'),
    type: controlTypeValidator(GearControlType.NET)
  })
}

function makeLineControlSchema() {
  return object({
    declaredLengthMeters: positiveNumber('Longueur déclarée'),
    controlledLengthMeters: positiveNumber('Longueur mesurée'),
    declaredHooksCount: positiveInteger("Nombre d'hameçons"),
    type: controlTypeValidator(GearControlType.LINE)
  })
}

function makeTrapControlSchema() {
  return object({
    declaredTrapsCount: positiveInteger('Nombre de casiers déclarés'),
    controlledTrapsCount: positiveInteger('Nombre de casiers contrôlés'),
    type: controlTypeValidator(GearControlType.TRAP)
  })
}

function makeDredgeControlSchema(gearCode: string) {
  return object({
    declaredRingsDiameterMillimeters: makeDeclaredMeasurementSchema(
      'Diamètre des anneaux déclaré',
      gearCode,
      'controlledRingsDiameterMillimeters',
      RING_DIAMETER_REQUIRED_MESSAGE
    ),
    controlledRingsDiameterMillimeters: positiveNumber('Diamètre des anneaux mesuré'),
    declaredTeethSpacingCentimeters: positiveNumber('Écartement des dents déclaré'),
    controlledTeethSpacingCentimeters: positiveNumber('Écartement des dents mesuré'),
    declaredBarsCount: positiveInteger('Nombre de bâtons'),
    declaredDredgesCount: positiveInteger('Nombre de dragues'),
    type: controlTypeValidator(GearControlType.DREDGE)
  })
}

function makeEmptyControlSchema() {
  return object({
    type: controlTypeValidator(GearControlType.EMPTY)
  })
}

function makeControlSchema(controlType: GearControlType, gearCode: string) {
  switch (controlType) {
    case GearControlType.TRAWL:
      return makeTrawlControlSchema(gearCode)

    case GearControlType.OTT:
      return makeOttControlSchema(gearCode)

    case GearControlType.NET:
      return makeNetControlSchema(gearCode)

    case GearControlType.LINE:
      return makeLineControlSchema()

    case GearControlType.TRAP:
      return makeTrapControlSchema()

    case GearControlType.DREDGE:
      return makeDredgeControlSchema(gearCode)

    default:
      return makeEmptyControlSchema()
  }
}

export function makeGearOnboardSchema(isEISR: boolean) {
  return object({
    gearWasControlled: boolean().required(HIDDEN_ERROR),
    gearMarkingIsCompliant: isEISR ? string().required(HIDDEN_ERROR) : string().notRequired(),
    control: lazy((_value, options) => {
      const gearOnboard = options.parent as { gearCode?: string } | undefined
      const gear = mainStore.getState().gear.gears.find(({ code }) => code === gearOnboard?.gearCode)

      return makeControlSchema(gear?.controlType ?? GearControlType.EMPTY, gear?.code ?? '')
    })
  })
}

// -----------------------------------------------------------------------------
// Air Control Action Form

export const AirControlFormLiveSchema = object({
  actionDatetimeUtc: actionDatetimeUtcValidator,
  latitude: number().required(HIDDEN_ERROR),
  longitude: number().required(HIDDEN_ERROR),
  vesselId: number().required(HIDDEN_ERROR),
  userTrigram: string().trim().required(HIDDEN_ERROR)
})

export const AirControlFormCompletionSchema = AirControlFormLiveSchema.concat(
  object({
    isINNControl: boolean().required(HIDDEN_ERROR),
    completedBy: string().trim().required(HIDDEN_ERROR)
  })
)

// -----------------------------------------------------------------------------
// Air Surveillance Action Form

export const AirSurveillanceFormLiveSchema = object({
  userTrigram: string().trim().required(HIDDEN_ERROR)
})

export const AirSurveillanceFormCompletionSchema = AirSurveillanceFormLiveSchema.concat(
  object({
    completedBy: string().trim().required(HIDDEN_ERROR)
  })
)

// -----------------------------------------------------------------------------
// Observation Action Form

export const ObservationFormLiveSchema = object({
  userTrigram: string().trim().required(HIDDEN_ERROR)
})

// -----------------------------------------------------------------------------
// Land Control Action Form

export const LandControlFormLiveSchema = object({
  actionDatetimeUtc: actionDatetimeUtcValidator,
  portLocode: string().required(HIDDEN_ERROR),
  vesselId: number().required(HIDDEN_ERROR),
  userTrigram: string().trim().required(HIDDEN_ERROR)
})

export function getLandControlFormCompletionSchema(isEISR: boolean) {
  return LandControlFormLiveSchema.concat(
    object({
      emitsVms: string().required(HIDDEN_ERROR),
      emitsAis: string().required(HIDDEN_ERROR),
      logbookMatchesActivity: string().required(HIDDEN_ERROR),
      licencesMatchActivity: string().required(HIDDEN_ERROR),

      speciesOnboard: array().of(makeEIsrSpeciesOnboardSchema(isEISR)),
      discardedSpecies: array().of(makeDiscardedSpeciesSchema(isEISR)),

      // Quantités saisies
      speciesQuantitySeized: number().when('hasSomeSpeciesSeized', {
        is: (hasSomeSpeciesSeized?: boolean) => hasSomeSpeciesSeized === true,
        then: schema => schema.required(HIDDEN_ERROR)
      }),

      isINNControl: boolean().required(HIDDEN_ERROR),

      infractions: array().of(
        object({
          infractionType: string().required().notOneOf([MissionAction.InfractionType.PENDING], HIDDEN_ERROR)
        })
      ),
      gearOnboard: array().of(makeGearOnboardSchema(isEISR)).required(HIDDEN_ERROR).min(1, HIDDEN_ERROR),

      // Qualité du contrôle
      isLastHaul: boolean().when('gearOnboard', {
        is: (gearOnboard: MissionAction.GearControl[] | undefined) =>
          hasApplicableLastHaulGear(gearOnboard, mainStore.getState().gear.gears),
        then: schema => schema.required(HIDDEN_ERROR),
        otherwise: schema => schema.notRequired()
      }),

      // Saisi par / Complété par
      completedBy: string().trim().required(HIDDEN_ERROR)
    })
  )
    .concat(makeEIsrDeclarativeObligationsSchema(isEISR))
    .concat(makeLandControlEIsrObligationsSchema(isEISR))
    .concat(makeLandControlEIsrSpeciesSchema(isEISR))
    .concat(makeNonEIsrLandSpeciesSchema(isEISR))
}

// -----------------------------------------------------------------------------
// Sea Control Action Form

export const SeaControlFormLiveSchema = object({
  longitude: number().required(HIDDEN_ERROR),
  latitude: number().required(HIDDEN_ERROR),
  vesselId: number().required(HIDDEN_ERROR),
  actionDatetimeUtc: actionDatetimeUtcValidator,
  userTrigram: string().required(HIDDEN_ERROR)
})

export function getSeaControlFormCompletionSchema(isEISR: boolean) {
  return SeaControlFormLiveSchema.concat(
    object({
      emitsVms: string().required(HIDDEN_ERROR),
      emitsAis: string().required(HIDDEN_ERROR),
      logbookMatchesActivity: string().required(HIDDEN_ERROR),
      licencesMatchActivity: string().required(HIDDEN_ERROR),

      speciesWeightControlled: string().required(HIDDEN_ERROR),
      speciesSizeControlled: string().required(HIDDEN_ERROR),
      separateStowageOfPreservedSpecies: string().required(HIDDEN_ERROR),
      speciesOnboard: array().of(makeEIsrSpeciesOnboardSchema(isEISR)),
      discardedSpecies: array().of(makeDiscardedSpeciesSchema(isEISR)),

      gearOnboard: array().of(makeGearOnboardSchema(isEISR)).required(HIDDEN_ERROR).min(1, HIDDEN_ERROR),

      // Quantités saisies
      speciesQuantitySeized: number().when('hasSomeSpeciesSeized', {
        is: (hasSomeSpeciesSeized?: boolean) => hasSomeSpeciesSeized === true,
        then: schema => schema.required(HIDDEN_ERROR)
      }),

      isINNControl: boolean().required(HIDDEN_ERROR),

      infractions: array().of(
        object({
          infractionType: string().required().notOneOf([MissionAction.InfractionType.PENDING], HIDDEN_ERROR)
        })
      ),

      // Qualité du contrôle
      isLastHaul: boolean().when('gearOnboard', {
        is: (gearOnboard: MissionAction.GearControl[] | undefined) =>
          hasApplicableLastHaulGear(gearOnboard, mainStore.getState().gear.gears),
        then: schema => schema.required(HIDDEN_ERROR),
        otherwise: schema => schema.notRequired()
      }),

      // Saisi par / Complété par
      completedBy: string().trim().required(HIDDEN_ERROR)
    })
  )
    .concat(makeEIsrDeclarativeObligationsSchema(isEISR))
    .concat(makeSeaControlEIsrObligationsSchema(isEISR))
    .concat(makeEIsrSpeciesSchema(isEISR))
}

// -----------------------------------------------------------------------------
// Infraction SubForm

export const InfractionFormLiveSchema = object({
  comments: string(),
  infractionType: string().oneOf(Object.values(MissionAction.InfractionType)).required(HIDDEN_ERROR),
  threats: array().when('infractionType', {
    is: (infractionType?: MissionAction.InfractionType) => infractionType !== MissionAction.InfractionType.PENDING,
    then: schema => schema.required(HIDDEN_ERROR)
  })
})

export const InfractionFormCompletionSchema = InfractionFormLiveSchema.concat(
  object({
    infractionType: string().required().notOneOf([MissionAction.InfractionType.PENDING], HIDDEN_ERROR)
  })
)
