import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { FieldGroup } from '../../../shared/FieldGroup'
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
    <>
      <StyledFieldGroup isInline>
        <FormikNumberInput
          isErrorMessageHidden
          label="Longueur déclarée"
          name={`gearOnboard[${index}].control.declaredLengthMeters`}
          readOnly={readOnly}
          unit="m"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Longueur mesurée"
          name={`gearOnboard[${index}].control.controlledLengthMeters`}
          readOnly={readOnly}
          unit="m"
        />
        <FormikNumberInput
          isErrorMessageHidden
          label="Nombre d'hameçons"
          name={`gearOnboard[${index}].control.declaredHooksCount`}
          readOnly={readOnly}
        />
      </StyledFieldGroup>
      {getGearControlError(typedError, index, 'control.declaredLengthMeters') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredLengthMeters')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.controlledLengthMeters') && (
        <FieldError>{getGearControlError(typedError, index, 'control.controlledLengthMeters')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.declaredHooksCount') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredHooksCount')}</FieldError>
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
