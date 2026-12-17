import { ConfirmationModal } from '@components/ConfirmationModal'
import { Ellipsised } from '@components/Ellipsised'
import { Bold } from '@components/style'
import { LogbookSpeciesPresentation } from '@features/Logbook/constants'
import { useIsActionLocked } from '@features/Mission/components/MissionForm/hooks/useIsActionLocked'
import { MissionAction } from '@features/Mission/missionAction.types'
import { useGetVesselQuery } from '@features/Vessel/vesselApi'
import { FrontendError } from '@libs/FrontendError'
import {
  Accent,
  FormikCheckbox,
  FormikSelect,
  FormikTextarea,
  Icon,
  IconButton,
  SimpleTable,
  THEME,
  usePrevious
} from '@mtes-mct/monitor-ui'
import { skipToken } from '@reduxjs/toolkit/query'
import { useField, useFormikContext } from 'formik'
import { isEqual } from 'lodash-es'
import { useEffect, useState } from 'react'
import styled from 'styled-components'

import { getDefaultFaoZones, getDefaultPresentationCodes } from '../utils'
import { WEIGHT_CONTROL_METHOD_AS_OPTIONS } from './constants'
import { ControlCheckTable } from './ControlCheckTable'
import { DEFAULT_SPECIES_EISR_APPLICABILITY, getSpeciesEISRApplicability } from './Species/getSpeciesEISRApplicability'
import { getLandControlNotLandedCheckRows, getSpeciesControlCheckRows } from './Species/speciesControlCheckRows'
import {
  AddSpeciesButton,
  DeleteCell,
  RequiredAsterisk,
  SelectValue,
  SpeciesTableWrapper,
  StyledPresentationSelect,
  StyledPickerTd,
  TdWithoutPaddingWhenActive
} from './Species/speciesTable.styles'
import { FaoZonesCell, SpeciesSelectCell, SpeciesTableRow, WeightCell } from './Species/SpeciesTableRow'
import { useForceSpeciesEISRFieldsNotApplicable } from './Species/useForceSpeciesEISRFieldsNotApplicable'
import { useRowActivation } from './Species/useRowActivation'
import { useSpeciesAndFaoOptions } from './Species/useSpeciesAndFaoOptions'
import { useGetMissionActionFormikUsecases } from '../../hooks/useGetMissionActionFormikUsecases'
import { useIsEISREnabled } from '../../hooks/useIsEISREnabled'
import { FieldsetGroup, FieldsetGroupSpinner } from '../../shared/FieldsetGroup'
import { FieldsetGroupSeparator } from '../../shared/FieldsetGroupSeparator'

import type { MissionActionFormValues } from '../../types'
import type { Option } from '@mtes-mct/monitor-ui'
import type { Specy } from 'domain/types/specy'

const PRESENTATION_OPTIONS: Array<Option<string>> = Object.entries(LogbookSpeciesPresentation).map(([code, label]) => ({
  label: `${code} - ${label}`,
  value: code
}))

// On land controls this check is hidden (pending clarification of the topic) and forced to N/A.
const LAND_CONTROL_NOT_APPLICABLE_FIELDS: Array<keyof MissionActionFormValues> = ['approvedWeighingOperatorInformation']

export function SpeciesField() {
  const isLocked = useIsActionLocked()
  const { setFieldValue, values } = useFormikContext<MissionActionFormValues>()
  const [input, , helper] = useField<MissionActionFormValues['speciesOnboard']>('speciesOnboard')
  const previousValue = usePrevious(input.value)
  const { updateSegments } = useGetMissionActionFormikUsecases()
  const isEISREnabled = useIsEISREnabled(values.actionDatetimeUtc, values.isEISR)
  const { data: vessel, isLoading: isVesselLoading } = useGetVesselQuery(values.vesselId ?? skipToken)
  const [speciesToDeleteIndex, setSpeciesToDeleteIndex] = useState<number | undefined>(undefined)

  const isLandControl = values.actionType === MissionAction.MissionActionType.LAND_CONTROL
  const legend = 'Inspection des espèces'

  const {
    customSearch,
    faoAreasAsOptions,
    getScipSpeciesTypeFromSpecyCode,
    getSpecyNameFromSpecyCode,
    isSpeciesLoaded,
    speciesAsOptions
  } = useSpeciesAndFaoOptions()

  const activation = useRowActivation()
  const {
    activateRowForNavigation,
    autoOpenedPickerIndex,
    clearFocusRequest,
    deactivate,
    focusRequestId,
    handlePickerClose,
    handlePickerOpen,
    hoveredIndex,
    isRowActive,
    openPickerOnMount,
    requestFocus
  } = activation
  const rowCount = input.value?.length ?? 0

  // Up/Down moves the same weight field to the row above/below, spreadsheet-style: activate the target row
  // to mount its input, then leave a focus request for it to claim once rendered (see `WeightInput`).
  const navigateWeightInput = (
    fieldKey: 'controlledWeight' | 'declaredWeight' | 'underSizedWeight',
    currentIndex: number,
    direction: 'up' | 'down'
  ) => {
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
    if (targetIndex < 0 || targetIndex >= rowCount) {
      return
    }

    activateRowForNavigation(targetIndex)
    requestFocus(`speciesOnboard[${targetIndex}].${fieldKey}`)
  }

  const speciesEISRApplicability =
    values.vesselId !== undefined
      ? getSpeciesEISRApplicability(input.value, getScipSpeciesTypeFromSpecyCode, vessel?.vesselLength, isLandControl)
      : DEFAULT_SPECIES_EISR_APPLICABILITY
  const isSpeciesEISRApplicabilityResolved = values.vesselId === undefined || (!isVesselLoading && isSpeciesLoaded)
  useForceSpeciesEISRFieldsNotApplicable(isEISREnabled, speciesEISRApplicability, isSpeciesEISRApplicabilityResolved)

  useEffect(() => {
    if (!isLandControl) {
      return
    }

    LAND_CONTROL_NOT_APPLICABLE_FIELDS.forEach(field => {
      if (values[field] !== MissionAction.ControlCheck.NOT_APPLICABLE) {
        setFieldValue(field, MissionAction.ControlCheck.NOT_APPLICABLE)
      }
    })
    // Only trigger from values of LAND_CONTROL_NOT_APPLICABLE_FIELDS const
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLandControl, setFieldValue, values.approvedWeighingOperatorInformation])

  const isSpeciesWeightControlled = values.speciesWeightControlled === MissionAction.ControlCheck.YES
  const isWeightControlMethodDisplayed = isLandControl && isEISREnabled && isSpeciesWeightControlled

  useEffect(() => {
    if (!isLandControl) {
      return
    }

    if (!isSpeciesWeightControlled) {
      if (values.weightControlMethod !== MissionAction.WeightControlMethod.NOT_APPLICABLE) {
        setFieldValue('weightControlMethod', MissionAction.WeightControlMethod.NOT_APPLICABLE)
      }

      return
    }

    if (
      isWeightControlMethodDisplayed &&
      values.weightControlMethod === MissionAction.WeightControlMethod.NOT_APPLICABLE
    ) {
      setFieldValue('weightControlMethod', undefined)
    }
  }, [
    isLandControl,
    isSpeciesWeightControlled,
    isWeightControlMethodDisplayed,
    setFieldValue,
    values.weightControlMethod
  ])

  /**
   * This is only used to re-compute fleet segments when a species is modified
   *  (`input.value.length === previousValue.length`).
   * This should NOT re-compute when:
   * - A species is added
   * - A species is removed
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
        speciesOnboard: input.value
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input.value, previousValue])

  const addEmptySpecies = () => {
    const newSpecies: MissionAction.SpeciesOnboardControl = {
      controlledWeight: undefined,
      declaredWeight: undefined,
      faoZones: getDefaultFaoZones(isEISREnabled, values.faoAreas, vessel?.vesselLength),
      nbFish: undefined,
      presentationCodes: getDefaultPresentationCodes(isEISREnabled, vessel?.vesselLength),
      speciesCode: '',
      speciesName: undefined,
      toleranceMargin: undefined,
      underSized: false,
      underSizedWeight: undefined
    }

    openPickerOnMount(rowCount)
    helper.setValue([...(input.value ?? []), newSpecies])
  }

  const setSpecies = (index: number, newSpecy: Specy | undefined) => {
    if (!newSpecy || !input.value) {
      return
    }

    deactivate()

    const nextSpeciesOnboard = input.value.map((species, currentIndex) =>
      currentIndex === index
        ? {
            ...species,
            faoZones: species.faoZones ?? getDefaultFaoZones(isEISREnabled, values.faoAreas, vessel?.vesselLength),
            presentationCodes: species.presentationCodes?.length
              ? species.presentationCodes
              : getDefaultPresentationCodes(isEISREnabled, vessel?.vesselLength),
            speciesCode: newSpecy.code,
            speciesName: newSpecy.name
          }
        : species
    )

    updateSegments({
      ...values,
      speciesOnboard: nextSpeciesOnboard
    })
    helper.setValue(nextSpeciesOnboard)
  }

  // A row holds a single presentation: a species landed under several presentations takes one row per presentation.
  const setPresentationCode = (index: number, nextPresentationCode: string | undefined) => {
    setFieldValue(`speciesOnboard[${index}].presentationCodes`, nextPresentationCode ? [nextPresentationCode] : [])
  }

  const remove = (index: number) => {
    if (!input.value) {
      throw new FrontendError('`input.value` is undefined')
    }

    const nextSpeciesOnboard = input.value.filter((_, currentIndex) => currentIndex !== index)

    updateSegments({
      ...values,
      speciesOnboard: nextSpeciesOnboard
    })
    helper.setValue(nextSpeciesOnboard)
  }

  const updateNotLandedSpecy = (index: number) => {
    if (!input.value) {
      throw new FrontendError('`input.value` is undefined')
    }

    const nextSpeciesOnboard = input.value.map((species, currentIndex) =>
      currentIndex === index
        ? {
            ...species,
            isNotLanded: !species.isNotLanded
          }
        : species
    )

    updateSegments({
      ...values,
      speciesOnboard: nextSpeciesOnboard
    })
    helper.setValue(nextSpeciesOnboard)
  }

  if (!speciesAsOptions.length || !customSearch) {
    return <FieldsetGroupSpinner isLight legend={legend} />
  }

  const isDisabled = isLocked || values.isUnitBoarded === false
  const actionColumnWidth = isLandControl ? 52 : 21
  const controlledWeightLabel = isLandControl ? 'Pesée' : 'Estimé'
  const hasNotLandedSpecies = (input.value ?? []).some(species => species.isNotLanded)

  return (
    <FieldsetGroup isLight legend={legend}>
      <ControlCheckTable rows={getSpeciesControlCheckRows(isLandControl, isEISREnabled, speciesEISRApplicability)} />
      {isWeightControlMethodDisplayed && (
        <WeightControlMethodSelect
          cleanable={false}
          disabled={isDisabled}
          isErrorMessageHidden
          isRequired
          label="Moyen de contrôle du poids des espèces (par les inspecteurs)"
          name="weightControlMethod"
          options={WEIGHT_CONTROL_METHOD_AS_OPTIONS}
          searchable={false}
        />
      )}

      <FieldsetGroupSeparator marginBottom={12} />
      <SpeciesTableWrapper>
        <SimpleTable.Table>
          <SimpleTable.Head>
            <tr>
              <SimpleTable.Th $width={isEISREnabled ? 145 : undefined}>Espèce</SimpleTable.Th>
              <SimpleTable.Th $width={isEISREnabled ? 55 : 80}>
                {isEISREnabled ? 'Déclaré' : 'Qté déclarée'}
              </SimpleTable.Th>
              <SimpleTable.Th $width={isEISREnabled ? 55 : 80}>
                {isEISREnabled ? controlledWeightLabel : `Qté ${controlledWeightLabel}`}
              </SimpleTable.Th>
              <SimpleTable.Th $width={isEISREnabled ? 55 : 80}>
                {isEISREnabled ? 'Ss-taille' : 'Sous-taille'}
              </SimpleTable.Th>
              {isEISREnabled && <SimpleTable.Th $width={90}>Présentation</SimpleTable.Th>}
              {isEISREnabled && (
                <SimpleTable.Th $width={70}>
                  Zone <RequiredAsterisk>*</RequiredAsterisk>
                </SimpleTable.Th>
              )}
              <SimpleTable.Th $width={isEISREnabled ? actionColumnWidth : 25} aria-label="Retirer" />
            </tr>
          </SimpleTable.Head>
          <tbody>
            {(input.value ?? []).map((specyOnboard, index) => {
              const isActive = !isLocked && isRowActive(index)
              const isHovered = hoveredIndex === index

              return (
                <SpeciesTableRow
                  // eslint-disable-next-line react/no-array-index-key
                  key={`speciesOnboard-${specyOnboard.speciesCode}-${index}`}
                  activation={activation}
                  dataCy={`species-onboard-row-${index}`}
                  index={index}
                  isHovered={isHovered}
                >
                  <SpeciesSelectCell
                    customSearch={customSearch}
                    isActive={isActive}
                    isDisabled={isDisabled}
                    isHovered={isHovered}
                    isNotLanded={!!specyOnboard.isNotLanded}
                    isOpenedOnMount={index === autoOpenedPickerIndex}
                    name={`speciesOnboard[${index}].speciesCode`}
                    onChange={newSpecy => setSpecies(index, newSpecy)}
                    onPickerClose={() => handlePickerClose(index)}
                    onPickerOpen={() => handlePickerOpen(index)}
                    options={speciesAsOptions}
                    popupWidth={isEISREnabled ? 280 : undefined}
                    speciesCode={specyOnboard.speciesCode}
                    speciesLabel={`${specyOnboard.speciesCode} - ${getSpecyNameFromSpecyCode(specyOnboard.speciesCode)}`}
                  />

                  <WeightCell
                    clearFocusRequest={clearFocusRequest}
                    focusRequestId={focusRequestId}
                    isActive={isActive}
                    isDisabled={isDisabled}
                    isHovered={isHovered}
                    label="Qté déclarée"
                    name={`speciesOnboard[${index}].declaredWeight`}
                    onNavigateRow={direction => navigateWeightInput('declaredWeight', index, direction)}
                  />

                  <WeightCell
                    clearFocusRequest={clearFocusRequest}
                    focusRequestId={focusRequestId}
                    isActive={isActive}
                    isDisabled={isDisabled}
                    isHovered={isHovered}
                    label={specyOnboard.isNotLanded ? 'Qté estimée' : controlledWeightLabel}
                    name={`speciesOnboard[${index}].controlledWeight`}
                    onNavigateRow={direction => navigateWeightInput('controlledWeight', index, direction)}
                  />

                  {isEISREnabled ? (
                    <WeightCell
                      clearFocusRequest={clearFocusRequest}
                      focusRequestId={focusRequestId}
                      isActive={isActive}
                      isDisabled={isDisabled}
                      isHovered={isHovered}
                      label="Qté ss-taille"
                      name={`speciesOnboard[${index}].underSizedWeight`}
                      onNavigateRow={direction => navigateWeightInput('underSizedWeight', index, direction)}
                    />
                  ) : (
                    <TdWithoutPaddingWhenActive $isActive={false}>
                      <FormikCheckbox disabled={isDisabled} label="" name={`speciesOnboard[${index}].underSized`} />
                    </TdWithoutPaddingWhenActive>
                  )}

                  {isEISREnabled && (
                    <StyledPickerTd $isActive={isActive}>
                      {isActive ? (
                        <StyledPresentationSelect
                          $isHovered={isHovered}
                          cleanable={false}
                          disabled={isDisabled}
                          isLabelHidden
                          isLight
                          label="Présentation"
                          name={`speciesOnboard[${index}].presentationCodes`}
                          onChange={nextPresentationCode => setPresentationCode(index, nextPresentationCode)}
                          onClose={() => handlePickerClose(index)}
                          onOpen={() => handlePickerOpen(index)}
                          options={PRESENTATION_OPTIONS}
                          popupWidth={220}
                          // Historic rows may hold several presentations: show them all, so picking one visibly replaces them.
                          renderValue={() => <SelectValue>{specyOnboard.presentationCodes?.join(', ')}</SelectValue>}
                          searchable
                          value={specyOnboard.presentationCodes?.[0]}
                        />
                      ) : (
                        <Ellipsised>
                          {specyOnboard.presentationCodes?.length ? specyOnboard.presentationCodes.join(', ') : '-'}
                        </Ellipsised>
                      )}
                    </StyledPickerTd>
                  )}

                  {isEISREnabled && (
                    <FaoZonesCell
                      hasError={!specyOnboard.faoZones?.length}
                      isActive={isActive}
                      isDisabled={isDisabled}
                      isHovered={isHovered}
                      name={`speciesOnboard[${index}].faoZones`}
                      onPickerClose={() => handlePickerClose(index)}
                      onPickerOpen={() => handlePickerOpen(index)}
                      options={faoAreasAsOptions}
                      value={specyOnboard.faoZones}
                    />
                  )}

                  <DeleteCell $isCenter>
                    {isLandControl && isEISREnabled && (
                      <IconButton
                        accent={Accent.TERTIARY}
                        color={specyOnboard.isNotLanded ? THEME.color.blueGray : THEME.color.lightGray}
                        disabled={isLocked}
                        Icon={Icon.VesselPro}
                        onClick={() => updateNotLandedSpecy(index)}
                        title={specyOnboard.isNotLanded ? 'Espèce non débarquée' : 'Espèce débarquée'}
                      />
                    )}
                    <IconButton
                      accent={Accent.TERTIARY}
                      disabled={isDisabled}
                      Icon={Icon.Minus}
                      onClick={() => setSpeciesToDeleteIndex(index)}
                      title="Retirer l'espèce"
                    />
                  </DeleteCell>
                </SpeciesTableRow>
              )
            })}
            {!isLocked && (
              <SimpleTable.BodyTr>
                <SimpleTable.Td colSpan={isEISREnabled ? 7 : 5}>
                  <AddSpeciesButton disabled={isDisabled} onClick={addEmptySpecies} type="button">
                    <Icon.Plus size={18} />
                    Ajouter une espèce
                  </AddSpeciesButton>
                </SimpleTable.Td>
              </SimpleTable.BodyTr>
            )}
          </tbody>
        </SimpleTable.Table>
      </SpeciesTableWrapper>
      {isLandControl && isEISREnabled && hasNotLandedSpecies && (
        <>
          <FieldsetGroupSeparator marginBottom={12} />
          <ControlCheckTable rows={getLandControlNotLandedCheckRows(speciesEISRApplicability)} />
        </>
      )}
      <FieldsetGroupSeparator marginBottom={12} />
      <FormikTextarea
        label="Observations (hors infraction) sur les espèces"
        name="speciesObservations"
        readOnly={isLocked}
        rows={2}
      />
      {speciesToDeleteIndex !== undefined && (
        <ConfirmationModal
          confirmationButtonLabel="Confirmer la suppression"
          message={
            <>
              <p>Êtes-vous sûr de vouloir</p>
              <Bold>supprimer l’espèce ?</Bold>
            </>
          }
          onCancel={() => setSpeciesToDeleteIndex(undefined)}
          onConfirm={() => {
            remove(speciesToDeleteIndex)
            setSpeciesToDeleteIndex(undefined)
          }}
          title="Suppression de l’espèce"
        />
      )}
    </FieldsetGroup>
  )
}

const WeightControlMethodSelect = styled(FormikSelect)`
  margin-top: 12px;
`
