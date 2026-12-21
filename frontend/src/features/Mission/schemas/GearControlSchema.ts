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
  controlledMeshMillimeters: numberOrUndefined,
  controlledMeshSquareMeshPanelMillimeters: numberOrUndefined,
  declaredAverageWireThicknessMillimeters: numberOrUndefined,
  declaredMeshMillimeters: numberOrUndefined,
  declaredMeshSquareMeshPanelMillimeters: numberOrUndefined,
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
  controlledDropHeightMeters: numberOrUndefined,
  controlledLengthMeters: numberOrUndefined,
  controlledMeshMillimeters: numberOrUndefined,
  declaredDropHeightMeters: numberOrUndefined,
  declaredLengthMeters: numberOrUndefined,
  declaredMeshMillimeters: numberOrUndefined,
  type: z.literal(GearControlType.NET)
})

const lineControlSchema = z.object({
  controlledLengthMeters: numberOrUndefined,
  declaredHooksCount: numberOrUndefined,
  declaredLengthMeters: numberOrUndefined,
  type: z.literal(GearControlType.LINE)
})

const trapControlSchema = z.object({
  controlledTrapsCount: numberOrUndefined,
  declaredTrapsCount: numberOrUndefined,
  type: z.literal(GearControlType.TRAP)
})

const dredgeControlSchema = z.object({
  controlledRingsDiameterMillimeters: numberOrUndefined,
  controlledTeethSpacingCentimeters: numberOrUndefined,
  declaredBarsCount: numberOrUndefined,
  declaredDredgesCount: numberOrUndefined,
  declaredRingsDiameterMillimeters: numberOrUndefined,
  declaredTeethSpacingCentimeters: numberOrUndefined,
  type: z.literal(GearControlType.DREDGE)
})

const emptyControlSchema = z.object({
  type: z.literal(GearControlType.EMPTY)
})

const controlSchema = z.discriminatedUnion('type', [
  trawlControlSchema,
  ottControlSchema,
  netControlSchema,
  lineControlSchema,
  trapControlSchema,
  dredgeControlSchema,
  emptyControlSchema
])

export const GearControlSchema = z.object({
  ...commonFields,
  control: controlSchema
})
