import { isCypress } from '@utils/isCypress'

import { MissionAction } from '../../missionAction.types'

import type { MissionActionFormValues } from './types'
import type { LegacyControlUnit } from '../../../ControlUnit/legacyControlUnit'
import type { Option, Undefine } from '@mtes-mct/monitor-ui'

import CompletionStatus = MissionAction.CompletionStatus

export const INITIAL_MISSION_CONTROL_UNIT: LegacyControlUnit.LegacyControlUnitDraft = {
  administration: undefined,
  contact: undefined,
  id: undefined,
  isArchived: undefined,
  name: undefined,
  resources: []
}

export const MISSION_ACTION_FORM_VALUES_SKELETON: Undefine<MissionActionFormValues> = {
  actionDatetimeUtc: undefined,
  actionType: undefined,
  approvedWeighingOperatorInformation: undefined,
  completion: CompletionStatus.TO_COMPLETE,
  controlQualityComments: undefined,
  controlUnits: [],
  discardedSpecies: [],
  emitsAis: undefined,
  emitsVms: undefined,
  europeanFishingLicenceValid: undefined,
  facade: undefined,
  gangwayPresentAndCompliant: undefined,
  gearOnboard: [],
  holdControlledAfterUnloading: undefined,
  id: undefined,
  infractions: [],
  isAdministrativeControl: undefined,
  isComplianceWithWaterRegulationsControl: undefined,
  isEISR: undefined,
  isINNControl: undefined,
  isPrioritized: false,
  isSafetyEquipmentAndStandardsComplianceControl: undefined,
  isSeafarersControl: undefined,
  isUnitBoarded: undefined,
  isValid: false,
  latitude: undefined,
  licencesAndLogbookObservations: undefined,
  licencesMatchActivity: undefined,
  logbookMatchesActivity: undefined,
  logbookOpenedPriorToControl: undefined,
  longitude: undefined,
  numberOfVesselsFlownOver: undefined,
  onboardWeighingPermit: undefined,
  otherComments: undefined,
  portEntranceAndLandingAuthorized: undefined,
  portLocode: undefined,
  propulsionEnginePowerControl: undefined,
  segments: [],
  seizureAndDiversion: undefined,
  seizureAndDiversionComments: undefined,
  separateStowageOfPreservedSpecies: undefined,
  speciesObservations: undefined,
  speciesOnboard: [],
  speciesSizeControlled: undefined,
  speciesWeightControlled: undefined,
  stowagePlanPresent: undefined,
  tripReportings: [],
  underSizedSeparateRecording: undefined,
  underSizedSeparateStowage: undefined,
  unitWithoutOmegaGauge: undefined,
  userTrigram: undefined,
  vesselGroups: [],
  vesselId: undefined,
  vesselName: undefined,
  vmsEmissionControlBeforeArrival: undefined,
  weighingCertificateAndSystemsValid: undefined,
  weighingOperationsMonitoredByInspectors: undefined,
  weightControlMethod: undefined
}

export const CONTROL_CHECKS_AS_OPTIONS: Option[] = [
  { label: 'Oui', value: MissionAction.ControlCheck.YES },
  { label: 'Non', value: MissionAction.ControlCheck.NO },
  { label: 'Non concerné', value: MissionAction.ControlCheck.NOT_APPLICABLE }
]

export const BOOLEAN_AS_CONTROL_CHECK_OPTIONS: Option[] = [
  { label: 'Oui', value: MissionAction.ControlCheck.YES },
  { label: 'Non', value: MissionAction.ControlCheck.NO }
]

/**
 * Is auto-save enabled.
 *
 * When running Cypress tests, we modify this value in spec files, so we use `window.Cypress.expose()`
 * instead of `import.meta.env`.
 */
export const AUTO_SAVE_ENABLED = isCypress()
  ? // @ts-ignore
    window.Cypress.expose().FRONTEND_MISSION_FORM_AUTO_SAVE_ENABLED
  : import.meta.env.FRONTEND_MISSION_FORM_AUTO_SAVE_ENABLED === 'true'

/**
 * Is the e-ISR feature enabled.
 *
 * When running Cypress tests, we modify this value in spec files, so we use `window.Cypress.expose()`
 * instead of `import.meta.env`.
 */
export const E_ISR_ENABLED = isCypress()
  ? // @ts-ignore
    window.Cypress.expose().FRONTEND_E_ISR_ENABLED
  : import.meta.env.FRONTEND_E_ISR_ENABLED === 'true'

const rawEIsrControlUnits: string = isCypress()
  ? // @ts-ignore
    (window.Cypress.expose().FRONTEND_E_ISR_CONTROL_UNITS_FOR_TEST ?? '')
  : (import.meta.env.FRONTEND_E_ISR_CONTROL_UNITS_FOR_TEST ?? '')

/**
 * Control unit IDs allowed to see e-ISR fields.
 * Empty array = no restriction (all units see e-ISR fields when E_ISR_ENABLED is true).
 */
export const E_ISR_CONTROL_UNITS_FOR_TEST: number[] = rawEIsrControlUnits
  ? String(rawEIsrControlUnits).split(',').map(Number).filter(Boolean)
  : []

/**
 * ISO date from which controls fall under e-ISR. Empty = no date filtering.
 *
 * When running Cypress tests, we modify this value in spec files, so we use `window.Cypress.expose()`
 * instead of `import.meta.env`.
 */
export const E_ISR_APPLICATION_DATE: string = isCypress()
  ? // @ts-ignore
    (window.Cypress.expose().FRONTEND_E_ISR_APPLICATION_DATE ?? '')
  : (import.meta.env.FRONTEND_E_ISR_APPLICATION_DATE ?? '')

export const HIDDEN_ERROR = 'HIDDEN_ERROR'

/**
 * Gear categories for which the e-ISR "Marquage de l'engin conforme" check does not apply:
 * the field is hidden and the value is recorded as N/A (ControlCheck.NOT_APPLICABLE).
 */
export const GEAR_MARKING_NOT_APPLICABLE_CATEGORIES = ['Lignes et hameçons', 'Engins de récolte', 'Engins divers']

/**
 * Gear categories without any mesh: the "Maillage déclaré" and "Maillage mesuré" fields are hidden for them.
 *
 * "Dragues" are deliberately kept out of this list: their mesh fields are used to record the ring or blade measurement.
 */
export const GEAR_CATEGORIES_WITHOUT_MESH = [
  'Engins de pêche récréative',
  'Engins de récolte',
  'Engins divers',
  'Lignes et hameçons',
  'Palangres',
  "Pas d'engin",
  'Pièges et casiers'
]

/** Gears having a mesh although their category is listed in `GEAR_CATEGORIES_WITHOUT_MESH`. */
export const GEAR_CODES_WITH_MESH = ['FCN', 'MDR']

/**
 * Gear categories for which the "Last haul effectué" check does not apply:
 * the field is hidden (and therefore not required) for these gears, and when there is no gear at all.
 */
export const GEAR_CATEGORIES_WITHOUT_LAST_HAUL = [
  'Dragues',
  'Filets soulevés',
  'Gangui',
  'Pièges et casiers',
  'Engins de pêche récréative',
  'Engins de récolte',
  'Engins divers',
  'Engin inconnu',
  "Pas d'engin"
]

export const NET_GEAR_CATEGORIES = ['Filets tournants', 'Filets maillants et filets emmêlants', 'Filets soulevés']

export const LINES_GEAR_CATEGORIES = ['Lignes et hameçons', 'Palangres']

export const TRAPS_GEAR_CATEGORIES = ['Pièges et casiers']

export const DREDGES_GEAR_CATEGORIES = ['Dragues']
