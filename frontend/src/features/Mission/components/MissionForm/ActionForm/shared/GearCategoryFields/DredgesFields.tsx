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
          name={`gearOnboard[${index}].control.declaredRingsDiameter`}
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Diamètre anneaux mes."
          name={`gearOnboard[${index}].control.controlledRingsDiameter`}
        />
        <FormikNumberInput
          isErrorMessageHidden
          label="Écartement dents decl."
          name={`gearOnboard[${index}].control.declaredTeethSpacing`}
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Écartement dents mes."
          name={`gearOnboard[${index}].control.controlledTeethSpacing`}
        />
      </StyledFieldGroup>
      {getGearControlError(typedError, index, 'control.declaredRingsDiameter') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredRingsDiameter')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.controlledRingsDiameter') && (
        <FieldError>{getGearControlError(typedError, index, 'control.controlledRingsDiameter')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.declaredTeethSpacing') && (
        <FieldError>{getGearControlError(typedError, index, 'control.declaredTeethSpacing')}</FieldError>
      )}
      {getGearControlError(typedError, index, 'control.controlledTeethSpacing') && (
        <FieldError>{getGearControlError(typedError, index, 'control.controlledTeethSpacing')}</FieldError>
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
