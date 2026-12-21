import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { FieldGroup } from '../../../shared/FieldGroup'
import { getGearControlError } from '../../../utils'

import type { Gear } from 'domain/types/Gear'
import type { PartialDeep } from 'type-fest'

type DredgesFieldsProps = Readonly<{
  gear: Gear | undefined
  gearOnboard: MissionAction.GearControl
  index: number
  readOnly?: boolean
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined
}>
export function DredgesFields({ gear, gearOnboard, index, readOnly = false, typedError }: DredgesFieldsProps) {
  return (
    <>
      <StyledFieldGroup isInline>
        <FormikNumberInput
          isErrorMessageHidden
          isRequired={!!gear?.isMeshRequiredForSegment}
          label="Diamètre anneaux decl."
          name={`gearOnboard[${index}].control.declaredRingsDiameterMillimeters`}
          readOnly={readOnly}
          unit="mm"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Diamètre anneaux mes."
          name={`gearOnboard[${index}].control.controlledRingsDiameterMillimeters`}
          readOnly={readOnly}
          unit="mm"
        />
        <FormikNumberInput
          isErrorMessageHidden
          label="Écartement dents decl."
          name={`gearOnboard[${index}].control.declaredTeethSpacingCentimeters`}
          readOnly={readOnly}
          unit="cm"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Écartement dents mes."
          name={`gearOnboard[${index}].control.controlledTeethSpacingCentimeters`}
          readOnly={readOnly}
          unit="cm"
        />
      </StyledFieldGroup>
      {getGearControlError(typedError, index, 'control.declaredRingsDiameterMillimeters') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredRingsDiameterMillimeters')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.controlledRingsDiameterMillimeters') && (
        <FieldError>{getGearControlError(typedError, index, 'control.controlledRingsDiameterMillimeters')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.declaredTeethSpacingCentimeters') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredTeethSpacingCentimeters')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.controlledTeethSpacingCentimeters') && (
        <FieldError>{getGearControlError(typedError, index, 'control.controlledTeethSpacingCentimeters')}</FieldError>
      )}

      <StyledFieldGroup isInline>
        <FormikNumberInput
          isErrorMessageHidden
          label="Nombre de bâtons"
          name={`gearOnboard[${index}].control.declaredBarsCount`}
          readOnly={readOnly}
        />
        <FormikNumberInput
          isErrorMessageHidden
          label="Nombre de dragues"
          name={`gearOnboard[${index}].control.declaredDredgesCount`}
          readOnly={readOnly}
        />
      </StyledFieldGroup>
      {getGearControlError(typedError, index, 'control.declaredDredgesCount') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredDredgesCount')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.declaredBarsCount') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredBarsCount')}</FieldError>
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
