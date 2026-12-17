import { useIsEISREnabled } from '@features/Mission/components/MissionForm/hooks/useIsEISREnabled'
import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput, FormikSelect, Label } from '@mtes-mct/monitor-ui'
import { useFormikContext } from 'formik'
import styled from 'styled-components'

import { FieldGroup } from '../../../shared/FieldGroup'
import { getGearControlError } from '../../../utils'

import type { MissionActionFormValues } from '../../../types'
import type { Gear } from 'domain/types/Gear'
import type { PartialDeep } from 'type-fest'

const WIRE_TYPE_OPTIONS = [
  { label: 'Simple', value: MissionAction.WireType.SINGLE },
  { label: 'Multiple', value: MissionAction.WireType.MANY }
]

type MeshFieldsProps = Readonly<{
  /** Path of the `control` object holding these fields (e.g. "control.port" / "control.starboard"). */
  basePath?: string
  gear: Gear | undefined
  gearOnboard: MissionAction.GearControl
  index: number
  /** Optional side label (e.g. "Bâbord" / "Tribord") rendered above the fields. */
  label?: string
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined
}>
export function MeshFields({ basePath = 'control', gear, gearOnboard, index, label, typedError }: MeshFieldsProps) {
  const { values } = useFormikContext<MissionActionFormValues>()
  const isEISREnabled = useIsEISREnabled(values.actionDatetimeUtc, values.isEISR)

  const hasWireFields = isEISREnabled

  const fieldName = (field: string) => `gearOnboard[${index}].${basePath}.${field}`
  const gearError = (field: string): string | undefined =>
    getGearControlError(typedError, index, `${basePath}.${field}`)

  return (
    <FieldGroup>
      {label && <Label>{label}</Label>}
      <StyledFieldGroup isInline>
        <FormikNumberInput
          isErrorMessageHidden
          isRequired={!!gear?.isMeshRequiredForSegment}
          label="Maillage déclaré"
          name={fieldName('declaredMeshMm')}
          unit="mm"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Maillage mesuré"
          name={fieldName('controlledMeshMm')}
          unit="mm"
        />
        <FormikNumberInput
          isErrorMessageHidden
          label="Maillage déclaré PMC"
          name={fieldName('declaredMeshSMPMm')}
          unit="mm"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Maillage mesuré PMC"
          name={fieldName('controlledMeshSMPMm')}
          unit="mm"
        />
      </StyledFieldGroup>
      {gearError('declaredMesh') && <FieldError>{gearError('declaredMesh')}</FieldError>}
      {gearError('controlledMesh') && <FieldError>{gearError('controlledMesh')}</FieldError>}
      {gearError('declaredMeshSMP') && <FieldError>{gearError('declaredMeshSMP')}</FieldError>}
      {gearError('controlledMeshSMP') && <FieldError>{gearError('controlledMeshSMP')}</FieldError>}

      {hasWireFields && (
        <StyledFieldGroup isInline>
          <FormikNumberInput
            disabled={gearOnboard.gearWasControlled === false}
            isErrorMessageHidden
            isUndefinedWhenDisabled
            label="Epaisseur moy. de fil"
            name={fieldName('declaredAverageWireThicknessMm')}
            unit="mm"
          />
          <FormikSelect
            disabled={gearOnboard.gearWasControlled === false}
            isErrorMessageHidden
            isUndefinedWhenDisabled
            label="Type de fil"
            name={fieldName('declaredWireType')}
            options={WIRE_TYPE_OPTIONS}
          />
        </StyledFieldGroup>
      )}
      {hasWireFields && gearError('averageWireThickness') && (
        <FieldError>{gearError('averageWireThickness')}</FieldError>
      )}
      {hasWireFields && gearError('wireType') && <FieldError>{gearError('wireType')}</FieldError>}
    </FieldGroup>
  )
}

const StyledFieldGroup = styled(FieldGroup)`
  justify-content: flex-start;
  margin-top: 8px !important;

  > .Field-NumberInput {
    margin-top: 0px !important;
    margin-right: 16px;

    > input {
      width: 150px;
    }
  }

  > .Field-Select {
    margin-top: 0px !important;
  }

  > div:last-child {
    margin-bottom: 0;
    width: 150px;
  }
`
