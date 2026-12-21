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
  readOnly?: boolean
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined
}>
export function MeshFields({
  basePath = 'control',
  gear,
  gearOnboard,
  index,
  label,
  readOnly = false,
  typedError
}: MeshFieldsProps) {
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
          name={fieldName('declaredMeshMillimeters')}
          readOnly={readOnly}
          unit="mm"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Maillage mesuré"
          name={fieldName('controlledMeshMillimeters')}
          readOnly={readOnly}
          unit="mm"
        />
        <FormikNumberInput
          isErrorMessageHidden
          label="Maillage déclaré PMC"
          name={fieldName('declaredMeshSquareMeshPanelMillimeters')}
          readOnly={readOnly}
          unit="mm"
        />
        <FormikNumberInput
          disabled={!gearOnboard.gearWasControlled}
          isErrorMessageHidden
          isUndefinedWhenDisabled
          label="Maillage mesuré PMC"
          name={fieldName('controlledMeshSquareMeshPanelMillimeters')}
          readOnly={readOnly}
          unit="mm"
        />
      </StyledFieldGroup>
      {gearError('declaredMeshMillimeters') && <FieldError>{gearError('declaredMeshMillimeters')}</FieldError>}
      {gearError('controlledMeshMillimeters') && <FieldError>{gearError('controlledMeshMillimeters')}</FieldError>}
      {gearError('declaredMeshSquareMeshPanelMillimeters') && (
        <FieldError>{gearError('declaredMeshSquareMeshPanelMillimeters')}</FieldError>
      )}
      {gearError('controlledMeshSquareMeshPanelMillimeters') && (
        <FieldError>{gearError('controlledMeshSquareMeshPanelMillimeters')}</FieldError>
      )}

      {hasWireFields && (
        <StyledFieldGroup isInline>
          <FormikNumberInput
            isErrorMessageHidden
            label="Epaisseur moy. de fil"
            name={fieldName('declaredAverageWireThicknessMillimeters')}
            readOnly={readOnly}
            unit="mm"
          />
          <FormikSelect
            isErrorMessageHidden
            label="Type de fil"
            name={fieldName('declaredWireType')}
            options={WIRE_TYPE_OPTIONS}
            readOnly={readOnly}
          />
        </StyledFieldGroup>
      )}
      {hasWireFields && gearError('declaredAverageWireThicknessMillimeters') && (
        <FieldError>{gearError('declaredAverageWireThicknessMillimeters')}</FieldError>
      )}
      {hasWireFields && gearError('declaredWireType') && <FieldError>{gearError('declaredWireType')}</FieldError>}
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
