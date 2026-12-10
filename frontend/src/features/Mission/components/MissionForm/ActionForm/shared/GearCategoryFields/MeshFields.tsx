import { useIsEISREnabled } from '@features/Mission/components/MissionForm/hooks/useIsEISREnabled'
import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput, FormikSelect, Label } from '@mtes-mct/monitor-ui'
import { useFormikContext } from 'formik'
import styled from 'styled-components'

import { FieldGroup } from '../../../shared/FieldGroup'
import { hasGearMesh } from '../../../utils'

import type { MissionActionFormValues } from '../../../types'
import type { Gear } from 'domain/types/Gear'
import type { PartialDeep } from 'type-fest'

const WIRE_TYPE_OPTIONS = [
  { label: 'Simple', value: MissionAction.WireType.SINGLE },
  { label: 'Multiple', value: MissionAction.WireType.MANY }
]

const WIRE_FIELDS_GEAR_CATEGORIES = new Set(['Chaluts', 'Sennes traînantes'])

type MeshFieldsProps = Readonly<{
  gear: Gear | undefined
  gearOnboard: MissionAction.GearControl
  index: number
  /** Optional side label (e.g. "Bâbord" / "Tribord") rendered above the fields. */
  label?: string
  /** Optional suffix appended to each field name for the extra side (e.g. "Starboard"). */
  nameSuffix?: string
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined
}>
export function MeshFields({ gear, gearOnboard, index, label, nameSuffix = '', typedError }: MeshFieldsProps) {
  const { values } = useFormikContext<MissionActionFormValues>()
  const isEISREnabled = useIsEISREnabled(values.actionDatetimeUtc, values.isEISR)

  const gearCategory = gear?.category
  const hasMeshFields = hasGearMesh(gearOnboard.gearCode, gearCategory)
  const hasWireFields = isEISREnabled && WIRE_FIELDS_GEAR_CATEGORIES.has(gearCategory ?? '')

  const fieldName = (field: string) => `gearOnboard[${index}].${field}${nameSuffix}`
  const gearError = (field: string): string | undefined => {
    const error = (typedError?.[index] ?? {}) as Record<string, unknown>
    const value = error[`${field}${nameSuffix}`]

    return typeof value === 'string' ? value : undefined
  }

  return (
    <FieldGroup>
      {label && <Label>{label}</Label>}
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
      {hasMeshFields && gearError('declaredMesh') && <FieldError>{gearError('declaredMesh')}</FieldError>}
      {hasMeshFields && gearError('controlledMesh') && <FieldError>{gearError('controlledMesh')}</FieldError>}
      {hasMeshFields && gearError('declaredMeshSMP') && <FieldError>{gearError('declaredMeshSMP')}</FieldError>}
      {hasMeshFields && gearError('controlledMeshSMP') && <FieldError>{gearError('controlledMeshSMP')}</FieldError>}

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
