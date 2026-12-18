import { GearControlType } from 'domain/types/GearControlType'
import { z } from 'zod'

import { booleanOrUndefined, numberOrUndefined, stringOrUndefined } from '../../../types'
import { MissionAction as MissionActionConstants } from '../missionAction.constants'

const commonFields = {
  comments: stringOrUndefined,
  gearCode: z.string(),
  gearInWater: booleanOrUndefined,
  gearMarkingIsCompliant: z.union([z.enum(MissionActionConstants.ControlCheck), z.undefined()]),
  gearName: z.string(),
  gearWasControlled: booleanOrUndefined
}

const wireTypeField = z.union([z.enum(MissionActionConstants.WireType), z.undefined()])

const trawlControlFields = z.object({
  controlledMeshMm: numberOrUndefined,
  controlledMeshSMPMm: numberOrUndefined,
  declaredAverageWireThicknessMm: numberOrUndefined,
  declaredMeshMm: numberOrUndefined,
  declaredMeshSMPMm: numberOrUndefined,
  declaredWireType: wireTypeField
})

const trawlControlSchema = trawlControlFields.extend({
  controlType: z.literal(GearControlType.TRAWL)
})

const ottControlSchema = z.object({
  controlType: z.literal(GearControlType.OTT),
  port: trawlControlFields,
  starboard: trawlControlFields
})

const netControlSchema = z.object({
  controlledDropHeightM: numberOrUndefined,
  controlledLengthM: numberOrUndefined,
  controlledMeshMm: numberOrUndefined,
  controlType: z.literal(GearControlType.NET),
  declaredDropHeightM: numberOrUndefined,
  declaredLengthM: numberOrUndefined,
  declaredMeshMm: numberOrUndefined
})

const lineControlSchema = z.object({
  controlledLengthM: numberOrUndefined,
  controlType: z.literal(GearControlType.LINE),
  declaredHooksCount: numberOrUndefined,
  declaredLengthM: numberOrUndefined
})

const trapControlSchema = z.object({
  controlledTrapsCount: numberOrUndefined,
  controlType: z.literal(GearControlType.TRAP),
  declaredTrapsCount: numberOrUndefined
})

const dredgeControlSchema = z.object({
  controlledRingsDiameterMm: numberOrUndefined,
  controlledTeethSpacingCm: numberOrUndefined,
  controlType: z.literal(GearControlType.DREDGE),
  declaredDredgesCount: numberOrUndefined,
  declaredGaffsCount: numberOrUndefined,
  declaredRingsDiameterMm: numberOrUndefined,
  declaredTeethSpacingCm: numberOrUndefined
})

const genericControlSchema = z.object({
  controlType: z.literal(GearControlType.GENERIC)
})

const controlSchema = z.discriminatedUnion('controlType', [
  trawlControlSchema,
  ottControlSchema,
  netControlSchema,
  lineControlSchema,
  trapControlSchema,
  dredgeControlSchema,
  genericControlSchema
])

export const GearControlSchema = z.object({
  ...commonFields,
  control: controlSchema
})
