import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { FieldGroup } from '../../../shared/FieldGroup'
import { getGearControlError } from '../../../utils'

import type { PartialDeep } from 'type-fest'

type LinesFieldsProps = Readonly<{
  gearOnboard: MissionAction.GearControl
  index: number
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined
}>
export function LinesFields({ gearOnboard, index, typedError }: LinesFieldsProps) {
  return (
    <>
      <StyledFieldGroup isInline>
        <FormikNumberInput
          isErrorMessageHidden
          label="Longueur déclarée"
          name={`gearOnboard[${index}].control.declaredLengthM`}
          unit="m"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Longueur mesurée"
          name={`gearOnboard[${index}].control.controlledLengthM`}
          unit="m"
        />
        <FormikNumberInput
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Nombre d'hameçons"
          name={`gearOnboard[${index}].control.declaredHooksCount`}
        />
      </StyledFieldGroup>
      {getGearControlError(typedError, index, 'control.declaredLength') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredLength')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.controlledLength') && (
        <FieldError>{getGearControlError(typedError, index, 'control.controlledLength')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.hooksCount') && (
        <FieldError>{getGearControlError(typedError, index, 'control.hooksCount')}</FieldError>
      )}
    </>
  )
}

const StyledFieldGroup = styled(FieldGroup)`
  justify-content: flex-start;
  margin-top: 8px !important;

  > .Field-NumberInput {
    margin-right: 16px;

    > input {
      width: 150px;
    }
  }

  > div:last-child {
    margin-bottom: 0;
    width: 150px;
  }
`
