import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput } from '@mtes-mct/monitor-ui'

import { GearCategoryFieldGroup, GearCategoryFieldRow, GearCategoryFields } from './GearCategoryFieldGroup'
import { getGearControlError } from '../../../utils'

import type { PartialDeep } from 'type-fest'

type LinesFieldsProps = Readonly<{
  gearOnboard: MissionAction.GearControl
  index: number
  readOnly?: boolean
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined
}>
export function LinesFields({ gearOnboard, index, readOnly = false, typedError }: LinesFieldsProps) {
  return (
    <GearCategoryFields>
      <GearCategoryFieldRow>
        <GearCategoryFieldGroup>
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
          <FormikNumberInput
            areArrowsHidden
            isErrorMessageHidden
            label="Nombre d'hameçons"
            name={`gearOnboard[${index}].control.declaredHooksCount`}
            readOnly={readOnly}
          />
        </GearCategoryFieldGroup>
        {getGearControlError(typedError, index, 'control.declaredLengthMeters') && (
          <FieldError>{getGearControlError(typedError, index, 'control.declaredLengthMeters')}</FieldError>
        )}
        {getGearControlError(typedError, index, 'control.controlledLengthMeters') && (
          <FieldError>{getGearControlError(typedError, index, 'control.controlledLengthMeters')}</FieldError>
        )}
        {getGearControlError(typedError, index, 'control.declaredHooksCount') && (
          <FieldError>{getGearControlError(typedError, index, 'control.declaredHooksCount')}</FieldError>
        )}
      </GearCategoryFieldRow>
    </GearCategoryFields>
  )
}
