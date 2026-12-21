import { FormError, FormErrorCode } from '@libs/FormError'
import { validateRequiredFormValues } from '@utils/validateRequiredFormValues'
import { GearControlType } from 'domain/types/GearControlType'
import { difference, omit } from 'lodash-es'

import { GEAR_CATEGORIES_WITHOUT_LAST_HAUL, MISSION_ACTION_FORM_VALUES_SKELETON } from './constants'
import { Mission } from '../../mission.types'
import { MissionAction } from '../../missionAction.types'

import type { MissionActionFormValues, MissionMainFormValues } from './types'
import type { LegacyControlUnit } from '@features/ControlUnit/legacyControlUnit'
import type { Undefine } from '@mtes-mct/monitor-ui'
import type { Gear } from 'domain/types/Gear'
import type { PartialDeep } from 'type-fest'

import MissionActionType = MissionAction.MissionActionType

/**
 *
 * @param missionId
 * @param actionsFormValues
 * @param originalMissionActions Mission actions as they were previous to the mission edition
 */
export function getMissionActionsToCreateUpdateOrDelete(
  missionId: MissionAction.MissionAction['missionId'],
  actionsFormValues: MissionActionFormValues[],
  originalMissionActions: MissionAction.MissionAction[] = []
): {
  createdOrUpdatedMissionActions: MissionAction.MissionActionData[]
  deletedMissionActionIds: number[]
} {
  const createdOrUpdatedMissionActions = actionsFormValues.map(missionActionFormValues =>
    getMissionActionDataFromFormValues(missionActionFormValues, missionId)
  )

  const originalMissionActionIds = originalMissionActions.map(({ id }) => id)
  const updatedMissionActionIds = createdOrUpdatedMissionActions
    .filter(({ id }) => typeof id === 'number')
    .map(({ id }) => id as number)
  const deletedMissionActionIds = difference(originalMissionActionIds, updatedMissionActionIds)

  return {
    createdOrUpdatedMissionActions,
    deletedMissionActionIds
  }
}

export function generateMissionActionDraftKey(): string {
  return `mission-action-draft-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function getMissionActionDataFromFormValues(
  missionActionFormValues: MissionActionFormValues,
  missionId: MissionAction.MissionAction['missionId']
) {
  const missionActionFormValuesWithAllProps = {
    ...MISSION_ACTION_FORM_VALUES_SKELETON,
    ...missionActionFormValues
  }

  const maybeValidMissionActionData = omit(missionActionFormValuesWithAllProps, [
    'draftKey',
    'isValid',
    'isVesselUnknown'
  ])
  const validMissionActionData = getValidMissionActionData(maybeValidMissionActionData as MissionActionFormValues)

  return {
    ...validMissionActionData,
    missionId
  }
}

export function getMissionDataFromMissionFormValues(mainFormValues: MissionMainFormValues): Mission.MissionData {
  if (!mainFormValues.startDateTimeUtc) {
    throw new FormError(mainFormValues, 'startDateTimeUtc', FormErrorCode.MISSING_OR_UNDEFINED)
  }

  const missionBaseValues = omit(mainFormValues, ['controlUnits', 'isValid'])

  const validControlUnits = mainFormValues.controlUnits.map(getValidMissionDataControlUnit)
  const missionTypes = mainFormValues.missionTypes ?? []

  return {
    ...missionBaseValues,
    controlUnits: validControlUnits,
    missionSource: mainFormValues.missionSource ?? Mission.MissionSource.MONITORFISH,
    missionTypes
  }
}

export function getTitleFromMissionMainFormValues(
  mainFormValues: MissionMainFormValues,
  missionId: number | undefined
): string {
  return missionId
    ? `Mission ${mainFormValues.missionTypes
        ?.map(missionType => Mission.MissionTypeLabel[missionType])
        .join(' / ')} – ${mainFormValues.controlUnits
        .map(controlUnit => controlUnit.name?.replace('(historique)', ''))
        .join(', ')}`
    : `Nouvelle mission`
}

export function getUpdatedMissionFromMissionMainFormValues(
  missionId: Mission.Mission['id'],
  mainFormValues: MissionMainFormValues
): Mission.SavedMission {
  const missionData = getMissionDataFromMissionFormValues(mainFormValues)

  return {
    ...missionData,
    // The form values still hold no id while a creation is in flight
    id: missionId
  }
}

export function getValidMissionActionData(
  maybeValidMissionActionData: Omit<Undefine<MissionActionFormValues>, 'isDraft'>
): Omit<MissionAction.MissionActionData, 'missionId'> {
  if (
    maybeValidMissionActionData?.actionType === MissionActionType.AIR_CONTROL ||
    maybeValidMissionActionData?.actionType === MissionActionType.LAND_CONTROL ||
    maybeValidMissionActionData?.actionType === MissionActionType.SEA_CONTROL
  ) {
    const [validMissionActionData, formError] = validateRequiredFormValues(
      ['actionDatetimeUtc', 'actionType', 'vesselId', 'vesselName'],
      maybeValidMissionActionData
    )

    if (formError) {
      throw formError
    }

    return validMissionActionData
  }

  const [validMissionActionData, formError] = validateRequiredFormValues(
    ['actionDatetimeUtc', 'actionType'],
    maybeValidMissionActionData
  )

  if (formError) {
    throw formError
  }

  return validMissionActionData
}

export function getValidMissionDataControlUnit(
  maybeValidMissionDataControlUnit: LegacyControlUnit.LegacyControlUnit | LegacyControlUnit.LegacyControlUnitDraft
): Mission.MissionData['controlUnits'][0] {
  const [validMissionDataControlUnit, formError] = validateRequiredFormValues(
    ['administration', 'id', 'isArchived', 'name', 'resources'],
    maybeValidMissionDataControlUnit as LegacyControlUnit.LegacyControlUnit
  )
  if (formError) {
    throw formError
  }

  return validMissionDataControlUnit
}

const emptyTrawlData = () => ({
  controlledMeshMillimeters: undefined,
  controlledMeshSquareMeshPanelMillimeters: undefined,
  declaredAverageWireThicknessMillimeters: undefined,
  declaredMeshMillimeters: undefined,
  declaredMeshSquareMeshPanelMillimeters: undefined,
  declaredWireType: undefined
})

/**
 * Builds the empty (all-`undefined`) `control` object for a given gear control type, optionally
 * pre-filling the declared mesh (used when hydrating gears from the vessel's logbook data).
 */
export function makeEmptyGearControlData(
  controlType: GearControlType,
  declaredMeshMillimeters: number | undefined = undefined
): MissionAction.GearControl['control'] {
  switch (controlType) {
    case GearControlType.TRAWL:
      return { ...emptyTrawlData(), declaredMeshMillimeters, type: GearControlType.TRAWL }

    case GearControlType.OTT:
      return {
        port: { ...emptyTrawlData(), declaredMeshMillimeters },
        starboard: emptyTrawlData(),
        type: GearControlType.OTT
      }

    case GearControlType.NET:
      return {
        controlledDropHeightMeters: undefined,
        controlledLengthMeters: undefined,
        controlledMeshMillimeters: undefined,
        declaredDropHeightMeters: undefined,
        declaredLengthMeters: undefined,
        declaredMeshMillimeters,
        type: GearControlType.NET
      }

    case GearControlType.LINE:
      return {
        controlledLengthMeters: undefined,
        declaredHooksCount: undefined,
        declaredLengthMeters: undefined,
        type: GearControlType.LINE
      }

    case GearControlType.TRAP:
      return {
        controlledTrapsCount: undefined,
        declaredTrapsCount: undefined,
        type: GearControlType.TRAP
      }

    case GearControlType.DREDGE:
      return {
        controlledRingsDiameterMillimeters: undefined,
        controlledTeethSpacingCentimeters: undefined,
        declaredBarsCount: undefined,
        declaredDredgesCount: undefined,
        declaredRingsDiameterMillimeters: undefined,
        declaredTeethSpacingCentimeters: undefined,
        type: GearControlType.DREDGE
      }

    default:
      return { type: GearControlType.EMPTY }
  }
}

/**
 * Reads a string validation error located at a dot-separated `path` inside a gear's error object.
 *
 * `typedError` is the Formik array of per-gear error objects (mirroring the form value shape), so the
 * path is relative to a single gear (e.g. `control.declaredMeshMillimeters` or `control.port.declaredMeshMillimeters`).
 */
export function getGearControlError(
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined,
  index: number,
  path: string
): string | undefined {
  const gearError = (typedError?.[index] ?? {}) as Record<string, unknown>
  const value = path
    .split('.')
    .reduce<unknown>(
      (acc, key) => (acc != null && typeof acc === 'object' ? (acc as Record<string, unknown>)[key] : undefined),
      gearError
    )

  return typeof value === 'string' ? value : undefined
}

/**
 * Returns the declared and controlled mesh of a gear control, reading the relevant `control` variant
 * (for OTT the port side, matching the pre-union "primary" mesh fields; the vessel fiche displays
 * both sides explicitly; for DREDGE, the rings diameter, which replaces the legacy mesh fields).
 */
export function getGearControlMeshMeasurements(gearControl: MissionAction.GearControl | undefined): {
  controlledMesh: number | undefined
  declaredMesh: number | undefined
} {
  if (!gearControl) {
    return { controlledMesh: undefined, declaredMesh: undefined }
  }

  switch (gearControl.control.type) {
    case GearControlType.TRAWL:
    case GearControlType.NET:
      return {
        controlledMesh: gearControl.control.controlledMeshMillimeters,
        declaredMesh: gearControl.control.declaredMeshMillimeters
      }

    case GearControlType.OTT:
      return {
        controlledMesh: gearControl.control.port.controlledMeshMillimeters,
        declaredMesh: gearControl.control.port.declaredMeshMillimeters
      }

    case GearControlType.DREDGE:
      return {
        controlledMesh: gearControl.control.controlledRingsDiameterMillimeters,
        declaredMesh: gearControl.control.declaredRingsDiameterMillimeters
      }

    default:
      return { controlledMesh: undefined, declaredMesh: undefined }
  }
}

/**
 * Returns the effective mesh of a gear control (controlled, falling back to declared; for OTT, the
 * smallest effective mesh of both sides), mirroring the backend `GearControl.mesh()` helper used
 * for fleet segment calculation.
 */
export function getGearControlMesh(gearControl: MissionAction.GearControl | undefined): number | undefined {
  if (!gearControl) {
    return undefined
  }

  if (gearControl.control.type === GearControlType.OTT) {
    const meshes = [
      gearControl.control.port.controlledMeshMillimeters ?? gearControl.control.port.declaredMeshMillimeters,
      gearControl.control.starboard.controlledMeshMillimeters ?? gearControl.control.starboard.declaredMeshMillimeters
    ].filter((mesh): mesh is number => mesh !== undefined)

    return meshes.length > 0 ? Math.min(...meshes) : undefined
  }

  const { controlledMesh, declaredMesh } = getGearControlMeshMeasurements(gearControl)

  return controlledMesh ?? declaredMesh
}

/**
 * Whether the "Last haul effectué" field applies to the given onboard gears.
 *
 * The field is hidden when there is no gear or when every onboard gear belongs to a category
 * for which a "last haul" is not relevant (see `GEAR_CATEGORIES_WITHOUT_LAST_HAUL`).
 */
export function hasApplicableLastHaulGear(
  gearOnboard: Pick<MissionAction.GearControl, 'gearCode'>[] | undefined,
  gears: Pick<Gear, 'code' | 'category'>[]
): boolean {
  return (gearOnboard ?? []).some(
    gearControl =>
      !GEAR_CATEGORIES_WITHOUT_LAST_HAUL.includes(
        gears.find(({ code }) => code === gearControl.gearCode)?.category ?? ''
      )
  )
}
