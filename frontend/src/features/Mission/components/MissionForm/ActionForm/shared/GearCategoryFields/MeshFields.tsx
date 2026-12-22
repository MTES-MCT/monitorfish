import { useIsEISREnabled } from '@features/Mission/components/MissionForm/hooks/useIsEISREnabled'
import { MissionAction } from '@features/Mission/missionAction.types'
import { FieldError, FormikNumberInput, FormikSelect, Label } from '@mtes-mct/monitor-ui'
import { useFormikContext } from 'formik'

import { GearCategoryFieldGroup, GearCategoryFieldRow, GearCategoryFields } from './GearCategoryFieldGroup'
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
    <GearCategoryFields>
      {label && <Label>{label}</Label>}
      <GearCategoryFieldRow>
        <GearCategoryFieldGroup>
          <FormikNumberInput
            areArrowsHidden
            isErrorMessageHidden
            isRequired={!!gear?.isMeshRequiredForSegment}
            label="Maillage déclaré"
            name={fieldName('declaredMeshMillimeters')}
            readOnly={readOnly}
            unit="mm"
          />
          <FormikNumberInput
            areArrowsHidden
            disabled={!gearOnboard.gearWasControlled}
            isErrorMessageHidden
            isUndefinedWhenDisabled
            label="Maillage mesuré"
            name={fieldName('controlledMeshMillimeters')}
            readOnly={readOnly}
            unit="mm"
          />
          <FormikNumberInput
            areArrowsHidden
            isErrorMessageHidden
            label="Maillage déclaré PMC"
            name={fieldName('declaredMeshSquareMeshPanelMillimeters')}
            readOnly={readOnly}
            unit="mm"
          />
          <FormikNumberInput
            areArrowsHidden
            disabled={!gearOnboard.gearWasControlled}
            isErrorMessageHidden
            isUndefinedWhenDisabled
            label="Maillage mesuré PMC"
            name={fieldName('controlledMeshSquareMeshPanelMillimeters')}
            readOnly={readOnly}
            unit="mm"
          />
        </GearCategoryFieldGroup>
        {gearError('declaredMeshMillimeters') && <FieldError>{gearError('declaredMeshMillimeters')}</FieldError>}
        {gearError('controlledMeshMillimeters') && <FieldError>{gearError('controlledMeshMillimeters')}</FieldError>}
        {gearError('declaredMeshSquareMeshPanelMillimeters') && (
          <FieldError>{gearError('declaredMeshSquareMeshPanelMillimeters')}</FieldError>
        )}
        {gearError('controlledMeshSquareMeshPanelMillimeters') && (
          <FieldError>{gearError('controlledMeshSquareMeshPanelMillimeters')}</FieldError>
        )}
      </GearCategoryFieldRow>

      {hasWireFields && (
        <GearCategoryFieldRow>
          <GearCategoryFieldGroup>
            <FormikNumberInput
              areArrowsHidden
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
          </GearCategoryFieldGroup>
          {gearError('declaredAverageWireThicknessMillimeters') && (
            <FieldError>{gearError('declaredAverageWireThicknessMillimeters')}</FieldError>
          )}
          {gearError('declaredWireType') && <FieldError>{gearError('declaredWireType')}</FieldError>}
        </GearCategoryFieldRow>
      )}
    </GearCategoryFields>
  )
}
