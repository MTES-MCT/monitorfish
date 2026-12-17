import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { FieldGroup } from '../../../shared/FieldGroup'
import { getGearControlError } from '../../../utils'

import type { PartialDeep } from 'type-fest'

type DredgesFieldsProps = Readonly<{
  gearOnboard: MissionAction.GearControl
  index: number
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined
}>
export function DredgesFields({ gearOnboard, index, typedError }: DredgesFieldsProps) {
  return (
    <>
      <StyledFieldGroup isInline>
        <FormikNumberInput
          // isRequired={!!gear?.isMeshRequiredForSegment} TODO: check if this should be set, also check where the previous mesh fieds map
          isErrorMessageHidden
          label="Diamètre anneaux decl."
          name={`gearOnboard[${index}].control.declaredRingsDiameterMm`}
          unit="mm"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Diamètre anneaux mes."
          name={`gearOnboard[${index}].control.controlledRingsDiameterMm`}
          unit="mm"
        />
        <FormikNumberInput
          isErrorMessageHidden
          label="Écartement dents decl."
          name={`gearOnboard[${index}].control.declaredTeethSpacingCm`}
          unit="cm"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Écartement dents mes."
          name={`gearOnboard[${index}].control.controlledTeethSpacingCm`}
          unit="cm"
        />
      </StyledFieldGroup>
      {getGearControlError(typedError, index, 'control.declaredRingsDiameterMm') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredRingsDiameterMm')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.controlledRingsDiameterMm') && (
        <FieldError>{getGearControlError(typedError, index, 'control.controlledRingsDiameterMm')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.declaredTeethSpacingCm') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredTeethSpacingCm')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.controlledTeethSpacingCm') && (
        <FieldError>{getGearControlError(typedError, index, 'control.controlledTeethSpacingCm')}</FieldError>
      )}

      <StyledFieldGroup isInline>
        <FormikNumberInput
          isErrorMessageHidden
          label="Nombre de bâtons"
          name={`gearOnboard[${index}].control.declaredGaffsCount`}
        />
        <FormikNumberInput
          isErrorMessageHidden
          label="Nombre de dragues"
          name={`gearOnboard[${index}].control.declaredDredgesCount`}
        />
      </StyledFieldGroup>
      {getGearControlError(typedError, index, 'control.declaredDredgesCount') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredDredgesCount')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.declaredGaffsCount') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredGaffsCount')}</FieldError>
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
