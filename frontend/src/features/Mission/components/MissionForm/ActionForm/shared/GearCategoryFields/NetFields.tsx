import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { FieldGroup } from '../../../shared/FieldGroup'
import { getGearControlError } from '../../../utils'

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
          name={`gearOnboard[${index}].control.declaredMeshMm`}
          unit="mm"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Maillage mesuré"
          name={`gearOnboard[${index}].control.controlledMeshMm`}
          unit="mm"
        />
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
      </StyledFieldGroup>
      {getGearControlError(typedError, index, 'control.declaredMesh') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredMesh')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.controlledMesh') && (
        <FieldError>{getGearControlError(typedError, index, 'control.controlledMesh')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.declaredLength') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredLength')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.controlledLength') && (
        <FieldError>{getGearControlError(typedError, index, 'control.controlledLength')}</FieldError>
      )}
      <StyledFieldGroup isInline>
        <FormikNumberInput
          isErrorMessageHidden
          label="Hauteur de chute decl."
          name={`gearOnboard[${index}].control.declaredDropHeightM`}
          unit="m"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Hauteur de chute mes."
          name={`gearOnboard[${index}].control.controlledDropHeightM`}
          unit="m"
        />
      </StyledFieldGroup>
      {getGearControlError(typedError, index, 'control.declaredDropHeight') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredDropHeight')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.controlledDropHeight') && (
        <FieldError>{getGearControlError(typedError, index, 'control.controlledDropHeight')}</FieldError>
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
