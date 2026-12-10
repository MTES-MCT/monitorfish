import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { FieldGroup } from '../../../shared/FieldGroup'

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
          isErrorMessageHidden
          label="Diamètre anneaux decl."
          name={`gearOnboard[${index}].declaredRingsDiameter`}
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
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
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Écartement dents mes."
          name={`gearOnboard[${index}].controlledTeethSpacing`}
        />
      </StyledFieldGroup>
      {typedError && typedError[index]?.declaredRingsDiameter && (
        <FieldError>{typedError[index]?.declaredRingsDiameter}</FieldError>
      )}
      {typedError && typedError[index]?.controlledRingsDiameter && (
        <FieldError>{typedError[index]?.controlledRingsDiameter}</FieldError>
      )}
      {typedError && typedError[index]?.declaredTeethSpacing && (
        <FieldError>{typedError[index]?.declaredTeethSpacing}</FieldError>
      )}
      {typedError && typedError[index]?.controlledTeethSpacing && (
        <FieldError>{typedError[index]?.controlledTeethSpacing}</FieldError>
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
