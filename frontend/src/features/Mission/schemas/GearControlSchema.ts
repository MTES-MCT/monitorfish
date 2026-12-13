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

const trawlControlSchema = z.object({
  averageWireThickness: numberOrUndefined,
  controlledMesh: numberOrUndefined,
  controlledMeshSMP: numberOrUndefined,
  declaredMesh: numberOrUndefined,
  declaredMeshSMP: numberOrUndefined,
  wireType: wireTypeField
})

const ottControlSchema = z.object({
  port: trawlControlSchema,
  starboard: trawlControlSchema
})

const netControlSchema = z.object({
  controlledDropHeight: numberOrUndefined,
  controlledLength: numberOrUndefined,
  controlledMesh: numberOrUndefined,
  declaredDropHeight: numberOrUndefined,
  declaredLength: numberOrUndefined,
  declaredMesh: numberOrUndefined
})

const lineControlSchema = z.object({
  controlledLength: numberOrUndefined,
  declaredLength: numberOrUndefined,
  hooksCount: numberOrUndefined
})

const trapControlSchema = z.object({
  controlledTraps: numberOrUndefined,
  declaredTraps: numberOrUndefined
})

const dredgeControlSchema = z.object({
  controlledRingsDiameter: numberOrUndefined,
  controlledTeethSpacing: numberOrUndefined,
  declaredRingsDiameter: numberOrUndefined,
  declaredTeethSpacing: numberOrUndefined
})

const genericControlSchema = z.object({})

export const GearControlSchema = z.discriminatedUnion('controlType', [
  z.object({
    ...commonFields,
    control: trawlControlSchema,
    controlType: z.literal(GearControlType.TRAWL)
  }),
  z.object({
    ...commonFields,
    control: ottControlSchema,
    controlType: z.literal(GearControlType.OTT)
  }),
  z.object({
    ...commonFields,
    control: netControlSchema,
    controlType: z.literal(GearControlType.NET)
  }),
  z.object({
    ...commonFields,
    control: lineControlSchema,
    controlType: z.literal(GearControlType.LINE)
  }),
  z.object({
    ...commonFields,
    control: trapControlSchema,
    controlType: z.literal(GearControlType.TRAP)
  }),
  z.object({
    ...commonFields,
    control: dredgeControlSchema,
    controlType: z.literal(GearControlType.DREDGE)
  }),
  z.object({
    ...commonFields,
    control: genericControlSchema,
    controlType: z.literal(GearControlType.GENERIC)
  })
])
