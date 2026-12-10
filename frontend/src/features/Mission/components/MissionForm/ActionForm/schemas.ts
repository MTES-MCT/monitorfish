/* eslint-disable sort-keys-fix/sort-keys-fix */

import { HIDDEN_ERROR } from '@features/Mission/components/MissionForm/constants'
import { hasApplicableLastHaulGear, hasGearMesh } from '@features/Mission/components/MissionForm/utils'
import { MissionAction } from '@features/Mission/missionAction.types'
import { customDayjs } from '@mtes-mct/monitor-ui'
import { mainStore } from '@store'
import { array, boolean, number, object, string } from 'yup'

function makeEIsrDeclarativeObligationsSchema(isEISR: boolean) {
  return isEISR
    ? object({
        logbookOpenedPriorToControl: string().required(HIDDEN_ERROR),
        europeanFishingLicenceValid: string().required(HIDDEN_ERROR),
        stowagePlanPresent: string().required(HIDDEN_ERROR),
        onboardWeighingPermit: string().required(HIDDEN_ERROR),
        weighingCertificateAndSystemsValid: string().when('onboardWeighingPermit', {
          is: (val?: string) => val === MissionAction.ControlCheck.YES,
          then: schema => schema.required(HIDDEN_ERROR),
          otherwise: schema => schema.notRequired()
        })
      })
    : object({})
}

function makeSeaControlEIsrObligationsSchema(isEISR: boolean) {
  return isEISR
    ? object({
        gangwayPresentAndCompliant: string().required(HIDDEN_ERROR)
      })
    : object({})
}

function makeLandControlEIsrObligationsSchema(isEISR: boolean) {
  return isEISR
    ? object({
        portEntranceAndLandingAuthorized: string().required(HIDDEN_ERROR)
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
        holdControlledAfterUnloading: string().required(HIDDEN_ERROR),
        weighingOperationsMonitoredByInspectors: string().required(HIDDEN_ERROR)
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

export function makeGearOnboardSchema(isEISR: boolean) {
  return object({
    gearWasControlled: boolean().required(HIDDEN_ERROR),
    declaredMesh: positiveNumber('Maillage déclaré').when(
      ['gearCode', 'controlledMesh'],
      ([gearCode, controlledMesh], schema) => {
        const { gears } = mainStore.getState().gear
        const gear = gears.find(({ code }) => code === gearCode)
        if (!gear?.isMeshRequiredForSegment || !hasGearMesh(gearCode, gear.category) || controlledMesh !== undefined) {
          return schema.notRequired()
        }

        return schema.required('Au moins un maillage déclaré ou contrôlé est requis pour cet engin.')
      }
    ),
    controlledMesh: positiveNumber('Maillage mesuré'),
    declaredMeshSMP: positiveNumber('Maillage déclaré PMC'),
    controlledMeshSMP: positiveNumber('Maillage mesuré PMC'),
    declaredLength: positiveNumber('Longueur déclarée'),
    controlledLength: positiveNumber('Longueur mesurée'),
    declaredDropHeight: positiveNumber('Hauteur de chute déclarée'),
    controlledDropHeight: positiveNumber('Hauteur de chute mesurée'),
    declaredRingsDiameter: positiveNumber('Diamètre des anneaux déclaré'),
    controlledRingsDiameter: positiveNumber('Diamètre des anneaux mesuré'),
    declaredTeethSpacing: positiveNumber('Écartement des dents déclaré'),
    controlledTeethSpacing: positiveNumber('Écartement des dents mesuré'),
    averageWireThickness: positiveNumber('Épaisseur moyenne de fil'),
    declaredMeshStarboard: positiveNumber('Maillage déclaré tribord'),
    controlledMeshStarboard: positiveNumber('Maillage mesuré tribord'),
    declaredMeshSMPStarboard: positiveNumber('Maillage déclaré PMC tribord'),
    controlledMeshSMPStarboard: positiveNumber('Maillage mesuré PMC tribord'),
    averageWireThicknessStarboard: positiveNumber('Épaisseur moyenne de fil tribord'),
    hooksCount: positiveInteger("Nombre d'hameçons"),
    declaredTraps: positiveInteger('Nombre de casiers déclarés'),
    controlledTraps: positiveInteger('Nombre de casiers contrôlés'),
    gearMarkingIsCompliant: isEISR ? string().required(HIDDEN_ERROR) : string().notRequired()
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
