import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput, FormikSelect } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { FieldGroup } from '../../shared/FieldGroup'

import type { Gear } from 'domain/types/Gear'
import type { PartialDeep } from 'type-fest'

const WIRE_TYPE_OPTIONS = [
  { label: 'Simple', value: MissionAction.WireType.SINGLE },
  { label: 'Multiple', value: MissionAction.WireType.MANY }
]

type MeshFieldsProps = Readonly<{
  gear: Gear | undefined
  gearOnboard: MissionAction.GearControl
  hasMeshFields: boolean
  hasWireFields: boolean
  index: number
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined
}>
export function MeshFields({ gear, gearOnboard, hasMeshFields, hasWireFields, index, typedError }: MeshFieldsProps) {
  return (
    <>
      {hasMeshFields && (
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
            label="Maillage déclaré PMC"
            name={`gearOnboard[${index}].declaredMeshSMP`}
            unit="mm"
          />
          <FormikNumberInput
            disabled={!gearOnboard.gearWasControlled || gearOnboard.hasUncontrolledMesh}
            isErrorMessageHidden
            isUndefinedWhenDisabled
            label="Maillage mesuré PMC"
            name={`gearOnboard[${index}].controlledMeshSMP`}
            unit="mm"
          />
        </StyledFieldGroup>
      )}
      {hasMeshFields && typedError && typedError[index]?.declaredMesh && (
        <FieldError>{typedError[index]?.declaredMesh}</FieldError>
      )}
      {hasMeshFields && typedError && typedError[index]?.controlledMesh && (
        <FieldError>{typedError[index]?.controlledMesh}</FieldError>
      )}

      {hasWireFields && (
        <StyledFieldGroup isInline>
          <FormikNumberInput
            disabled={gearOnboard.gearWasControlled === false}
            isErrorMessageHidden
            isUndefinedWhenDisabled
            label="Epaisseur moy. de fil"
            name={`gearOnboard[${index}].averageWireThickness`}
            unit="mm"
          />
          <FormikSelect
            disabled={gearOnboard.gearWasControlled === false}
            isErrorMessageHidden
            isUndefinedWhenDisabled
            label="Type de fil"
            name={`gearOnboard[${index}].wireType`}
            options={WIRE_TYPE_OPTIONS}
          />
        </StyledFieldGroup>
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
