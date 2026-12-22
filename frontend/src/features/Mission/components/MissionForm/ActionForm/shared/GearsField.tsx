import { useGetGearsQuery } from '@api/gear'
import { BOOLEAN_AS_OPTIONS } from '@constants/index'
import {
  GEAR_MARKING_NOT_APPLICABLE_CATEGORIES,
  HIDDEN_ERROR
} from '@features/Mission/components/MissionForm/constants'
import { useIsActionLocked } from '@features/Mission/components/MissionForm/hooks/useIsActionLocked'
import { useIsEISREnabled } from '@features/Mission/components/MissionForm/hooks/useIsEISREnabled'
import { MissionAction } from '@features/Mission/missionAction.types'
import {
  Accent,
  FieldError,
  FormikCheckbox,
  FormikMultiRadio,
  FormikTextarea,
  MultiRadio,
  Select,
  SingleTag,
  Tag,
  usePrevious
} from '@mtes-mct/monitor-ui'
import { GearControlType } from 'domain/types/GearControlType'
import { useField, useFormikContext } from 'formik'
import { isEqual } from 'lodash-es'
import { remove as ramdaRemove, update as ramdaUpdate } from 'ramda'
import { useEffect, useMemo } from 'react'
import styled from 'styled-components'

import { DredgesFields } from './GearCategoryFields/DredgesFields'
import { LinesFields } from './GearCategoryFields/LinesFields'
import { MeshFields } from './GearCategoryFields/MeshFields'
import { NetFields } from './GearCategoryFields/NetFields'
import { TrapsFields } from './GearCategoryFields/TrapsFields'
import { useGetMissionActionFormikUsecases } from '../../hooks/useGetMissionActionFormikUsecases'
import { FieldGroup } from '../../shared/FieldGroup'
import { FieldsetGroup, FieldsetGroupSpinner } from '../../shared/FieldsetGroup'
import { FieldsetGroupSeparator } from '../../shared/FieldsetGroupSeparator'
import { makeEmptyGearControlData } from '../../utils'

import type { MissionActionFormValues } from '../../types'
import type { Option } from '@mtes-mct/monitor-ui'
import type { Gear } from 'domain/types/Gear'
import type { PartialDeep } from 'type-fest'

const CONTROL_CHECK_OPTIONS = [
  { label: 'Oui', value: MissionAction.ControlCheck.YES },
  { label: 'Non', value: MissionAction.ControlCheck.NO },
  { label: 'N/A', value: MissionAction.ControlCheck.NOT_APPLICABLE }
]

function renderGearFields(
  gear: Gear | undefined,
  gearOnboard: MissionAction.GearControl,
  index: number,
  typedError: PartialDeep<MissionAction.GearControl>[] | undefined,
  readOnly: boolean
) {
  switch (gear?.controlType ?? gearOnboard.control.type) {
    case GearControlType.NET:
      return (
        <NetFields gear={gear} gearOnboard={gearOnboard} index={index} readOnly={readOnly} typedError={typedError} />
      )

    case GearControlType.LINE:
      return <LinesFields gearOnboard={gearOnboard} index={index} readOnly={readOnly} typedError={typedError} />

    case GearControlType.TRAP:
      return <TrapsFields gearOnboard={gearOnboard} index={index} readOnly={readOnly} typedError={typedError} />

    case GearControlType.DREDGE:
      return (
        <DredgesFields
          gear={gear}
          gearOnboard={gearOnboard}
          index={index}
          readOnly={readOnly}
          typedError={typedError}
        />
      )

    case GearControlType.OTT:
      return (
        <>
          <MeshFields
            basePath="control.port"
            gear={gear}
            gearOnboard={gearOnboard}
            index={index}
            label="Chalut bâbord"
            readOnly={readOnly}
            typedError={typedError}
          />
          <MeshFields
            basePath="control.starboard"
            gear={gear}
            gearOnboard={gearOnboard}
            index={index}
            label="Chalut tribord"
            readOnly={readOnly}
            typedError={typedError}
          />
        </>
      )

    case GearControlType.TRAWL:
      return (
        <MeshFields gear={gear} gearOnboard={gearOnboard} index={index} readOnly={readOnly} typedError={typedError} />
      )

    default:
      return null
  }
}

export function GearsField() {
  const isLocked = useIsActionLocked()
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

    const nextGear = {
      comments: undefined,
      control: makeEmptyGearControlData(newGear.controlType),
      gearCode: newGear.code,
      gearInWater: undefined,
      gearMarkingIsCompliant: GEAR_MARKING_NOT_APPLICABLE_CATEGORIES.includes(newGear.category)
        ? MissionAction.ControlCheck.NOT_APPLICABLE
        : undefined,
      gearName: newGear.name,
      gearWasControlled: undefined
    } as MissionAction.GearControl

    const nextGears: MissionAction.GearControl[] = [...(input.value ?? []), nextGear]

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

            return (
              <Row
                // eslint-disable-next-line react/no-array-index-key
                key={`gearOnboard-${gearOnboard.gearCode}-${index}`}
                $isFirst={index === 0}
                style={{ marginTop: index > 0 ? '24px' : 0 }}
              >
                <RowInnerWrapper>
                  {isLocked ? (
                    <Tag accent={Accent.PRIMARY}>{`${gearOnboard.gearCode} - ${gearOnboard.gearName}`}</Tag>
                  ) : (
                    <SingleTag
                      onDelete={() => remove(index)}
                    >{`${gearOnboard.gearCode} - ${gearOnboard.gearName}`}</SingleTag>
                  )}

                  <GearControlsRow isInline>
                    <MultiRadio
                      error={typedError?.[index]?.gearWasControlled as unknown as string | undefined}
                      isErrorMessageHidden
                      isInline
                      isRequired
                      label="Engin contrôlé"
                      name={`gearOnboard[${index}].gearWasControlled`}
                      onChange={updateGearWasControlled(index)}
                      options={BOOLEAN_AS_OPTIONS}
                      readOnly={isLocked}
                      value={gearOnboard.gearWasControlled}
                    />
                    <GearInWaterCheckbox
                      label="Engin à l'eau"
                      name={`gearOnboard[${index}].gearInWater`}
                      readOnly={isLocked}
                    />
                  </GearControlsRow>

                  {isEISREnabled && !GEAR_MARKING_NOT_APPLICABLE_CATEGORIES.includes(gearCategory) && (
                    <FormikMultiRadio
                      isErrorMessageHidden
                      isInline
                      isRequired
                      label="Marquage de l'engin conforme"
                      name={`gearOnboard[${index}].gearMarkingIsCompliant`}
                      options={CONTROL_CHECK_OPTIONS}
                      readOnly={isLocked}
                    />
                  )}

                  {renderGearFields(gear, gearOnboard, index, typedError, isLocked)}

                  <FormikTextarea
                    label={`${gearOnboard.gearCode} : autres mesures et dispositifs`}
                    name={`gearOnboard[${index}].comments`}
                    readOnly={isLocked}
                    rows={2}
                  />
                </RowInnerWrapper>
              </Row>
            )
          })}
          {!isLocked && <FieldsetGroupSeparator marginBottom={12} />}
        </>
      )}
      {!isLocked && (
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
      )}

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

  .Element-Field.Field-NumberInput {
    flex-shrink: 0;
    width: 152px;

    > div {
      box-sizing: border-box;
    }
  }
`

const RowInnerWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;

  .rs-radio-checker,
  .rs-radio-checker * {
    line-height: 18px;
  }
`

const StyledFieldError = styled(FieldError)`
  /*
    For some unknown reason, there is a shadow "spacing" between the <Select /> and this <p />.
    The expected margin-top is 4px.
  */
  margin: 0;
`

const GearControlsRow = styled(FieldGroup)`
  /*
    FieldGroup isInline offsets its last child by 13px for labeled inputs.
    Here the last child is a standalone checkbox aligned with the MultiRadio options.
  */
  > div:last-child {
    margin-bottom: 0;
  }
`

const GearInWaterCheckbox = styled(FormikCheckbox)`
  margin-left: 16px;
`
