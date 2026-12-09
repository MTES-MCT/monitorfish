import { MissionAction } from '@features/Mission/missionAction.types'
import { FormikNumberInput } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { FieldGroup } from '../../../shared/FieldGroup'

type TrapsFieldsProps = Readonly<{
  gearOnboard: MissionAction.GearControl
  index: number
}>
export function TrapsFields({ gearOnboard, index }: TrapsFieldsProps) {
  return (
    <StyledFieldGroup isInline>
      <FormikNumberInput
        isErrorMessageHidden
        label="Nb de casiers déclarés"
        name={`gearOnboard[${index}].declaredTraps`}
      />
      <FormikNumberInput
        disabled={!gearOnboard.gearWasControlled || gearOnboard.hasUncontrolledMesh}
        isErrorMessageHidden
        isUndefinedWhenDisabled
        label="Nb de casiers contrôlés"
        name={`gearOnboard[${index}].controlledTraps`}
      />
    </StyledFieldGroup>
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
