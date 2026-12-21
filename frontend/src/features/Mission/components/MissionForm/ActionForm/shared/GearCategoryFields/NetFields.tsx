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
  readOnly?: boolean
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined
}>
export function NetFields({ gear, gearOnboard, index, readOnly = false, typedError }: NetFieldsProps) {
  return (
    <FieldGroup>
      <StyledFieldGroup isInline>
        <FormikNumberInput
          isErrorMessageHidden
          isRequired={!!gear?.isMeshRequiredForSegment}
          label="Maillage déclaré"
          name={`gearOnboard[${index}].control.declaredMeshMillimeters`}
          readOnly={readOnly}
          unit="mm"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Maillage mesuré"
          name={`gearOnboard[${index}].control.controlledMeshMillimeters`}
          readOnly={readOnly}
          unit="mm"
        />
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
      </StyledFieldGroup>
      {getGearControlError(typedError, index, 'control.declaredMeshMillimeters') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredMeshMillimeters')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.controlledMeshMillimeters') && (
        <FieldError>{getGearControlError(typedError, index, 'control.controlledMeshMillimeters')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.declaredLengthMeters') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredLengthMeters')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.controlledLengthMeters') && (
        <FieldError>{getGearControlError(typedError, index, 'control.controlledLengthMeters')}</FieldError>
      )}
      <StyledFieldGroup isInline>
        <FormikNumberInput
          isErrorMessageHidden
          label="Hauteur de chute decl."
          name={`gearOnboard[${index}].control.declaredDropHeightMeters`}
          readOnly={readOnly}
          unit="m"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Hauteur de chute mes."
          name={`gearOnboard[${index}].control.controlledDropHeightMeters`}
          readOnly={readOnly}
          unit="m"
        />
      </StyledFieldGroup>
      {getGearControlError(typedError, index, 'control.declaredDropHeightMeters') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredDropHeightMeters')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.controlledDropHeightMeters') && (
        <FieldError>{getGearControlError(typedError, index, 'control.controlledDropHeightMeters')}</FieldError>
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
