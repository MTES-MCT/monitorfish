import { MissionAction } from '@features/Mission/missionAction.types'
import { FormikNumberInput } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { FieldGroup } from '../../../shared/FieldGroup'

import type { Gear } from 'domain/types/Gear'

type LinesFieldsProps = Readonly<{
  gear: Gear | undefined
  gearOnboard: MissionAction.GearControl
  index: number
}>
export function LinesFields({ gear, gearOnboard, index }: LinesFieldsProps) {
  return (
    <StyledFieldGroup isInline>
      <FormikNumberInput
        isErrorMessageHidden
        isRequired={!!gear?.isMeshRequiredForSegment}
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
