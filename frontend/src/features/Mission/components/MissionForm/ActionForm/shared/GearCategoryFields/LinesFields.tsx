import { MissionAction } from '@features/Mission/missionAction.types'
import { FormikNumberInput } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { FieldGroup } from '../../../shared/FieldGroup'

type LinesFieldsProps = Readonly<{
  gearOnboard: MissionAction.GearControl
  index: number
}>
export function LinesFields({ gearOnboard, index }: LinesFieldsProps) {
  return (
    <StyledFieldGroup isInline>
      <FormikNumberInput
        isErrorMessageHidden
        label="Longueur déclarée"
        name={`gearOnboard[${index}].declaredLength`}
        unit="mm"
      />
      <FormikNumberInput
        disabled={!gearOnboard.gearWasControlled || gearOnboard.hasUncontrolledMesh}
        isErrorMessageHidden
        isUndefinedWhenDisabled
        label="Longueur mesurée"
        name={`gearOnboard[${index}].controlledLength`}
        unit="mm"
      />
      <FormikNumberInput
        disabled={!gearOnboard.gearWasControlled || gearOnboard.hasUncontrolledMesh}
        isErrorMessageHidden
        isUndefinedWhenDisabled
        label="Nombre d'hameçons"
        name={`gearOnboard[${index}].hooksCount`}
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
