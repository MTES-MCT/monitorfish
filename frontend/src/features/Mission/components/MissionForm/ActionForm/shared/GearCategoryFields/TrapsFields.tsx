import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput } from '@mtes-mct/monitor-ui'

import { GearCategoryFieldGroup, GearCategoryFieldRow, GearCategoryFields } from './GearCategoryFieldGroup'
import { getGearControlError } from '../../../utils'

import type { PartialDeep } from 'type-fest'

type TrapsFieldsProps = Readonly<{
  gearOnboard: MissionAction.GearControl
  index: number
  readOnly?: boolean
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined
}>
export function TrapsFields({ gearOnboard, index, readOnly = false, typedError }: TrapsFieldsProps) {
  return (
    <GearCategoryFields>
      <GearCategoryFieldRow>
        <GearCategoryFieldGroup>
          <FormikNumberInput
            areArrowsHidden
            isErrorMessageHidden
            label="Nb de casiers déclarés"
            name={`gearOnboard[${index}].control.declaredTrapsCount`}
            readOnly={readOnly}
          />
          <FormikNumberInput
            areArrowsHidden
            disabled={!gearOnboard.gearWasControlled}
            isErrorMessageHidden
            isUndefinedWhenDisabled
            label="Nb de casiers contrôlés"
            name={`gearOnboard[${index}].control.controlledTrapsCount`}
            readOnly={readOnly}
          />
        </GearCategoryFieldGroup>
        {getGearControlError(typedError, index, 'control.declaredTrapsCount') && (
          <FieldError>{getGearControlError(typedError, index, 'control.declaredTrapsCount')}</FieldError>
        )}
        {getGearControlError(typedError, index, 'control.controlledTrapsCount') && (
          <FieldError>{getGearControlError(typedError, index, 'control.controlledTrapsCount')}</FieldError>
        )}
      </GearCategoryFieldRow>
    </GearCategoryFields>
  )
}
