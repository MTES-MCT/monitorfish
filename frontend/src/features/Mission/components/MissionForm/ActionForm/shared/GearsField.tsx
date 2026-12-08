import { useGetGearsQuery } from '@api/gear'
import { BOOLEAN_AS_OPTIONS } from '@constants/index'
import {
  GEAR_MARKING_NOT_APPLICABLE_CATEGORIES,
  HIDDEN_ERROR
} from '@features/Mission/components/MissionForm/constants'
import { useIsEISREnabled } from '@features/Mission/components/MissionForm/hooks/useIsEISREnabled'
import { MissionAction } from '@features/Mission/missionAction.types'
import {
  Checkbox,
  FieldError,
  FormikMultiRadio,
  FormikNumberInput,
  FormikSelect,
  FormikTextarea,
  MultiRadio,
  Select,
  SingleTag,
  usePrevious
} from '@mtes-mct/monitor-ui'
import { useField, useFormikContext } from 'formik'
import { isEqual } from 'lodash-es'
import { remove as ramdaRemove, update as ramdaUpdate } from 'ramda'
import { useEffect, useMemo } from 'react'
import styled from 'styled-components'

import { useGetMissionActionFormikUsecases } from '../../hooks/useGetMissionActionFormikUsecases'
import { FieldGroup } from '../../shared/FieldGroup'
import { FieldsetGroup, FieldsetGroupSpinner } from '../../shared/FieldsetGroup'
import { FieldsetGroupSeparator } from '../../shared/FieldsetGroupSeparator'
import { hasGearMesh } from '../../utils'

import type { MissionActionFormValues } from '../../types'
import type { Option } from '@mtes-mct/monitor-ui'
import type { Gear } from 'domain/types/Gear'
import type { PartialDeep } from 'type-fest'

const CONTROL_CHECK_OPTIONS = [
  { label: 'Oui', value: MissionAction.ControlCheck.YES },
  { label: 'Non', value: MissionAction.ControlCheck.NO },
  { label: 'N/A', value: MissionAction.ControlCheck.NOT_APPLICABLE }
]

const WIRE_TYPE_OPTIONS = [
  { label: 'Simple', value: MissionAction.WireType.SINGLE },
  { label: 'Multiple', value: MissionAction.WireType.MANY }
]

const WIRE_FIELDS_GEAR_CATEGORIES = new Set(['Chaluts', 'Sennes traînantes'])

export function GearsField() {
  const { values } = useFormikContext<MissionActionFormValues>()
  const isEISREnabled = useIsEISREnabled(values.actionDatetimeUtc, values.isEISR)
  const [input, meta, helper] = useField<MissionActionFormValues['gearOnboard']>('gearOnboard')
  const previousValue = usePrevious(input.value)
  const { updateSegments } = useGetMissionActionFormikUsecases()

  const getGearsApiQuery = useGetGearsQuery()

  /**
   * This is only used to re-compute fleet segments when a gear is modified
   *  (`input.value.length === previousValue.length`).
   * This should NOT re-compute when:
   * - A gear is added
   * - A gear is removed
   * As these actions are handled below by functions `add()` and `remove()`.
   * */
  useEffect(() => {
    if (
      !!input.value &&
      !!previousValue &&
      input.value.length === previousValue.length &&
      !isEqual(input.value, previousValue)
    ) {
      updateSegments({
        ...values,
        gearOnboard: input.value
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input.value, previousValue])

  const gearsAsOptions: Array<Option<Gear>> = useMemo(() => {
    if (!getGearsApiQuery.data) {
      return []
    }

    return getGearsApiQuery.data.map(gear => ({
      label: `${gear.code} - ${gear.name}`,
      value: gear
    }))
  }, [getGearsApiQuery.data])

  const typedError = meta.error as unknown as PartialDeep<MissionAction.GearControl>[] | undefined

  const add = (newGear: Gear | undefined) => {
    if (!newGear) {
      return
    }

    const nextGears: MissionAction.GearControl[] = [
      ...(input.value ?? []),
      {
        averageWireThickness: undefined,
        comments: undefined,
        controlledMesh: undefined,
        declaredMesh: undefined,
        gearCode: newGear.code,
        gearMarkingIsCompliant: GEAR_MARKING_NOT_APPLICABLE_CATEGORIES.includes(newGear.category)
          ? MissionAction.ControlCheck.NOT_APPLICABLE
          : undefined,
        gearName: newGear.name,
        gearWasControlled: undefined,
        hasUncontrolledMesh: false,
        wireType: undefined
      }
    ]

    updateSegments({
      ...values,
      gearOnboard: nextGears
    })
    helper.setValue(nextGears)
  }

  const updateGearWasControlled = (index: number) => (gearWasControlled: boolean | undefined) => {
    const gearOnboard = input.value?.[index]
    if (!gearOnboard) {
      return
    }

    const nextGearOnboard = ramdaUpdate(
      index,
      {
        ...gearOnboard,
        // When a gear was not controlled, its marking compliance is automatically "N/A"
        gearMarkingIsCompliant:
          gearWasControlled === false ? MissionAction.ControlCheck.NOT_APPLICABLE : gearOnboard.gearMarkingIsCompliant,
        gearWasControlled
      },
      input.value ?? []
    )

    helper.setValue(nextGearOnboard)
  }

  const remove = (index: number) => {
    if (!input.value) {
      return
    }

    const nextGearOnboard = ramdaRemove(index, 1, input.value)
    const normalizedNextGearOnboard = nextGearOnboard.length > 0 ? nextGearOnboard : []

    updateSegments({
      ...values,
      gearOnboard: normalizedNextGearOnboard
    })
    helper.setValue(normalizedNextGearOnboard)
  }

  if (!gearsAsOptions.length) {
    return <FieldsetGroupSpinner isLight legend="Inspection des engins" />
  }

  return (
    <FieldsetGroup data-missing-field-anchor="gearOnboard" isLight legend="Inspection des engins">
      {input.value && input.value.length > 0 && (
        <>
          {input.value.map((gearOnboard, index) => {
            const gear = gearsAsOptions.find(o => o.value.code === gearOnboard.gearCode)?.value
            const gearCategory = gear?.category ?? ''
            const hasMeshFields = hasGearMesh(gearOnboard.gearCode, gearCategory)
            const hasWireFields = isEISREnabled && WIRE_FIELDS_GEAR_CATEGORIES.has(gearCategory)

            return (
              <Row
                // eslint-disable-next-line react/no-array-index-key
                key={`gearOnboard-${gearOnboard.gearCode}-${index}`}
                $isFirst={index === 0}
                style={{ marginTop: index > 0 ? '24px' : 0 }}
              >
                <RowInnerWrapper>
                  <SingleTag
                    onDelete={() => remove(index)}
                  >{`${gearOnboard.gearCode} - ${gearOnboard.gearName}`}</SingleTag>

                  <StyledFieldGroup isInline>
                    <MultiRadio
                      error={typedError?.[index]?.gearWasControlled as unknown as string | undefined}
                      isErrorMessageHidden
                      isInline
                      isRequired
                      label="Engin contrôlé"
                      name={`gearOnboard[${index}].gearWasControlled`}
                      onChange={updateGearWasControlled(index)}
                      options={BOOLEAN_AS_OPTIONS}
                      value={gearOnboard.gearWasControlled}
                    />
                    <GearInWaterCheckbox label="Engin à l'eau" name="gearOnboard[${index}].gearInWater" />
                  </StyledFieldGroup>

                  {isEISREnabled && !GEAR_MARKING_NOT_APPLICABLE_CATEGORIES.includes(gearCategory) && (
                    <FormikMultiRadio
                      isErrorMessageHidden
                      isInline
                      isRequired
                      label="Marquage de l'engin conforme"
                      name={`gearOnboard[${index}].gearMarkingIsCompliant`}
                      options={CONTROL_CHECK_OPTIONS}
                    />
                  )}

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

                  <FormikTextarea
                    label={`${gearOnboard.gearCode} : autres mesures et dispositifs`}
                    name={`gearOnboard[${index}].comments`}
                    rows={2}
                  />
                </RowInnerWrapper>
              </Row>
            )
          })}
          <FieldsetGroupSeparator marginBottom={12} />
        </>
      )}
      <Select
        key={String(input.value?.length)}
        error={typeof meta.error === 'string' ? meta.error : undefined}
        isErrorMessageHidden
        isRequired={!input.value?.length}
        label="Ajouter un engin"
        name="newGear"
        onChange={add}
        options={gearsAsOptions}
        optionValueKey="code"
        searchable
      />

      {typeof meta.error === 'string' && meta.error !== HIDDEN_ERROR && (
        <StyledFieldError>{meta.error}</StyledFieldError>
      )}
    </FieldsetGroup>
  )
}

const Row = styled.div<{
  $isFirst?: boolean | undefined
}>`
  margin-top: ${p => (p.$isFirst ? 0 : 16)}px;

  > legend {
    margin: 24px 0 8px;
  }

  > hr {
    margin-bottom: 16px;
  }

  input[type='number'] {
    width: 112px;
  }
`

const RowInnerWrapper = styled.div`
  > div:not(:first-child),
  > fieldset:not(:first-child) {
    margin-top: 16px;
  }
`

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

const StyledFieldError = styled(FieldError)`
  /*
    For some unknown reason, there is a shadow "spacing" between the <Select /> and this <p />.
    The expected margin-top is 4px.
  */
  margin: 0;
`

const GearInWaterCheckbox = styled(Checkbox)`
  margin-left: 16px;
  /*
    The negative margin is needed because the MultiRadio is cut vertically thus the checkbox is not aligned with it.
    Furthermore, the radio options text is not vertically aligned with the options pickers. Need to investigate monitor-ui.
  */
  margin-bottom: -4px !important;
`
