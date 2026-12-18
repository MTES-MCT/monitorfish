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
  type: z.literal(GearControlType.TRAWL)
})

const ottControlSchema = z.object({
  port: trawlControlFields,
  starboard: trawlControlFields,
  type: z.literal(GearControlType.OTT)
})

const netControlSchema = z.object({
  controlledDropHeightM: numberOrUndefined,
  controlledLengthM: numberOrUndefined,
  controlledMeshMm: numberOrUndefined,
  declaredDropHeightM: numberOrUndefined,
  declaredLengthM: numberOrUndefined,
  declaredMeshMm: numberOrUndefined,
  type: z.literal(GearControlType.NET)
})

const lineControlSchema = z.object({
  controlledLengthM: numberOrUndefined,
  declaredHooksCount: numberOrUndefined,
  declaredLengthM: numberOrUndefined,
  type: z.literal(GearControlType.LINE)
})

const trapControlSchema = z.object({
  controlledTrapsCount: numberOrUndefined,
  declaredTrapsCount: numberOrUndefined,
  type: z.literal(GearControlType.TRAP)
})

const dredgeControlSchema = z.object({
  controlledRingsDiameterMm: numberOrUndefined,
  controlledTeethSpacingCm: numberOrUndefined,
  declaredDredgesCount: numberOrUndefined,
  declaredGaffsCount: numberOrUndefined,
  declaredRingsDiameterMm: numberOrUndefined,
  declaredTeethSpacingCm: numberOrUndefined,
  type: z.literal(GearControlType.DREDGE)
})

const genericControlSchema = z.object({
  type: z.literal(GearControlType.GENERIC)
})

const controlSchema = z.discriminatedUnion('type', [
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
