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

const trawlControlFields = z.strictObject({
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

const ottControlSchema = z.strictObject({
  port: trawlControlFields,
  starboard: trawlControlFields,
  type: z.literal(GearControlType.OTT)
})

const netControlSchema = z.strictObject({
  controlledDropHeightMeters: numberOrUndefined,
  controlledLengthMeters: numberOrUndefined,
  controlledMeshMillimeters: numberOrUndefined,
  declaredDropHeightMeters: numberOrUndefined,
  declaredLengthMeters: numberOrUndefined,
  declaredMeshMillimeters: numberOrUndefined,
  type: z.literal(GearControlType.NET)
})

const lineControlSchema = z.strictObject({
  controlledLengthMeters: numberOrUndefined,
  declaredHooksCount: numberOrUndefined,
  declaredLengthMeters: numberOrUndefined,
  type: z.literal(GearControlType.LINE)
})

const trapControlSchema = z.strictObject({
  controlledTrapsCount: numberOrUndefined,
  declaredTrapsCount: numberOrUndefined,
  type: z.literal(GearControlType.TRAP)
})

const dredgeControlSchema = z.strictObject({
  controlledRingsDiameterMillimeters: numberOrUndefined,
  controlledTeethSpacingCentimeters: numberOrUndefined,
  declaredBarsCount: numberOrUndefined,
  declaredDredgesCount: numberOrUndefined,
  declaredRingsDiameterMillimeters: numberOrUndefined,
  declaredTeethSpacingCentimeters: numberOrUndefined,
  type: z.literal(GearControlType.DREDGE)
})

const emptyControlSchema = z.strictObject({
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

export const GearControlSchema = z.strictObject({
  ...commonFields,
  control: controlSchema
})
