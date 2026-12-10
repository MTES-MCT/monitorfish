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
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Maillage mesuré"
          name={`gearOnboard[${index}].controlledMesh`}
          unit="mm"
        />
        <FormikNumberInput
          isErrorMessageHidden
          label="Longueur déclarée"
          name={`gearOnboard[${index}].declaredLength`}
          unit="mm"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Longueur mesurée"
          name={`gearOnboard[${index}].controlledLength`}
          unit="mm"
        />
      </StyledFieldGroup>
      {typedError && typedError[index]?.declaredMesh && <FieldError>{typedError[index]?.declaredMesh}</FieldError>}
      {typedError && typedError[index]?.controlledMesh && <FieldError>{typedError[index]?.controlledMesh}</FieldError>}
      {typedError && typedError[index]?.declaredLength && <FieldError>{typedError[index]?.declaredLength}</FieldError>}
      {typedError && typedError[index]?.controlledLength && (
        <FieldError>{typedError[index]?.controlledLength}</FieldError>
      )}
      <StyledFieldGroup isInline>
        <FormikNumberInput
          isErrorMessageHidden
          label="Hauteur de chute decl."
          name={`gearOnboard[${index}].declaredDropHeight`}
          unit="mm"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Hauteur de chute mes."
          name={`gearOnboard[${index}].controlledDropHeight`}
          unit="mm"
        />
      </StyledFieldGroup>
      {typedError && typedError[index]?.declaredDropHeight && (
        <FieldError>{typedError[index]?.declaredDropHeight}</FieldError>
      )}
      {typedError && typedError[index]?.controlledDropHeight && (
        <FieldError>{typedError[index]?.controlledDropHeight}</FieldError>
      )}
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
