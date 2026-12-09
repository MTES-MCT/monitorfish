import { z } from 'zod'

import { booleanOrUndefined, numberOrUndefined, stringOrUndefined } from '../../../types'
import { MissionAction as MissionActionConstants } from '../missionAction.constants'

export const GearControlSchema = z.strictObject({
  averageWireThickness: numberOrUndefined,
  averageWireThicknessStarboard: numberOrUndefined,
  comments: stringOrUndefined,
  controlledDropHeight: numberOrUndefined,
  controlledLength: numberOrUndefined,
  controlledMesh: numberOrUndefined,
  controlledMeshSMP: numberOrUndefined,
  controlledMeshSMPStarboard: numberOrUndefined,
  controlledMeshStarboard: numberOrUndefined,
  controlledRingsDiameter: numberOrUndefined,
  controlledTeethSpacing: numberOrUndefined,
  controlledTraps: numberOrUndefined,
  declaredDropHeight: numberOrUndefined,
  declaredLength: numberOrUndefined,
  declaredMesh: numberOrUndefined,
  declaredMeshSMP: numberOrUndefined,
  declaredMeshSMPStarboard: numberOrUndefined,
  declaredMeshStarboard: numberOrUndefined,
  declaredRingsDiameter: numberOrUndefined,
  declaredTeethSpacing: numberOrUndefined,
  declaredTraps: numberOrUndefined,
  gearCode: z.string(),
  gearInWater: booleanOrUndefined,
  gearMarkingIsCompliant: z.union([z.enum(MissionActionConstants.ControlCheck), z.undefined()]),
  gearName: z.string(),
  gearWasControlled: booleanOrUndefined,
  hasUncontrolledMesh: z.boolean(),
  hooksCount: numberOrUndefined,
  wireType: z.union([z.enum(MissionActionConstants.WireType), z.undefined()]),
  wireTypeStarboard: z.union([z.enum(MissionActionConstants.WireType), z.undefined()])
})
