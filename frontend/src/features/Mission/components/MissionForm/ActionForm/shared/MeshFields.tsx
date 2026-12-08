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
  /** Optional side label (e.g. "Bâbord" / "Tribord") rendered above the fields. */
  label?: string
  /** Optional suffix appended to each field name for the extra side (e.g. "Starboard"). */
  nameSuffix?: string
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined
}>
export function MeshFields({
  gear,
  gearOnboard,
  hasMeshFields,
  hasWireFields,
  index,
  label,
  nameSuffix = '',
  typedError
}: MeshFieldsProps) {
  const fieldName = (field: string) => `gearOnboard[${index}].${field}${nameSuffix}`

  return (
    <>
      {label && <SideLabel>{label}</SideLabel>}
      {hasMeshFields && (
        <StyledFieldGroup isInline>
          <FormikNumberInput
            isErrorMessageHidden
            isRequired={!!gear?.isMeshRequiredForSegment}
            label="Maillage déclaré"
            name={fieldName('declaredMesh')}
            unit="mm"
          />
          <FormikNumberInput
            disabled={!gearOnboard.gearWasControlled || gearOnboard.hasUncontrolledMesh}
            isErrorMessageHidden
            isUndefinedWhenDisabled
            label="Maillage mesuré"
            name={fieldName('controlledMesh')}
            unit="mm"
          />
          <FormikNumberInput
            isErrorMessageHidden
            label="Maillage déclaré PMC"
            name={fieldName('declaredMeshSMP')}
            unit="mm"
          />
          <FormikNumberInput
            disabled={!gearOnboard.gearWasControlled || gearOnboard.hasUncontrolledMesh}
            isErrorMessageHidden
            isUndefinedWhenDisabled
            label="Maillage mesuré PMC"
            name={fieldName('controlledMeshSMP')}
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
            name={fieldName('averageWireThickness')}
            unit="mm"
          />
          <FormikSelect
            disabled={gearOnboard.gearWasControlled === false}
            isErrorMessageHidden
            isUndefinedWhenDisabled
            label="Type de fil"
            name={fieldName('wireType')}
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

const SideLabel = styled.p`
  color: ${p => p.theme.color.slateGray};
  font-size: 13px;
  font-weight: 700;
  margin: 16px 0 0;
`
