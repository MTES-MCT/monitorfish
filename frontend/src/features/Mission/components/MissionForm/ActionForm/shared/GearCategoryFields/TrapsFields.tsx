import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { FieldGroup } from '../../../shared/FieldGroup'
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
    <>
      <StyledFieldGroup isInline>
        <FormikNumberInput
          isErrorMessageHidden
          label="Nb de casiers déclarés"
          name={`gearOnboard[${index}].control.declaredTrapsCount`}
          readOnly={readOnly}
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Nb de casiers contrôlés"
          name={`gearOnboard[${index}].control.controlledTrapsCount`}
          readOnly={readOnly}
        />
      </StyledFieldGroup>
      {getGearControlError(typedError, index, 'control.declaredTrapsCount') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredTrapsCount')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.controlledTrapsCount') && (
        <FieldError>{getGearControlError(typedError, index, 'control.controlledTrapsCount')}</FieldError>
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
