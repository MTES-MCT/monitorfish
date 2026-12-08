import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { FieldGroup } from '../../../shared/FieldGroup'

import type { Gear } from 'domain/types/Gear'
import type { PartialDeep } from 'type-fest'

type NetFieldsProps = Readonly<{
  gear: Gear | undefined
  gearOnboard: MissionAction.GearControl
  index: number
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined
}>
export function NetFields({ gear, gearOnboard, index, typedError }: NetFieldsProps) {
  return (
    <FieldGroup>
      <StyledFieldGroup isInline>
        <FormikNumberInput
          isErrorMessageHidden
          isRequired={!!gear?.isMeshRequiredForSegment}
          label="Maillage déclaré"
          name={`gearOnboard[${index}].declaredMesh`}
          unit="mm"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled || gearOnboard.hasUncontrolledMesh}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Maillage mesuré"
          name={`gearOnboard[${index}].controlledMesh`}
          unit="mm"
        />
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
      </StyledFieldGroup>
      {typedError && typedError[index]?.declaredMesh && <FieldError>{typedError[index]?.declaredMesh}</FieldError>}
      {typedError && typedError[index]?.controlledMesh && <FieldError>{typedError[index]?.controlledMesh}</FieldError>}
      <StyledFieldGroup isInline>
        <FormikNumberInput
          isErrorMessageHidden
          isRequired={!!gear?.isMeshRequiredForSegment}
          label="Hauteur de chute declarée"
          name={`gearOnboard[${index}].declaredDropHeight`}
          unit="mm"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled || gearOnboard.hasUncontrolledMesh}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Hauteur de chute mesurée"
          name={`gearOnboard[${index}].controlledDropHeight`}
          unit="mm"
        />
      </StyledFieldGroup>
    </FieldGroup>
  )
}

const StyledFieldGroup = styled(FieldGroup)`
  justify-content: flex-start;
  margin-top: 0px !important;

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
