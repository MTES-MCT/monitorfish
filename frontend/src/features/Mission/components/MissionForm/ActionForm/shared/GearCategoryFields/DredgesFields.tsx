import { MissionAction } from '@features/Mission/missionAction.types'
import { FormikNumberInput } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { FieldGroup } from '../../../shared/FieldGroup'

type DredgesFieldsProps = Readonly<{
  gearOnboard: MissionAction.GearControl
  index: number
}>
export function DredgesFields({ gearOnboard, index }: DredgesFieldsProps) {
  return (
    <StyledFieldGroup isInline>
      <FormikNumberInput
        isErrorMessageHidden
        label="Diamètre anneaux decl."
        name={`gearOnboard[${index}].declaredRingsDiameter`}
      />
      <FormikNumberInput
        disabled={!gearOnboard.gearWasControlled || gearOnboard.hasUncontrolledMesh}
        isErrorMessageHidden
        isUndefinedWhenDisabled
        label="Diamètre anneaux mes."
        name={`gearOnboard[${index}].controlledRingsDiameter`}
      />
      <FormikNumberInput
        isErrorMessageHidden
        label="Écartement dents decl."
        name={`gearOnboard[${index}].declaredTeethSpacing`}
      />
      <FormikNumberInput
        disabled={!gearOnboard.gearWasControlled || gearOnboard.hasUncontrolledMesh}
        isErrorMessageHidden
        isUndefinedWhenDisabled
        label="Écartement dents mes."
        name={`gearOnboard[${index}].controlledTeethSpacing`}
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
