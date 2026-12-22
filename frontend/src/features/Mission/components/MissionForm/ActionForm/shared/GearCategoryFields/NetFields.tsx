import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput } from '@mtes-mct/monitor-ui'

import { GearCategoryFieldGroup, GearCategoryFieldRow, GearCategoryFields } from './GearCategoryFieldGroup'
import { getGearControlError } from '../../../utils'

import type { Gear } from 'domain/types/Gear'
import type { PartialDeep } from 'type-fest'

type NetFieldsProps = Readonly<{
  gear: Gear | undefined
  gearOnboard: MissionAction.GearControl
  index: number
  readOnly?: boolean
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined
}>
export function NetFields({ gear, gearOnboard, index, readOnly = false, typedError }: NetFieldsProps) {
  return (
    <GearCategoryFields>
      <GearCategoryFieldRow>
        <GearCategoryFieldGroup>
          <FormikNumberInput
            areArrowsHidden
            isErrorMessageHidden
            isRequired={!!gear?.isMeshRequiredForSegment}
            label="Maillage déclaré"
            name={`gearOnboard[${index}].control.declaredMeshMillimeters`}
            readOnly={readOnly}
            unit="mm"
          />
          <FormikNumberInput
            areArrowsHidden
            disabled={!gearOnboard.gearWasControlled}
            isErrorMessageHidden
            isUndefinedWhenDisabled
            label="Maillage mesuré"
            name={`gearOnboard[${index}].control.controlledMeshMillimeters`}
            readOnly={readOnly}
            unit="mm"
          />
          <FormikNumberInput
            areArrowsHidden
            isErrorMessageHidden
            label="Longueur déclarée"
            name={`gearOnboard[${index}].control.declaredLengthMeters`}
            readOnly={readOnly}
            unit="m"
          />
          <FormikNumberInput
            areArrowsHidden
            disabled={!gearOnboard.gearWasControlled}
            isErrorMessageHidden
            isUndefinedWhenDisabled
            label="Longueur mesurée"
            name={`gearOnboard[${index}].control.controlledLengthMeters`}
            readOnly={readOnly}
            unit="m"
          />
        </GearCategoryFieldGroup>
        {getGearControlError(typedError, index, 'control.declaredMeshMillimeters') && (
          <FieldError>{getGearControlError(typedError, index, 'control.declaredMeshMillimeters')}</FieldError>
        )}
        {getGearControlError(typedError, index, 'control.controlledMeshMillimeters') && (
          <FieldError>{getGearControlError(typedError, index, 'control.controlledMeshMillimeters')}</FieldError>
        )}
        {getGearControlError(typedError, index, 'control.declaredLengthMeters') && (
          <FieldError>{getGearControlError(typedError, index, 'control.declaredLengthMeters')}</FieldError>
        )}
        {getGearControlError(typedError, index, 'control.controlledLengthMeters') && (
          <FieldError>{getGearControlError(typedError, index, 'control.controlledLengthMeters')}</FieldError>
        )}
      </GearCategoryFieldRow>

      <GearCategoryFieldRow>
        <GearCategoryFieldGroup>
          <FormikNumberInput
            areArrowsHidden
            isErrorMessageHidden
            label="Hauteur de chute decl."
            name={`gearOnboard[${index}].control.declaredDropHeightMeters`}
            readOnly={readOnly}
            unit="m"
          />
          <FormikNumberInput
            areArrowsHidden
            disabled={!gearOnboard.gearWasControlled}
            isErrorMessageHidden
            isUndefinedWhenDisabled
            label="Hauteur de chute mes."
            name={`gearOnboard[${index}].control.controlledDropHeightMeters`}
            readOnly={readOnly}
            unit="m"
          />
        </GearCategoryFieldGroup>
        {getGearControlError(typedError, index, 'control.declaredDropHeightMeters') && (
          <FieldError>{getGearControlError(typedError, index, 'control.declaredDropHeightMeters')}</FieldError>
        )}
        {getGearControlError(typedError, index, 'control.controlledDropHeightMeters') && (
          <FieldError>{getGearControlError(typedError, index, 'control.controlledDropHeightMeters')}</FieldError>
        )}
      </GearCategoryFieldRow>
    </GearCategoryFields>
  )
}
