import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { FieldGroup } from '../../../shared/FieldGroup'

import type { PartialDeep } from 'type-fest'

type TrapsFieldsProps = Readonly<{
  gearOnboard: MissionAction.GearControl
  index: number
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined
}>
export function TrapsFields({ gearOnboard, index, typedError }: TrapsFieldsProps) {
  return (
    <>
      <StyledFieldGroup isInline>
        <FormikNumberInput
          isErrorMessageHidden
          label="Nb de casiers déclarés"
          name={`gearOnboard[${index}].declaredTraps`}
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Nb de casiers contrôlés"
          name={`gearOnboard[${index}].controlledTraps`}
        />
      </StyledFieldGroup>
      {typedError && typedError[index]?.declaredTraps && <FieldError>{typedError[index]?.declaredTraps}</FieldError>}
      {typedError && typedError[index]?.controlledTraps && (
        <FieldError>{typedError[index]?.controlledTraps}</FieldError>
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
